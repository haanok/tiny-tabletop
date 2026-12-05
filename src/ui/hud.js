import { armour, baseAttack, maxHp, SETLIST } from '../game/state.js';
import { PARTY } from '../game/checks.js';
import { t } from '../i18n/i18n.js';

const ITEM_ICONS = {
  tickets: '🎟️', opener: '🗡️', note: '📜', amulet: '💀', lantern: '🏮', torch: '🔥',
  stew: '🍲', ale: '🍺', snowballs: '❄️',
};

/**
 * Top-left party card: hearts, purse, gear, inventory, the concert setlist and the current goal.
 * render(state, { boardName, guidance, step })
 */
export function createHUD({ onTrack }) {
  const el = document.createElement('div');
  el.id = 'hud';
  el.innerHTML = `
    <div class="hud-top">
      <div class="hud-name"></div>
      <div class="hud-place"></div>
    </div>
    <div class="hud-hearts"></div>
    <div class="hud-stats"></div>
    <div class="hud-items"></div>
    <div class="hud-setlist"></div>
    <div class="hud-goal"></div>
  `;
  document.body.appendChild(el);
  const $ = (s) => el.querySelector(s);
  $('.hud-goal').addEventListener('click', (e) => {
    if (e.target.closest('[data-act="trail"]')) onTrack();
  });

  function items(s) {
    const out = [];
    const add = (id, label, count) => out.push(`<span class="hud-item" title="${label}">${ITEM_ICONS[id] ?? '•'}${count > 1 ? `<small>${count}</small>` : ''}</span>`);
    const it = s.items;
    if (it.tickets) add('tickets', t('ui.inv.tickets'));
    if (it.opener) add('opener', t('ui.inv.opener'));
    if (it.note) add('note', t('ui.inv.note'));
    if (it.amulet) add('amulet', t(s.flags.amuletKnown ? 'ui.inv.amuletKnown' : 'ui.inv.amulet'));
    if (it.lantern) add('lantern', t('ui.inv.lantern'));
    if (it.torch) add('torch', t('ui.inv.torch'));
    if (it.stew) add('stew', t('ui.inv.stew'), it.stew);
    if (it.ale) add('ale', t('ui.inv.ale'), it.ale);
    if (it.snowballs) add('snowballs', t('ui.inv.snowballs'), it.snowballs);
    if (s.flags.searched.rat) out.push(`<span class="hud-item" title="${t('ui.inv.rat')}">🐀</span>`);
    return out.join('');
  }

  function skillsTip() {
    return Object.entries(PARTY).map(([role, sk]) =>
      `${t(`party.${role}`)}: ${Object.entries(sk).map(([k, v]) => `${t(`skill.${k}`)} +${v}`).join(', ')}`).join('\n');
  }

  return {
    render(s, { boardName, guidance, step }) {
      $('.hud-name').textContent = t('ui.party');
      $('.hud-name').title = `${t('ui.skills')}\n${skillsTip()}`;
      $('.hud-place').textContent = `📍 ${boardName}`;
      const mx = maxHp(s);
      $('.hud-hearts').innerHTML = Array.from({ length: mx }, (_, i) =>
        `<span class="heart ${i < s.hp ? 'full' : 'empty'}">♥</span>`).join('');
      const weapon = s.gear.shortsword ? `, ${t('ui.inv.shortsword')}` : s.gear.dagger ? `, ${t('ui.inv.dagger')}` : '';
      $('.hud-stats').innerHTML = `
        <span title="${t('ui.gold')}"><i class="coin"></i>${s.gold}</span>
        ${s.silver ? `<span title="${t('ui.silver')}"><i class="coin silver"></i>${s.silver}</span>` : ''}
        <span title="${t('ui.attack')}${weapon}">⚔️ +${baseAttack(s)}</span>
        <span title="${t('ui.armour')}${s.gear.leather ? `, ${t('ui.inv.leather')}` : ''}">🛡️ ${armour(s)}</span>`;
      const inv = items(s);
      $('.hud-items').innerHTML = inv;
      $('.hud-items').hidden = !inv;

      const showSet = s.songs > 0 && s.flags.finale === 'none';
      $('.hud-setlist').hidden = !showSet;
      if (showSet) {
        const pips = Array.from({ length: SETLIST }, (_, i) => `<span class="pip ${i < s.songs ? 'on' : ''}"></span>`).join('');
        $('.hud-setlist').innerHTML = `<div class="hud-sethead">🎵 ${t('ui.setlist', { n: s.songs, max: SETLIST })}</div><div class="pips">${pips}</div>`;
        $('.hud-setlist').title = t('ui.setlistTip', { max: SETLIST });
        $('.hud-setlist').classList.toggle('late', s.songs >= SETLIST - 2);
      }

      const goal = t(`story.${step.id}`, step.params);
      $('.hud-goal').innerHTML = `
        <div class="hud-qhead">${t('ui.goal')}
          <button type="button" class="hud-trail ${s.tracked ? 'on' : ''}" data-act="trail" title="${t('ui.trail')}">${s.tracked ? '◉' : '○'}</button>
        </div>
        <div class="hud-qstep">${goal}</div>
        ${guidance && s.tracked ? `<div class="hud-qguide">➜ ${guidance}</div>` : ''}`;
    },
  };
}
