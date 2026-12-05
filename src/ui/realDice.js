import { t, onLangChange } from '../i18n/i18n.js';

const KEY = 'tt-realdice';

/**
 * "Real dice" mode: instead of the game rolling, the player rolls a physical die
 * and enters the result. ask(sides) resolves with the number (or null when the mode is off).
 */
export function createRealDice({ sfx = () => {} } = {}) {
  let enabled = false;
  try { enabled = localStorage.getItem(KEY) === '1'; } catch { /* ignore */ }
  const listeners = new Set();

  const el = document.createElement('div');
  el.id = 'realdice';
  el.hidden = true;
  document.body.appendChild(el);

  let pending = null; // { sides, resolve, typed }

  function render() {
    if (!pending) return;
    const { sides, typed } = pending;
    const nums = Array.from({ length: sides }, (_, i) => i + 1);
    el.innerHTML = `
      <div class="rd-card" role="dialog" aria-label="${t('dice.prompt', { sides })}">
        <div class="rd-title">🎲 ${t('dice.prompt', { sides })}</div>
        <div class="rd-hint">${t('dice.hint')}</div>
        <div class="rd-typed">${typed || '&nbsp;'}</div>
        <div class="rd-grid rd-d${sides}">
          ${nums.map((n) => `<button type="button" data-n="${n}" class="${n === sides ? 'max' : n === 1 ? 'min' : ''}">${n}</button>`).join('')}
        </div>
        <button type="button" class="rd-auto" data-auto="1">${t('dice.auto')}</button>
      </div>`;
  }

  function finish(n) {
    if (!pending) return;
    const { resolve } = pending;
    pending = null;
    el.hidden = true;
    sfx('select');
    resolve(n);
  }

  el.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || !pending) return;
    if (b.dataset.auto) finish(1 + Math.floor(Math.random() * pending.sides));
    else finish(Number(b.dataset.n));
  });

  // Type the number and press Enter; Escape lets the game roll instead.
  window.addEventListener('keydown', (e) => {
    if (!pending) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    const { sides } = pending;
    if (/^[0-9]$/.test(e.key)) {
      const next = `${pending.typed}${e.key}`.replace(/^0+/, '');
      if (Number(next) <= sides) pending.typed = next;
      // Accept at once when no further digit could make a valid number.
      if (pending.typed && Number(pending.typed) * 10 > sides) return finish(Number(pending.typed));
      render();
    } else if (e.key === 'Backspace') {
      pending.typed = pending.typed.slice(0, -1);
      render();
    } else if (e.key === 'Enter' && pending.typed) {
      finish(Number(pending.typed));
    } else if (e.key === 'Escape') {
      finish(1 + Math.floor(Math.random() * sides));
    }
  }, true);

  onLangChange(render);

  return {
    get enabled() { return enabled; },
    setEnabled(v) {
      enabled = !!v;
      try { localStorage.setItem(KEY, enabled ? '1' : '0'); } catch { /* ignore */ }
      listeners.forEach((fn) => fn(enabled));
    },
    onChange: (fn) => listeners.add(fn),
    /** Ask the player for a physical roll. Resolves null when real dice are off. */
    ask(sides) {
      if (!enabled) return Promise.resolve(null);
      return new Promise((resolve) => {
        pending = { sides, resolve, typed: '' };
        render();
        el.hidden = false;
      });
    },
  };
}
