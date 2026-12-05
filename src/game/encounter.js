import { armour, baseAttack, maxHp } from './state.js';
import { wait } from '../core/anim.js';
import { t } from '../i18n/i18n.js';

/** Stat blocks. dc is the target number to hit; atk is their attack bonus against your armour. */
export const FOES = {
  jackal: { hp: 1, dc: 10, atk: 2 },
  bandit: { hp: 1, dc: 11, atk: 3 },
  banditBoss: { hp: 2, dc: 12, atk: 3 },
  hunter: { hp: 2, dc: 13, atk: 4 },
  jackalwere: { hp: 2, dc: 12, atk: 3, silver: true },
  yuanti: { hp: 4, dc: 14, atk: 4, cold: true },
};

export const FOE_OF = {
  jackal1: 'jackal', jackal2: 'jackal', jackal3: 'jackal', jackal4: 'jackal',
  bandit: 'bandit', banditBoss: 'banditBoss',
  aeh: 'hunter', oz: 'hunter',
  greycoat: 'jackalwere', jw4: 'jackalwere', jw5: 'jackalwere', barjack: 'jackalwere',
  wj1: 'jackalwere', wj2: 'jackalwere', wj3: 'jackalwere',
  guitarist: 'jackalwere', bartender: 'jackalwere', bouncer: 'jackalwere',
  lillian: 'yuanti',
};

export const ENCOUNTERS = {
  jackals: { members: ['jackal1', 'jackal2', 'jackal3', 'jackal4'], reward: 4, flee: true, respawn: ['streets', 9, 5] },
  bandits: { members: ['banditBoss', 'bandit'], reward: 5, flee: false, respawn: ['road', 6, 5] },
  hunters: { members: ['aeh', 'oz'], reward: 0, flee: true, respawn: ['basement', 3, 1] },
  alley: { members: ['greycoat', 'jw4', 'jw5'], reward: 3, flee: false, respawn: ['basement', 1, 6] },
  finale: { members: ['lillian', 'guitarist', 'bartender'], reward: 0, flee: false, respawn: ['road', 15, 5] },
};

const hearts = (n, max, cls = '') =>
  Array.from({ length: max }, (_, i) => `<span class="heart ${cls} ${i < n ? 'full' : 'empty'}">♥</span>`).join('');

/**
 * Group fights. The party gets one attack a turn (whoever is best placed); then one foe strikes back.
 * Turn-based events (reinforcements, allies arriving) are supplied per fight via opts.events.
 *
 * ctx: { state, dialog, hero, dice, changed, popupHero, popupNpc, lock, npc(id), groundY, sfx, music,
 *        respawn(board, cell), present(id) }
 */
export function createEncounters(ctx) {
  const { state, dialog, hero, dice } = ctx;
  let F = null;

  const name = (id) => t(`npc.${id}`);
  const living = () => F.members.filter((m) => F.hp[m] > 0);

  function dcOf(m) {
    const foe = FOES[FOE_OF[m]];
    let dc = foe.dc;
    if (foe.silver && !state.items.opener) dc += 2;
    if (foe.cold) {
      if (F.chill > 0) dc -= 2;
      if (state.flags.windowsBurst) dc -= 2;
      if (state.flags.doorPropped) dc -= 1;
    }
    return dc;
  }
  const atkBonus = () => baseAttack(state) + (F.allies ? 2 : 0);

  function status() {
    const foes = F.members.map((m) => {
      const max = FOES[FOE_OF[m]].hp;
      return `<div class="${F.hp[m] <= 0 ? 'down' : ''}"><small>${t(`short.${m}`)}</small>${hearts(F.hp[m], max, 'boss')}</div>`;
    }).join('');
    return `<div class="fight-status"><div><small>${t('fight.party')}</small>${hearts(state.hp, maxHp(state))}</div>${foes}</div>`;
  }

  const show = (text, choices = []) =>
    dialog.show({ name: F.title, color: '#6b1717', text: text + status(), choices });

  /**
   * start(id, { title, intro, members?, events?, onWin, onLose, onFlee, preface? })
   * events: [{ turn, when?(F), run(F) → Promise<string|void> }]
   */
  async function start(id, opts = {}) {
    const def = ENCOUNTERS[id];
    const members = (opts.members ?? def.members).filter((m) => ctx.present(m));
    F = {
      id, def, opts, members, turn: 0, allies: opts.allies ? 1 : 0, chill: 0, healed: false,
      hp: Object.fromEntries(members.map((m) => [m, FOES[FOE_OF[m]].hp])),
      fallen: [],
      title: opts.title ?? t(`fight.title.${id}`),
    };
    ctx.lock(true);
    ctx.music('battle');
    if (opts.preface) await opts.preface(F);
    round(opts.intro ?? '');
  }

  /** Bring someone new into the fight (reinforcements). */
  function join(F_, m) {
    if (F_.members.includes(m)) return;
    F_.members.push(m);
    F_.hp[m] = FOES[FOE_OF[m]].hp;
  }

  function round(msg) {
    const choices = living().map((m) => ({
      label: t('fight.attackX', { name: t(`short.${m}`) }),
      sub: t('fight.attackSub', { bonus: atkBonus(), dc: dcOf(m) }) +
        (FOES[FOE_OF[m]].silver && !state.items.opener ? ` · ${t('fight.needSilver')}` : ''),
      onSelect: () => attack(m),
    }));
    if (state.items.snowballs > 0 && living().includes('lillian')) {
      choices.push({ label: t('fight.snowball'), sub: t('fight.snowballSub', { n: state.items.snowballs }), onSelect: snowball });
    }
    if (!F.healed && state.hp < maxHp(state)) {
      choices.push({ label: t('fight.heal'), sub: t('fight.healSub'), onSelect: healingWord });
    }
    if (state.items.stew > 0 && state.hp < maxHp(state)) {
      choices.push({ label: t('fight.stew'), sub: t('fight.stewSub', { n: state.items.stew }), onSelect: eatStew });
    }
    if (F.def.flee) choices.push({ label: t('fight.flee'), sub: t('fight.fleeSub'), onSelect: flee });
    const turnLine = `<div class="fight-turn">${t('fight.turn', { n: F.turn + 1 })}</div>`;
    show(turnLine + (msg || t('fight.yourMove')), choices);
  }

  async function attack(m) {
    const bonus = atkBonus();
    const dc = dcOf(m);
    show(t('fight.rollFor', { name: t(`short.${m}`), need: Math.max(2, dc - bonus) }));
    ctx.sfx('diceShake');
    const foe = ctx.npc(m);
    hero.faceTowards(foe.object.getWorldPosition(foe.object.position.clone()));
    const mid = hero.object.position.clone().lerp(foe.object.getWorldPosition(foe.object.position.clone()), 0.5);
    const r = await dice.roll(mid, ctx.groundY(mid), (n) => (n === 20 ? 'crit' : n === 1 ? 'fumble' : n + bonus >= dc ? 'success' : 'fail'));
    const hit = r === 20 || (r !== 1 && r + bonus >= dc);
    let line = t('fight.rolled', { r, bonus, total: r + bonus, dc });
    if (hit) {
      const dmg = r === 20 ? 2 : 1;
      line += ` <b class="good">${t(r === 20 ? 'fight.crit' : 'fight.hit')}</b>`;
      show(line);
      ctx.sfx('swing');
      await hero.attack();
      ctx.sfx('hit');
      foe.hit();
      F.hp[m] = Math.max(0, F.hp[m] - dmg);
      ctx.popupNpc(foe, r === 20 ? `-${dmg} ♥ CRIT!` : `-${dmg} ♥`, 'dmg');
      await wait(0.35);
      if (F.hp[m] <= 0) {
        line += `<br>${t(`down.${FOE_OF[m]}`, { name: name(m) })}`;
        if (m === 'lillian') line += `<br><i class="lastwords">${t('portal.lastWords')}</i>`;
        await fell(m);
      }
      if (!living().length) return victory(line);
    } else {
      line += ` <b class="bad">${t(r === 1 ? 'fight.fumble' : 'fight.miss')}</b>`;
      if (FOES[FOE_OF[m]].silver && !state.items.opener && r + bonus >= dc - 2 && r !== 1) line += ` <span class="muted">${t('fight.skids')}</span>`;
    }
    enemyTurn(line, r === 1);
  }

  async function fell(m) {
    const foe = ctx.npc(m);
    F.fallen.push(m);
    state.defeated.add(m);
    ctx.sfx(FOE_OF[m] === 'yuanti' ? 'hiss' : 'thud');
    await foe.defeat();
    ctx.changed();
  }

  async function enemyTurn(line, freeHit = false) {
    F.turn += 1;
    if (F.chill > 0) F.chill -= 1;
    const extra = [];
    for (const ev of F.opts.events ?? []) {
      if (ev.done || F.turn < ev.turn || (ev.when && !ev.when(F))) continue;
      ev.done = true;
      const txt = await ev.run(F, join);
      if (txt) extra.push(txt);
    }
    const alive = living();
    if (!alive.length) return victory(line);
    const m = alive[F.turn % alive.length];
    const foe = FOES[FOE_OF[m]];
    const r = 1 + Math.floor(Math.random() * 20);
    const ac = armour(state);
    const hits = freeHit || r === 20 || (r !== 1 && r + foe.atk >= ac);
    const actor = ctx.npc(m);
    show(`${line}${extra.length ? `<br>${extra.join('<br>')}` : ''}`);
    await wait(0.45);
    ctx.sfx(FOE_OF[m] === 'jackal' || foe.silver ? 'growl' : FOE_OF[m] === 'yuanti' ? 'hiss' : 'swing');
    await actor.attack();
    let enemyLine;
    if (hits) {
      const dmg = r === 20 ? 2 : 1;
      ctx.sfx('hurt');
      hero.hit();
      state.hp = Math.max(0, state.hp - dmg);
      ctx.popupHero(`-${dmg} ♥`, 'dmg');
      ctx.changed();
      enemyLine = `<b class="bad">${t(`strike.${FOE_OF[m]}`, { name: t(`short.${m}`) })}</b>${dmg > 1 ? ` ${t('fight.critHurt')}` : ''}`;
      await wait(0.4);
      if (state.hp <= 0) return defeat();
    } else {
      ctx.sfx('parry');
      enemyLine = `<span class="good">${t('fight.parry', { name: t(`short.${m}`) })}</span>`;
    }
    round(`${line}${extra.length ? `<br>${extra.join('<br>')}` : ''}<br>${enemyLine}`);
  }

  async function snowball() {
    state.items.snowballs -= 1;
    ctx.sfx('splash');
    const foe = ctx.npc('lillian');
    await hero.attack();
    foe.hit();
    F.hp.lillian = Math.max(0, F.hp.lillian - 1);
    F.chill = 2;
    ctx.popupNpc(foe, '-1 ♥ ❄', 'dmg');
    ctx.changed();
    let line = t('fight.snowballHit');
    if (F.hp.lillian <= 0) {
      line += `<br>${t('down.yuanti', { name: name('lillian') })}<br><i class="lastwords">${t('portal.lastWords')}</i>`;
      await fell('lillian');
      if (!living().length) return victory(line);
    }
    enemyTurn(line);
  }

  function healingWord() {
    F.healed = true;
    state.hp = Math.min(maxHp(state), state.hp + 2);
    ctx.sfx('heal');
    ctx.popupHero('+2 ♥', 'heal');
    ctx.changed();
    enemyTurn(t('fight.healed'));
  }

  function eatStew() {
    state.items.stew -= 1;
    state.hp = Math.min(maxHp(state), state.hp + 3);
    ctx.sfx('potion');
    ctx.popupHero('+3 ♥', 'heal');
    ctx.changed();
    enemyTurn(t('fight.ate'));
  }

  /** Undo the fight: everyone who fell this fight gets back up. */
  function resetFoes() {
    for (const m of F.members) {
      if (F.fallen.includes(m)) state.defeated.delete(m);
      ctx.npc(m)?.reset?.();
    }
  }

  function flee() {
    const f = F;
    resetFoes();
    F = null;
    ctx.music(null);
    ctx.changed();
    ctx.lock(false);
    f.opts.onFlee?.();
    dialog.show({ name: f.title, color: '#555', text: t(`fight.fled.${f.id}`), choices: [{ label: t('common.ok'), onSelect: () => dialog.hide() }] });
  }

  async function victory(line) {
    const f = F;
    F = null;
    show(`${line}<br><b class="good">${t('fight.won')}</b>`);
    ctx.music(null, { silent: true });
    ctx.sfx('victory');
    await wait(1.0);
    if (f.def.reward) {
      state.gold += f.def.reward;
      ctx.popupHero(`+${f.def.reward}g`, 'gold');
    }
    ctx.changed();
    ctx.lock(false);
    if (f.opts.onWin) await f.opts.onWin(f);
    else dialog.show({ name: t('fight.victory'), color: '#c8962a', text: t(`fight.loot.${f.id}`), choices: [{ label: t('common.ok'), onSelect: () => dialog.hide() }] });
    await wait(2.2);
    if (!F) ctx.music(null);
  }

  async function defeat() {
    const f = F;
    show(`<b class="bad">${t('fight.down')}</b>`);
    ctx.music(null, { silent: true });
    ctx.sfx('defeat');
    await wait(1.4);
    resetFoes();
    F = null;
    const lost = Math.floor(state.gold / 2);
    state.gold -= lost;
    state.hp = maxHp(state);
    ctx.changed();
    dialog.hide();
    const [board, gx, gz] = f.def.respawn;
    await ctx.respawn(board, { gx, gz });
    ctx.lock(false);
    f.opts.onLose?.();
    dialog.show({
      name: t('fight.knockedOut'),
      color: '#555',
      text: t(`fight.wake.${f.id}`) + (lost ? ` ${t('fight.lostGold', { n: lost })}` : ''),
      choices: [{ label: t('common.ok'), onSelect: () => dialog.hide() }],
    });
  }

  return { start, get active() { return !!F; } };
}
