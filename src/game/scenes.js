import { maxHp, SETLIST } from './state.js';
import { isPresent } from './story.js';
import { t } from '../i18n/i18n.js';
import { wait } from '../core/anim.js';
import { DECOR } from '../minis/npcs.js';

/**
 * Every conversation and story beat. S is the game's scene API (see main.js):
 * { state, say, narr, c, bye, close, check, rollDie, changed, sfx, music, fights, npc, board,
 *   walkNpc, travel, popupHero, popupNpc, advanceSong, ending, party, lock }
 */
export function createScenes(S) {
  const s = S.state;
  const f = s.flags;
  const T = (k, p) => t(k, p);
  const { c, bye } = S;
  const join = (...parts) => parts.filter(Boolean).join('<br>');
  const has = (id) => isPresent(id, s) && S.npc(id);

  // ---------------------------------------------------------------- Intro
  function intro() {
    S.narr(T('intro.text'), [
      c(T('intro.prison'), () => begin('prison'), T('intro.prisonSub')),
      c(T('intro.pardon'), () => begin('pardon'), T('intro.pardonSub')),
    ], T('intro.title'));
  }

  async function begin(route) {
    s.route = route;
    S.close();
    if (route === 'prison') {
      await S.travel('prison', { gx: 2, gz: 2 }, 'south');
      S.narr(T('prison.wake'), [bye(T('common.lookAround'))]);
    } else {
      s.gold += 4;
      await S.travel('stair', { gx: 8, gz: 7 }, 'north');
      S.narr(T('inn.arrive'), [bye(T('common.lookAround'))]);
    }
    S.changed();
  }

  // ---------------------------------------------------------------- Jail
  function windowBars() {
    if (f.screwFound) {
      return S.narr(T('prison.window.screw'), [c(T('prison.window.work'), workScrew, T('prison.window.workSub')), bye()]);
    }
    S.narr(T('prison.window.look'), [
      c(T('prison.window.examine'), async () => {
        const r = await S.check('perception', 13, { adv: f.readWriting ? 4 : 0 });
        if (r.ok) {
          f.screwFound = true;
          S.changed();
          S.narr(join(r.line, T('prison.window.found')), [c(T('prison.window.work'), workScrew, T('prison.window.workSub')), bye()]);
        } else S.narr(join(r.line, T('prison.window.nothing')), [c(T('common.tryAgain'), windowBars), bye()]);
      }, f.readWriting ? T('prison.window.examineAdv') : T('prison.window.examineSub')),
      bye(),
    ]);
  }

  async function workScrew() {
    const r = await S.check('sleight', 11);
    if (r.ok) {
      f.barsOpen = true;
      S.sfx('clank');
      S.changed();
      S.narr(join(r.line, T('prison.window.free')), [bye(T('prison.window.go'))]);
    } else {
      S.sfx('squeak');
      S.say('dunmore', join(r.line, T('prison.window.squeal')), [c(T('common.tryAgain'), workScrew), bye()]);
    }
  }

  function writing() {
    f.readWriting = true;
    S.changed();
    S.narr(T('prison.writing'), [bye()]);
  }

  function kesk() {
    S.say('kesk', T('prison.kesk.hi'), [
      c(T('prison.kesk.askWho'), () => S.say('kesk', T('prison.kesk.who'), [c(T('common.back'), kesk)])),
      c(T('prison.kesk.askOut'), () => { f.askedKesk = true; S.say('kesk', T('prison.kesk.out'), [c(T('common.back'), kesk)]); }),
      c(T('prison.kesk.askCity'), () => S.say('kesk', T('prison.kesk.city'), [c(T('common.back'), kesk)])),
      bye(),
    ]);
  }

  function dunmore() {
    S.say('dunmore', T('prison.dunmore.hi'), [
      c(T('prison.dunmore.askWhy'), () => S.say('dunmore', T('prison.dunmore.why'), [c(T('common.back'), dunmore)])),
      c(T('prison.dunmore.askOut'), async () => {
        const r = await S.check('persuasion', 16);
        S.say('dunmore', join(r.line, T(r.ok ? 'prison.dunmore.outYes' : 'prison.dunmore.outNo')), [c(T('common.back'), dunmore)]);
      }, T('prison.dunmore.askOutSub')),
      bye(),
    ]);
  }

  // ---------------------------------------------------------------- The Splintered Stair
  function ilsa() {
    if (!f.checkedIn) {
      f.checkedIn = true;
      s.items.tickets = true;
      S.sfx('quest');
      S.changed();
      return S.say('ilsa', join(T(s.route === 'prison' ? 'inn.ilsa.greetPrison' : 'inn.ilsa.greetPardon'), T('inn.ilsa.tickets')), [bye(T('inn.ilsa.thanks'))]);
    }
    const choices = [
      c(T('inn.ilsa.askPortal'), () => S.say('ilsa', T('inn.ilsa.portal'), [c(T('common.back'), ilsa)])),
      c(T('inn.ilsa.askCourier'), () => S.say('ilsa', T('inn.ilsa.courier'), [c(T('common.back'), ilsa)])),
      c(T('inn.ilsa.askWay'), () => S.say('ilsa', T('inn.ilsa.way'), [c(T('common.back'), ilsa)])),
    ];
    if (s.hp < maxHp(s)) {
      choices.push(c(T('inn.ilsa.rest'), () => {
        s.hp = maxHp(s);
        S.sfx('heal');
        S.popupHero(T('ui.rested'), 'heal');
        S.changed();
        S.say('ilsa', T('inn.ilsa.rested'), [bye()]);
      }, T('inn.ilsa.restSub')));
    }
    choices.push(bye());
    S.say('ilsa', T('inn.ilsa.again'), choices);
  }

  function search(key, apply, textKey) {
    if (f.searched[key]) return S.narr(T(`${textKey}After`), [bye()]);
    f.searched[key] = true;
    apply();
    S.sfx('coin');
    S.changed();
    S.narr(T(textKey), [bye()]);
  }

  function rat() {
    S.sfx('squeak');
    S.narr(T('inn.rat.meet'), [
      c(T('inn.rat.take'), () => {
        f.searched.rat = true;
        const actor = S.npc('rat');
        S.board().npcs.delete('rat');
        S.party.addMember(actor, 'rat');
        S.sfx('quest');
        S.changed();
        S.narr(T('inn.rat.joined'), [bye()]);
      }),
      bye(T('inn.rat.leave')),
    ]);
  }

  // ---------------------------------------------------------------- Streets
  const SHOPS = {
    grocer: [
      { id: 'stew', price: 3, max: () => s.items.stew >= 3, buy: () => { s.items.stew += 1; } },
      { id: 'ale', price: 1, max: () => s.items.ale >= 3, buy: () => { s.items.ale += 1; } },
      { id: 'torch', price: 2, max: () => s.items.torch, buy: () => { s.items.torch = true; } },
    ],
    armorer: [
      { id: 'dagger', price: 4, max: () => s.gear.dagger || s.gear.shortsword, buy: () => { s.gear.dagger = true; } },
      { id: 'shortsword', price: 9, max: () => s.gear.shortsword, buy: () => { s.gear.shortsword = true; } },
      { id: 'leather', price: 8, max: () => s.gear.leather, buy: () => { s.gear.leather = true; s.hp += 1; } },
    ],
  };

  function shop(id, line) {
    S.say(id, `${line ?? T(`shop.${id}.greeting`)}<div class="dlg-gold">${T('ui.youHave')} <i class="coin"></i>${s.gold}</div>`, [
      ...SHOPS[id].map((item) => {
        const done = item.max();
        const name = T(`item.${item.id}.name`);
        return c(`${name} — ${done ? T('shop.enough') : `${item.price}g`}`, () => {
          s.gold -= item.price;
          item.buy();
          S.sfx('buy');
          S.changed();
          S.popupHero(`-${item.price}g`, 'gold');
          shop(id, T('shop.bought', { item: name }));
        }, T(`item.${item.id}.desc`), done || s.gold < item.price);
      }),
      c(T('shop.rumours'), () => shop(id, T(`shop.${id}.gossip`))),
      bye(T('shop.goodbye')),
    ]);
  }

  function drift() {
    if (s.items.snowballs >= 3) return S.narr(T('streets.drift.full'), [bye()]);
    S.narr(T('streets.drift.look'), [
      c(T('streets.drift.pack'), () => {
        s.items.snowballs = 3;
        S.sfx('crunch');
        S.popupHero('+❄❄❄', 'luck');
        S.changed();
        S.narr(T('streets.drift.packed'), [bye()]);
      }),
      bye(),
    ]);
  }

  function drayStop() {
    if (f.drayDone) {
      return S.narr(T('streets.dray.again'), [
        c(T('streets.dray.ride'), async () => { S.close(); await S.travel('road', { gx: 6, gz: 5 }, 'east'); }),
        bye(),
      ]);
    }
    if (!s.items.tickets) return S.narr(T('streets.dray.noTickets'), [bye()]);
    S.narr(T('streets.dray.wait'), [
      c(T('streets.dray.mingle'), () => S.narr(T('streets.dray.gossip'), [c(T('streets.dray.board'), boardDray), bye(T('streets.dray.notYet'))])),
      c(T('streets.dray.board'), boardDray, T('streets.dray.boardSub')),
      bye(T('streets.dray.notYet')),
    ]);
  }

  async function boardDray() {
    f.drayDone = true;
    S.close();
    S.sfx('hooves');
    await S.travel('road', { gx: 6, gz: 5 }, 'east');
  }

  function jackals() {
    S.sfx('growl');
    S.narr(T('streets.jackals.intro'), [
      c(T('fight.fightChoice'), () => {
        S.close();
        S.fights.start('jackals', {
          intro: T('streets.jackals.fight'),
          onWin: () => {
            f.jackalsDone = true;
            S.changed();
            S.narr(T('fight.loot.jackals'), [bye()]);
          },
        });
      }),
      bye(T('fight.backAway')),
    ]);
  }

  // ---------------------------------------------------------------- The dray road
  function bandits() {
    if (f.banditsDone) return S.say('tam', T('road.tam.after'), [bye()]);
    S.sfx('shout');
    S.narr(T('road.standoff'), [
      c(T('road.fight'), () => fightBandits(T('road.fightSudden'))),
      c(T('road.intimidate'), async () => {
        const r = await S.check('intimidation', 13);
        if (r.ok) {
          f.banditsDone = true;
          s.items.amulet = true;
          S.sfx('quest');
          S.changed();
          S.narr(join(r.line, T('road.intimidateWin')), [c(T('road.examine'), examineAmulet), bye()]);
        } else fightBandits(join(r.line, T('road.intimidateFail')));
      }, T('road.intimidateSub')),
      c(T('road.pay'), () => {
        const cost = Math.max(3, Math.floor(s.gold / 2));
        s.gold = Math.max(0, s.gold - cost);
        f.banditsDone = true;
        f.banditsPaid = true;
        S.popupHero(`-${cost}g`, 'gold');
        S.changed();
        S.narr(T('road.paid', { n: cost }), [bye()]);
      }, T('road.paySub', { n: Math.max(3, Math.floor(s.gold / 2)) })),
    ], T('road.title'));
  }

  function fightBandits(intro) {
    S.close();
    S.fights.start('bandits', {
      intro,
      onWin: () => {
        f.banditsDone = true;
        s.items.amulet = true;
        S.changed();
        S.narr(T('road.loot'), [c(T('road.examine'), examineAmulet), bye()]);
      },
    });
  }

  async function examineAmulet() {
    const r = await S.check('religion', 15);
    if (r.ok) f.amuletKnown = true;
    S.changed();
    S.narr(join(r.line, T(r.ok ? 'road.amuletKnown' : 'road.amuletUnknown')), [bye()]);
  }

  function tam() {
    if (!f.banditsDone) return bandits();
    if (f.stageMoved) return S.say('tam', T('road.tam.rumble'), [bye()]);
    S.say('tam', T('road.tam.after'), [bye()]);
  }

  async function enterRoad() {
    if (!f.roadSeen) {
      f.roadSeen = true;
      S.narr(T('road.halt'), [c(T('road.lookOut'), bandits)], T('road.title'));
      return;
    }
    if (f.finale === 'won' && !f.stageMoved) {
      f.stageMoved = true;
      S.sfx('rumble');
      S.changed();
      S.narr(T('road.rumble'), [bye(T('road.goBack'))]);
    }
  }

  // ---------------------------------------------------------------- The Yawning Portal
  const MONSTERS = ['lillian', 'guitarist', 'bartender', 'bouncer'];
  const isMonster = (id) => MONSTERS.includes(id);

  async function enterPortal() {
    if (!f.bumped) {
      f.bumped = true;
      s.songs = Math.max(s.songs, 1);
      S.changed();
      S.narr(T('portal.enter'), [c(T('common.continue'), bump)], T('portal.title'));
      return;
    }
    if (f.massacre && f.finale === 'none') massacre();
  }

  async function bump() {
    S.close();
    S.lock(true);
    const big = S.npc('bigman');
    S.sfx('thud');
    S.popupNpc(big, T('portal.bumpPop'), '');
    const walk = S.walkNpc('bigman', [[12, 10], [13, 10], [14, 10], [15, 10], [16, 10], [16, 9], [16, 8], [16, 7], [16, 6], [16, 5], [16, 4], [16, 3]]);
    await wait(0.6);
    S.lock(false);
    S.narr(T('portal.bump'), [
      c(T('portal.bumpInsight'), async () => {
        const r = await S.check('insight', 12);
        if (r.ok) f.bigmanNoticed = true;
        await walk;
        f.bigmanGone = true;
        S.changed();
        S.narr(join(r.line, T(r.ok ? 'portal.bumpSeen' : 'portal.bumpMissed')), [bye()]);
      }, T('portal.bumpInsightSub')),
      c(T('portal.bumpIgnore'), async () => {
        S.close();
        await walk;
        f.bigmanGone = true;
        S.changed();
      }),
    ]);
  }

  function bartender() {
    if (f.finale === 'fighting') return restartFinale();
    if (!f.plea) {
      return S.say('bartender', T('portal.bar.stare'), [
        c(T('portal.bar.askWrong'), plea),
        c(T('portal.bar.order'), () => orderDrink(bartender), T('portal.bar.orderSub'), s.gold < 1),
        bye(),
      ]);
    }
    const truths = [
      ['basement', T('portal.bar.qBasement')],
      ['bigman', T('portal.bar.qBigman')],
      ['lillian', T('portal.bar.qLillian')],
      ['what', T('portal.bar.qWhat')],
    ].filter(([k]) => !f.truthsAsked.includes(k));
    const choices = truths.map(([k, label]) => c(label, () => truth(k), f.truths >= 2 ? T('portal.bar.painSub') : ''));
    choices.push(c(T('portal.bar.order'), () => orderDrink(bartender), T('portal.bar.orderSub'), s.gold < 1));
    choices.push(...exposeChoices('bartender'));
    choices.push(bye());
    S.say('bartender', T(f.truths ? 'portal.bar.strained' : 'portal.bar.again'), choices);
  }

  async function plea() {
    f.plea = true;
    S.changed();
    S.say('bartender', T('portal.bar.plea'), [
      c(T('portal.bar.watch'), async () => {
        const r = await S.check('insight', 12);
        if (r.ok) f.painNoticed = true;
        S.changed();
        S.say('bartender', join(r.line, T(r.ok ? 'portal.bar.pain' : 'portal.bar.noPain')), [c(T('common.back'), bartender), bye()]);
      }, T('portal.bar.watchSub')),
      c(T('common.back'), bartender),
    ]);
  }

  function orderDrink(back) {
    s.gold -= 1;
    s.items.ale += 1;
    S.sfx('coin');
    S.popupHero('-1g', 'gold');
    S.changed();
    S.say('bartender', T('portal.bar.poured'), [c(T('common.back'), back), bye()]);
  }

  async function truth(k) {
    f.truthsAsked.push(k);
    f.truths += 1;
    S.sfx('growl');
    S.npc('bartender').hit();
    if (f.truths >= 4) {
      S.say('bartender', T('portal.bar.breaks'), [c(T('common.brace'), () => startFinale('bartender', T('portal.reveal.truths')))]);
      return;
    }
    S.say('bartender', T(`portal.bar.a_${k}`), [c(T('portal.bar.press'), bartender), bye()]);
  }

  /** Amulet / silver / drink / snow options for a character. */
  function exposeChoices(id) {
    const out = [];
    if (s.items.amulet) out.push(c(T('portal.showAmulet'), () => showAmulet(id), f.amuletKnown ? T('portal.showAmuletSub') : ''));
    if (id !== 'lillian' && (s.items.opener || s.silver > 0)) {
      out.push(c(T('portal.silver'), () => silverTouch(id), s.items.opener ? T('portal.silverOpener') : T('portal.silverCoin')));
    }
    return out;
  }

  function showAmulet(id) {
    if (isMonster(id)) {
      S.sfx(id === 'lillian' ? 'hiss' : 'growl');
      return S.say(id, T(`portal.amulet.${id}`), [c(T('common.brace'), () => startFinale(id, T('portal.reveal.amulet')))]);
    }
    // Wrong person: the room turns on you.
    f.compromised = true;
    S.advanceSong(2);
    S.sfx('shout');
    S.say(id, T(`portal.amulet.${id}`) ?? T('portal.amulet.innocent'), [c(T('common.uhoh'), async () => {
      S.say('bouncer', T('portal.thrownOut'), [c(T('common.ok'), async () => {
        S.close();
        await S.travel('road', { gx: 15, gz: 5 }, 'south');
        S.narr(T('portal.outside'), [bye()]);
      })]);
    })]);
  }

  function silverTouch(id) {
    if (!s.items.opener) s.silver -= 1;
    S.changed();
    if (isMonster(id)) {
      S.sfx('sizzle');
      S.npc(id).hit();
      return S.say(id, T('portal.silverBurn', { name: T(`npc.${id}`) }), [c(T('common.brace'), () => startFinale(id, T('portal.reveal.silver')))]);
    }
    S.say(id, T('portal.silverNothing'), [bye()]);
  }

  function lillian() {
    if (f.finale === 'fighting') return restartFinale();
    const choices = [];
    if (s.items.ale > 0) choices.push(c(T('portal.lil.throwAle'), () => douse('ale'), T('portal.lil.throwSub')));
    if (s.items.snowballs > 0) choices.push(c(T('portal.lil.throwSnow'), () => douse('snow'), T('portal.lil.throwSub')));
    choices.push(c(T('portal.lil.talk'), () => rule4('lillian')));
    if (s.items.amulet) choices.push(c(T('portal.showAmulet'), () => showAmulet('lillian'), f.amuletKnown ? T('portal.showAmuletSub') : ''));
    choices.push(c(T('portal.lil.listen'), async () => {
      const r = await S.check('insight', f.doorPropped ? 8 : 14);
      S.narr(join(r.line, T(r.ok ? 'portal.lil.listenWin' : 'portal.lil.listenFail')), [bye()]);
    }, T('portal.lil.listenSub')));
    choices.push(bye());
    S.narr(T('portal.lil.look'), choices, T('npc.lillian'));
  }

  function douse(what) {
    if (what === 'ale') s.items.ale -= 1;
    else s.items.snowballs -= 1;
    S.sfx('splash');
    S.changed();
    startFinale('lillian', T(what === 'ale' ? 'portal.reveal.ale' : 'portal.reveal.snow'));
  }

  function rule4(id) {
    f.warnedRule4 += 1;
    S.say('bouncer', T(f.warnedRule4 > 1 ? 'portal.rule4again' : 'portal.rule4'), [bye()]);
  }

  function guitarist() {
    if (f.finale === 'fighting') return restartFinale();
    const choices = [
      c(T('portal.gtr.wonderwall'), async () => {
        f.wonderwall = true;
        S.changed();
        S.say('guitarist', T('portal.gtr.yes'), [c(T('common.back'), guitarist)]);
      }),
      c(T('portal.gtr.chat'), () => rule4('guitarist')),
      ...exposeChoices('guitarist'),
      bye(),
    ];
    S.narr(T('portal.gtr.look'), choices, T('npc.guitarist'));
  }

  function bouncer() {
    if (f.finale === 'fighting') return restartFinale();
    S.say('bouncer', T('portal.bouncer.hi'), [
      c(T('portal.bouncer.askRules'), () => S.say('bouncer', T('portal.bouncer.rules'), [c(T('common.back'), bouncer)])),
      ...exposeChoices('bouncer'),
      bye(),
    ]);
  }

  function eleana() {
    S.say('eleana', T(f.finale === 'won' ? 'portal.eleana.after' : 'portal.eleana.hi'), f.finale === 'won' ? [bye()] : [
      c(T('portal.eleana.askGrudge'), () => S.say('eleana', T('portal.eleana.grudge'), [c(T('common.back'), eleana)])),
      c(T('portal.eleana.askSinger'), () => S.say('eleana', T('portal.eleana.singer'), [c(T('common.back'), eleana)])),
      ...(s.items.amulet ? [c(T('portal.showAmulet'), () => showAmulet('eleana'), f.amuletKnown ? T('portal.showAmuletSub') : '')] : []),
      bye(),
    ]);
  }

  function gustavo() {
    S.say('gustavo', T(f.finale === 'won' ? 'portal.gustavo.after' : 'portal.gustavo.hi'), f.finale === 'won' ? [bye()] : [
      c(T('portal.gustavo.askDate'), () => S.say('gustavo', T('portal.gustavo.date'), [c(T('common.back'), gustavo)])),
      c(T('portal.gustavo.askSeen'), () => S.say('gustavo', T('portal.gustavo.seen'), [c(T('common.back'), gustavo)])),
      ...(s.items.amulet ? [c(T('portal.showAmulet'), () => showAmulet('gustavo'), f.amuletKnown ? T('portal.showAmuletSub') : '')] : []),
      bye(),
    ]);
  }

  function hunterAlly(id) {
    S.say(id, T(`portal.${id}`), [bye()]);
  }

  function doorstop() {
    if (f.doorPropped) return S.narr(T('portal.door.already'), [bye()]);
    S.narr(T('portal.door.look'), [
      c(T('portal.door.prop'), async () => {
        f.doorPropped = true;
        S.sfx('wind');
        S.changed();
        S.narr(T('portal.door.propped'), [bye()]);
      }, T('portal.door.propSub')),
      bye(),
    ]);
  }

  function fireplace() {
    if (f.secretOpen) return S.narr(T('portal.fire.open'), [bye()]);
    S.narr(T('portal.fire.look') + (f.bigmanNoticed ? `<br>${T('portal.fire.bigmanHint')}` : ''), [
      c(T('portal.fire.heave'), async () => {
        const r = await S.check('strength', 14);
        if (r.ok) openSecret(join(r.line, T('portal.fire.heaved')));
        else S.narr(join(r.line, T('portal.fire.heaveFail')), [c(T('common.back'), fireplace), bye()]);
      }, T('portal.fire.heaveSub')),
      c(T('portal.fire.search'), async () => {
        const r = await S.check('perception', 13, { adv: f.bigmanNoticed ? 2 : 0 });
        if (r.ok) S.narr(join(r.line, T('portal.fire.found')), [c(T('portal.fire.pull'), () => openSecret(T('portal.fire.pulled'))), bye()]);
        else S.narr(join(r.line, T('portal.fire.searchFail')), [c(T('common.back'), fireplace), bye()]);
      }, T('portal.fire.searchSub')),
      bye(),
    ]);
  }

  function knives() {
    if (f.secretOpen) return S.narr(T('portal.knives.after'), [bye()]);
    S.narr(T('portal.knives.look'), [
      c(T('portal.knives.examine'), async () => {
        const r = await S.check('perception', 10);
        if (r.ok) S.narr(join(r.line, T('portal.fire.found')), [c(T('portal.fire.pull'), () => openSecret(T('portal.fire.pulled'))), bye()]);
        else S.narr(join(r.line, T('portal.knives.fail')), [bye()]);
      }, T('portal.knives.examineSub')),
      bye(),
    ]);
  }

  function openSecret(text) {
    f.secretOpen = true;
    S.sfx('stone');
    S.changed();
    S.narr(text, [bye()]);
  }

  function decor(id) {
    if (f.finale === 'fighting') return S.narr(T('decor.panic'), [bye()]);
    if (id === 'date') return S.say('date', T('decor.date'), [bye()]);
    S.narr(T('decor.patron'), [bye()], T(`npc.${id}`));
  }

  /** Expose a monster: everyone with something to hide drops the act at once. */
  async function startFinale(cause, causeText) {
    S.close();
    f.finale = 'fighting';
    f.exposedBy = cause;
    S.changed();
    S.lock(true);
    S.music(null, { silent: true });
    S.sfx('scream');
    S.narr(join(causeText, T('portal.chaos')), [], T('portal.title'));
    const members = ['lillian', 'guitarist', 'bartender'].filter(has);
    if (cause === 'bouncer') members.push('bouncer');
    for (const m of [cause, ...members.filter((x) => x !== cause)]) {
      const a = S.npc(m);
      if (!a?.transform) continue;
      S.sfx(m === 'lillian' ? 'hiss' : 'growl');
      await a.transform();
      await wait(0.15);
    }
    if (cause === 'bouncer') f.bouncerJoined = true;
    S.lock(false);
    fightFinale(T('portal.finaleIntro'));
  }

  function finaleMembers() {
    const m = ['lillian', 'guitarist', 'bartender'];
    if (f.bouncerJoined) m.push('bouncer');
    if (f.windowsBurst) m.push('wj1', 'wj2', 'wj3');
    return m.filter(has);
  }

  function restartFinale() {
    S.narr(T('portal.again'), [c(T('fight.fightChoice'), () => { S.close(); fightFinale(T('portal.finaleAgain')); }), bye(T('fight.backAway'))]);
  }

  function fightFinale(intro) {
    S.fights.start('finale', {
      members: finaleMembers(),
      allies: f.hunters === 'ally',
      intro,
      events: [
        {
          turn: 3,
          when: (F) => s.hp >= maxHp(s) - 1 && has('bouncer') && !F.members.includes('bouncer'),
          run: async (F, add) => {
            S.sfx('growl');
            await S.npc('bouncer').transform();
            f.bouncerJoined = true;
            add(F, 'bouncer');
            return `<b class="bad">${T('portal.ev.bouncer')}</b>`;
          },
        },
        {
          turn: 5,
          when: (F) => !F.allies,
          run: async (F) => {
            f.huntersJoined = true;
            S.changed();
            F.allies = 1;
            S.sfx('crossbow');
            return `<b class="good">${T(f.hunters === 'dead' ? 'portal.ev.aehBack' : 'portal.ev.hunters')}</b>`;
          },
        },
        {
          turn: 10,
          when: () => !f.windowsBurst,
          run: async (F, add) => {
            f.windowsBurst = true;
            S.sfx('glass');
            S.changed();
            for (const m of ['wj1', 'wj2', 'wj3']) add(F, m);
            return `<b class="bad">${T('portal.ev.windows')}</b>`;
          },
        },
      ],
      onWin: async () => {
        f.finale = 'won';
        S.changed();
        S.music(null);
        const saved = f.victimsDead ? T('portal.won.dead') : T('portal.won.saved');
        S.narr(join(T('portal.won.text'), saved), [bye()], T('portal.won.title'));
      },
    });
  }

  function massacre() {
    f.victimsDead = true;
    S.changed();
    S.sfx('scream');
    S.narr(T('portal.massacre'), [c(T('common.brace'), () => startFinale('lillian', T('portal.reveal.massacre')))], T('portal.title'));
  }

  function well() {
    S.narr(T('well.look'), [
      c(T('well.climb'), climb, T('well.climbSub')),
      bye(T('well.notYet')),
    ], T('well.title'));
  }

  async function climb() {
    S.narr(T('well.rolling'), []);
    const r = await S.rollDie(10);
    const kind = r === 1 ? 'death' : r <= 4 ? 'fall' : r <= 8 ? 'burns' : 'safe';
    S.sfx(kind === 'death' ? 'defeat' : kind === 'safe' ? 'victory' : 'hurt');
    await wait(0.6);
    S.ending(kind, r);
  }

  // ---------------------------------------------------------------- The basement
  async function enterBasement() {
    if (!f.basementVisited) {
      f.basementVisited = true;
      S.changed();
      S.narr(T('basement.enter'), [bye(T('common.continue'))], T('basement.title'));
    }
  }

  function hunters(id) {
    if (f.hunters === 'ally') return S.say(id, T(`basement.${id}.ally`), [bye()]);
    if (f.hunters === 'talked') return huntersTalk(id);
    S.narr(T('basement.table'), [
      c(T('basement.approach'), () => huntersTalk('oz')),
      ...(s.items.note ? [c(T('basement.knock'), () => { f.knocked = true; huntersTalk('oz', T('basement.knocked')); }, T('basement.knockSub'))] : []),
      c(T('basement.attack'), fightHunters, T('basement.attackSub')),
    ], T('basement.title'));
  }

  function huntersTalk(id, opener) {
    if (f.hunters === 'unknown') {
      f.hunters = 'talked';
      lockBasement();
    }
    const choices = [
      c(T('basement.qWho'), () => { f.huntersInfo = true; S.say('oz', T('basement.who'), [c(T('common.back'), () => huntersTalk(id))]); }),
      c(T('basement.qSuspect'), () => S.say('aeh', T('basement.suspect'), [c(T('common.back'), () => huntersTalk(id))])),
      c(T('basement.qWhat'), () => S.say('oz', T('basement.what'), [c(T('common.back'), () => huntersTalk(id))])),
    ];
    if (!f.niceToAeh) choices.push(c(T('basement.kind'), () => { f.niceToAeh = true; S.changed(); S.say('aeh', T('basement.kindReply'), [c(T('common.back'), () => huntersTalk(id))]); }, T('basement.kindSub')));
    choices.push(c(T('basement.recruit'), recruit, T('basement.recruitSub', { dc: recruitDc() })));
    choices.push(c(T('basement.attack'), fightHunters));
    choices.push(bye());
    S.say(id === 'aeh' ? 'aeh' : 'oz', opener ?? T('basement.talk'), choices);
  }

  const recruitDc = () => 15 - (f.niceToAeh ? 5 : 0) - (f.knocked ? 3 : 0);

  async function recruit() {
    const r = await S.check('persuasion', recruitDc());
    if (r.ok) {
      f.hunters = 'ally';
      s.items.lantern = true;
      S.sfx('quest');
      S.changed();
      S.say('oz', join(r.line, T('basement.recruited')), [bye()]);
    } else S.say('oz', join(r.line, T('basement.refused')), [c(T('common.back'), () => huntersTalk('oz'))]);
  }

  function fightHunters() {
    S.close();
    if (f.hunters === 'unknown') lockBasement();
    for (const id of ['aeh', 'oz']) S.npc(id)?.setSeated(false);
    S.fights.start('hunters', {
      intro: T('basement.fight'),
      onWin: () => {
        f.hunters = 'dead';
        f.huntersInfo = true;
        s.items.lantern = true;
        S.changed();
        S.narr(T('basement.looted'), [bye()]);
      },
      onFlee: () => { for (const id of ['aeh', 'oz']) S.npc(id)?.setSeated(true); },
    });
  }

  function lockBasement() {
    f.basementLocked = true;
    S.changed();
  }

  function cellarDoor() {
    const choices = [];
    if (S.party.followers.some((m) => m.role === 'rat')) {
      choices.push(c(T('basement.door.rat'), () => {
        f.crackOpen = true;
        S.sfx('squeak');
        S.changed();
        S.narr(T('basement.door.ratFound'), [bye()]);
      }, T('basement.door.ratSub')));
    }
    const light = s.items.lantern || s.items.torch;
    choices.push(c(T('basement.door.lever'), async () => {
      const r = await S.check('perception', 12);
      if (r.ok) { f.leverFound = true; S.sfx('stone'); S.changed(); }
      S.narr(join(r.line, T(r.ok ? 'basement.door.leverFound' : 'basement.door.leverFail')), [bye()]);
    }, light ? T('basement.door.leverSub') : T('basement.door.dark'), !light));
    choices.push(c(T('basement.door.crack'), async () => {
      const r = await S.check('investigation', 12);
      if (r.ok) { f.crackOpen = true; S.sfx('stone'); S.changed(); }
      S.narr(join(r.line, T(r.ok ? 'basement.door.crackFound' : 'basement.door.crackFail')), [bye()]);
    }, light ? T('basement.door.crackSub') : T('basement.door.dark'), !light));
    choices.push(c(T('basement.door.bang'), () => { S.advanceSong(1); S.sfx('thud'); S.narr(T('basement.door.banged'), [bye()]); }));
    choices.push(bye());
    S.narr(T('basement.door.locked'), choices, T('basement.title'));
  }

  function crackWall() {
    if (!f.basementLocked) return S.narr(T('basement.crack.early'), [bye()]);
    cellarDoor();
  }

  // ---------------------------------------------------------------- The alley
  async function enterAlley() {
    if (f.alleyWon) return;
    f.alleyVisited = true;
    S.changed();
    S.sfx('growl');
    S.narr(T('alley.enter'), [c(T('fight.fightChoice'), fightAlley)], T('alley.title'));
  }

  function fightAlley() {
    S.close();
    S.fights.start('alley', {
      intro: T('alley.fight'),
      events: [{
        turn: 6,
        when: () => has('bartender') || !s.defeated.has('bartender'),
        run: async (F, add) => {
          f.barjackJoined = true;
          S.changed();
          S.sfx('door');
          await wait(0.2);
          add(F, 'barjack');
          return `<b class="bad">${T('alley.barjack')}</b>`;
        },
      }],
      onWin: () => {
        f.alleyWon = true;
        S.changed();
        S.narr(T('alley.won'), [c(T('alley.ask'), () => {
          f.interrogated = true;
          S.changed();
          S.narr(T('alley.answer'), [bye()]);
        })]);
      },
      onLose: () => { f.barjackJoined = false; S.changed(); },
    });
  }

  // ---------------------------------------------------------------- Dispatch
  const HANDLERS = {
    window: windowBars, writing, kesk, dunmore,
    hobb: () => S.say('hobb', T('prison.hobb'), [bye()]),
    rell: () => S.say('rell', T('prison.rell'), [bye()]),
    ilsa, rat,
    paper: () => { f.rulesRead = true; S.changed(); S.narr(T('inn.paper'), [bye()], T('inn.paperTitle')); },
    opener: () => search('opener', () => { s.items.opener = true; }, 'inn.opener'),
    purse: () => search('purse', () => { s.gold += 2; s.silver += 5; S.popupHero('+2g +5s', 'gold'); }, 'inn.purse'),
    note: () => search('note', () => { s.items.note = true; }, 'inn.note'),
    grocer: () => shop('grocer'), armorer: () => shop('armorer'),
    drayStop, drift,
    jackal1: jackals, jackal2: jackals, jackal3: jackals, jackal4: jackals,
    tam, bandit: bandits, banditBoss: bandits,
    lillian, guitarist, bartender, bouncer, eleana, gustavo,
    bigman: () => S.say('bigman', T('portal.bigman'), [bye()]),
    aeh2: () => hunterAlly('aeh2'), oz2: () => hunterAlly('oz2'),
    wj1: restartFinale, wj2: restartFinale, wj3: restartFinale,
    doorstop, fireplace, secretDoor: fireplace, knives, well,
    aeh: () => hunters('aeh'), oz: () => hunters('oz'),
    cellarDoor, crackWall,
    greycoat: fightAlley, jw4: fightAlley, jw5: fightAlley, barjack: fightAlley,
  };

  const ENTER = { road: enterRoad, portal: enterPortal, basement: enterBasement, alley: enterAlley };

  return {
    intro,
    open(id) {
      S.sfx('blip');
      if (DECOR.has(id)) return decor(id);
      HANDLERS[id]?.();
    },
    onEnter(boardId) { ENTER[boardId]?.(); },
    /** Called when the setlist runs out. */
    timeUp(inPortal) {
      if (f.massacre || f.finale !== 'none') return;
      f.massacre = true;
      if (inPortal) massacre();
      else S.narr(T('portal.distantEnd', { n: SETLIST }), [bye()]);
    },
  };
}
