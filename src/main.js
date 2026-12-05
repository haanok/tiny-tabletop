import './style.css';
import {
  ACESFilmicToneMapping,
  Clock,
  Mesh,
  MeshBasicMaterial,
  PCFSoftShadowMap,
  Plane,
  PMREMGenerator,
  PointLight,
  Raycaster,
  RingGeometry,
  Scene,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { setMetalEnv } from './minis/materials.js';
import { createCamera } from './scene/camera.js';
import { addLighting, MOODS } from './scene/lighting.js';
import { createTable } from './scene/table.js';
import { buildBoard } from './world/board.js';
import { BOARDS, SIDE_DIR } from './world/boards.js';
import { OBJECTS } from './world/objects.js';
import { findPath } from './world/pathfind.js';
import { createPostFX } from './post/tiltShift.js';
import { createParty } from './minis/party.js';
import { CAST } from './minis/npcs.js';
import { createDice } from './fx/dice.js';
import { createSnow } from './fx/snow.js';
import { createWaypoint } from './fx/waypoint.js';
import { updateTweens, tween, ease } from './core/anim.js';
import { createLabels } from './ui/labels.js';
import { createHUD } from './ui/hud.js';
import { createDialog } from './ui/dialog.js';
import { createBanner } from './ui/banner.js';
import { createDebugUI } from './ui/debug.js';
import { createSettings } from './ui/settings.js';
import { createRealDice } from './ui/realDice.js';
import { createState, SETLIST, concertOn } from './game/state.js';
import { currentStep, isPresent, exitOpen, routeHint } from './game/story.js';
import { bestAt } from './game/checks.js';
import { createScenes } from './game/scenes.js';
import { createEncounters } from './game/encounter.js';
import { createAudio } from './audio/audio.js';
import { BOARD_SONG } from './audio/songs.js';
import { t, onLangChange } from './i18n/i18n.js';

// ---------------- Renderer / scene ----------------
const renderer = new WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = SRGBColorSpace;
renderer.toneMapping = ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new Scene();
const lights = addLighting(scene, renderer);
// Faint studio reflections so steel reads as steel instead of black.
setMetalEnv(new PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture);
const { camera, controls } = createCamera(renderer.domElement);
const fx = createPostFX(renderer, scene, camera);
const table = createTable(scene);
const snow = createSnow(scene);

const audio = createAudio();
const labels = createLabels(camera);
const realDice = createRealDice({ sfx: (name) => audio.sfx(name) });
const dice = createDice(scene, labels, (name, o) => audio.sfx(name, o), (sides) => realDice.ask(sides));
const dialog = createDialog({ onChoose: () => audio.sfx('select') });
const banner = createBanner();
const waypoint = createWaypoint(scene);
const state = createState();
const f = state.flags;

// ---------------- Characters & boards ----------------
const makeNpc = (id) => (CAST[id]?.make ? CAST[id].make() : OBJECTS[id]());
const ARROWS = { north: '↑', south: '↓', east: '→', west: '←' };
/** Exits that are secrets until they open. */
const HIDDEN_LOCKS = new Set(['secret', 'crack', 'alleyDoor', 'jail']);
const HOSTILE = new Set(['jackal1', 'jackal2', 'jackal3', 'jackal4', 'bandit', 'banditBoss', 'greycoat', 'jw4', 'jw5', 'barjack', 'wj1', 'wj2', 'wj3']);
const MONSTERS = new Set(['lillian', 'guitarist', 'bartender', 'bouncer']);

const boards = new Map();
const markers = new Map(); // npc -> label
const nameTags = new Map(); // npc -> label
const exitLabels = []; // { label, ex, board }
const boardName = (id) => t(`board.${id}.name`);
const present = (id) => isPresent(id, state);
const openExit = (ex) => exitOpen(ex, state);
const isHostile = (id) => HOSTILE.has(id) || (MONSTERS.has(id) && f.finale === 'fighting');

function getBoard(id) {
  if (boards.has(id)) return boards.get(id);
  const b = buildBoard(id, makeNpc, state.collected);
  b.group.visible = false;
  scene.add(b.group);
  boards.set(id, b);
  for (const npc of b.npcs.values()) attachLabels(npc);
  for (const ex of b.exits) {
    const label = labels.attach(ex.anchor, { y: 0, className: 'exit-label' });
    exitLabels.push({ label, ex, board: b });
  }
  b.refresh(present, openExit);
  return b;
}

function attachLabels(npc) {
  const top = npc.top ?? 1.05;
  markers.set(npc, labels.attach(npc.object, { y: top + 0.1, className: 'marker' }));
  const tag = labels.attach(npc.object, { y: top - 0.15, className: 'nametag', html: t(`npc.${npc.id}`) });
  tag.show(false);
  nameTags.set(npc, tag);
}

let board = getBoard(state.board);
board.group.visible = true;

const party = createParty(scene);
const hero = party.hero;
party.setBoard(board);
// A warm lantern-glow that travels with the party through the dark.
const lantern = new PointLight('#ff9a4a', 1.1, 4, 1.6);
lantern.position.set(0.3, 1.0, 0.35);
hero.object.add(lantern);
const start = BOARDS[state.board].start;
hero.place({ gx: start[0], gz: start[1] }, board.worldPos(start[0], start[1]));
hero.object.visible = false; // the streets are the backdrop for the intro
party.setVisible(false);
controls.target.copy(hero.object.position).setY(0);
lights.setMood(BOARDS[board.id].env, true);
snow.fade(MOODS[BOARDS[board.id].env].snow);

// ---------------- Game glue ----------------
let locked = false;
let transitioning = false;
let guidance = '';
let musicOverride = null; // null: board song; 'silent' or a song name while a scene/fight owns the music
const v3 = new Vector3();

const popupAt = (obj, y, text, cls) => labels.popup(obj.getWorldPosition(new Vector3()).add({ x: 0, y, z: 0 }), text, cls);
const popupHero = (text, cls) => popupAt(hero.object, 1.05, text, cls);
const popupNpc = (npc, text, cls) => popupAt(npc.object, (npc.top ?? 1.05) - 0.2, text, cls);

function boardSong(id = board.id) {
  if (id === 'portal') {
    if (f.finale === 'won') return 'aftermath';
    return concertOn(state) && !f.massacre ? 'concert' : 'harbor';
  }
  return BOARD_SONG[id];
}

function music(name, o) {
  if (o?.silent) { musicOverride = 'silent'; audio.music(null); return; }
  if (name) { musicOverride = name; audio.music(name); return; }
  musicOverride = null;
  audio.music(boardSong());
}

const hud = createHUD({
  onTrack() {
    state.tracked = !state.tracked;
    audio.sfx('select');
    changed();
  },
});

function refreshMarkers() {
  const step = currentStep(state);
  // Anyone who left their board (the rat joining the party) loses their marker.
  for (const [npc, m] of markers) {
    if (board.npcs.get(npc.id) !== npc) m.show(false);
  }
  for (const [id, npc] of board.npcs) {
    const m = markers.get(npc);
    if (!m) continue;
    let html = null;
    let cls = '';
    if (!present(id) || npc.defeated) html = null;
    else if (step.board === board.id && step.npc === id) { html = '!'; cls = 'quest'; }
    else if (isHostile(id)) { html = '☠'; cls = 'boss'; }
    else if (id === 'grocer' || id === 'armorer') { html = '<i class="coin"></i>'; cls = 'shop'; }
    m.show(!!html);
    if (html) {
      m.set(html);
      m.el.className = `label marker ${cls}`;
    }
  }
}

function refreshExitLabels() {
  for (const { label, ex, board: b } of exitLabels) {
    if (b !== board) continue;
    const hidden = !ex.open && HIDDEN_LOCKS.has(ex.lock);
    label.show(!hidden);
    label.set(`${ARROWS[ex.side]} ${boardName(ex.to)}${ex.open ? '' : ' <span class="lock">🔒</span>'}`);
    label.el.classList.toggle('locked', !ex.open);
  }
}

let stageSlid = false;
function changed() {
  board.refresh(present, openExit);
  party.setGear({ leather: state.gear.leather });
  if (f.stageMoved && !stageSlid) {
    stageSlid = true;
    const stage = boards.get('portal')?.props.stage;
    if (stage?.userData.slide) tween(2.2, (k) => stage.userData.slide(k), ease.inOut);
  }
  refreshMarkers();
  refreshExitLabels();
  updateWaypoint(true);
  renderHud();
  if (!encounters?.active && musicOverride === null && !transitioning) audio.music(boardSong());
}

function renderHud() {
  hud.render(state, { boardName: boardName(board.id), guidance, step: currentStep(state) });
}

function advanceSong(n = 1) {
  if (!concertOn(state)) return;
  state.songs = Math.min(SETLIST, state.songs + n);
  audio.sfx('blip');
  popupHero(`♪ ${t('ui.setlist', { n: state.songs, max: SETLIST })}`, 'luck');
  changed();
  if (state.songs >= SETLIST) scenes.timeUp(board.id === 'portal' && !transitioning);
}

// ---------------- Scene API (see game/scenes.js) ----------------
const choice = (label, onSelect, sub, disabled) => ({ label, onSelect, sub, disabled });
const close = () => dialog.hide();

/** Characters look at the hero when spoken to (objects and the seated hunters stay put). */
function turnToHero(npc) {
  if (!npc || npc.static || npc.defeated || npc.id === 'aeh' || npc.id === 'oz') return;
  npc.faceTowards(hero.object.position.clone().sub(board.group.position));
}

function say(id, text, choices = []) {
  turnToHero(board.npcs.get(id));
  dialog.show({ name: t(`npc.${id}`), color: CAST[id]?.color ?? '#4a3a2e', text, choices });
}
function narr(text, choices = [], title) {
  dialog.show({ name: title ?? t('ui.narrator'), color: '#2e2a26', text, choices });
}

const groundY = (p) => {
  const c = board.cellFromWorld(p);
  return board.worldPos(c.gx, c.gz).y;
};
function dicePos() {
  return hero.object.position.clone().add(new Vector3(0.6, 0, 0.5));
}

async function check(skill, dc, { adv = 0 } = {}) {
  const best = bestAt(skill);
  const bonus = best.bonus + adv;
  const who = t(`party.${best.role}`);
  const skillName = t(`skill.${skill}`);
  narr(t('check.rolling', { who, skill: skillName, bonus, dc }) + (adv ? t('check.adv', { n: adv }) : ''), []);
  locked = true;
  audio.sfx('diceShake');
  const at = dicePos();
  const r = await dice.roll(at, groundY(at), (n) => (n === 20 ? 'crit' : n === 1 ? 'fumble' : n + bonus >= dc ? 'success' : 'fail'));
  locked = false;
  const ok = r === 20 || (r !== 1 && r + bonus >= dc);
  const p = { who, r, bonus, total: r + bonus, dc };
  const line = r === 20 ? t('check.crit', p) : r === 1 ? t('check.fumble', p) : t(ok ? 'check.success' : 'check.fail', p);
  return { ok, r, total: r + bonus, line: `<span class="check-line">${line}</span>` };
}

async function rollDie(sides) {
  locked = true;
  audio.sfx('diceShake');
  const at = dicePos();
  const r = await dice.roll(at, groundY(at), (n) => (n === 1 ? 'fumble' : n >= sides - 1 ? 'crit' : n > sides / 2 ? 'success' : 'fail'), sides);
  locked = false;
  return r;
}

function walkNpc(id, cells) {
  const npc = board.npcs.get(id);
  if (!npc?.moveAlong || !cells.length) return Promise.resolve();
  const last = cells.at(-1);
  board.relocate(npc, { gx: last[0], gz: last[1] });
  const b = board;
  const steps = cells.map(([gx, gz]) => ({ gx, gz, pos: b.localPos(gx, gz) }));
  return new Promise((done) => npc.moveAlong(steps, done));
}

const S = {
  state,
  say,
  narr,
  c: choice,
  bye: (label) => choice(label ?? t('common.farewell'), close),
  close,
  check,
  rollDie,
  changed: () => changed(),
  sfx: (name, o) => audio.sfx(name, o),
  music,
  get fights() { return encounters; },
  npc: (id) => board.npcs.get(id),
  board: () => board,
  walkNpc,
  travel(id, cell, dirName) {
    const [dx, dz] = SIDE_DIR[dirName] ?? [0, 1];
    return switchBoard(getBoard(id), cell, new Vector3(dx, 0, dz));
  },
  popupHero,
  popupNpc,
  advanceSong,
  ending: showEnding,
  party,
  lock: (v) => { locked = v; },
};
const scenes = createScenes(S);

const encounters = createEncounters({
  state,
  dialog,
  hero,
  dice,
  changed: () => changed(),
  popupHero,
  popupNpc,
  lock: (v) => { locked = v; },
  npc: (id) => board.npcs.get(id),
  groundY,
  sfx: (name, o) => audio.sfx(name, o),
  music,
  present: (id) => present(id) && board.npcs.has(id),
  async respawn(boardId, cell) {
    if (boardId === board.id) {
      hero.place(cell, board.worldPos(cell.gx, cell.gz));
      party.gather(isFreeForParty);
      music(null);
      changed();
      return;
    }
    await switchBoard(getBoard(boardId), cell, new Vector3(0, 0, 1));
  },
});

function interact(occ) {
  if (encounters.active) return;
  const npc = occ.npc;
  hero.faceTowards(npc.object.getWorldPosition(v3));
  turnToHero(npc);
  scenes.open(occ.id);
}

// ---------------- Movement ----------------
const toSteps = (cells) => cells.map((c) => ({ ...c, pos: board.worldPos(c.gx, c.gz) }));
/** Exit tiles only count as walkable when they are the destination. */
const blockedFor = (goal) => (x, z) =>
  board.isBlocked(x, z) || (!!board.exitAt(x, z) && !(goal && goal.gx === x && goal.gz === z));
const isFreeForParty = (x, z) =>
  board.isFloor(x, z) && !board.isBlocked(x, z) && !board.exitAt(x, z) && !(x === hero.cell.gx && z === hero.cell.gz);

/** Can the hero talk to `t` from cell `c`? Next to it, or across bars or a counter. */
function canReach(c, tgt) {
  const dx = tgt.gx - c.gx;
  const dz = tgt.gz - c.gz;
  const d = Math.abs(dx) + Math.abs(dz);
  if (d === 1) return true;
  if (d === 2 && (dx === 0 || dz === 0)) {
    const mid = board.cellAt(c.gx + dx / 2, c.gz + dz / 2);
    return !!mid && (mid.wall === 'bars' || mid.wall === 'counter');
  }
  return false;
}

function lockedExitMessage(gx, gz) {
  const ex = board.exitAt(gx, gz);
  if (ex && !ex.open) {
    popupHero(t(`lock.${ex.lock}`), 'info');
    return true;
  }
  return false;
}

function goTo(gx, gz) {
  if (locked || transitioning) return;
  const target = { gx, gz };
  const occ = board.occupantAt(gx, gz);
  if (occ?.npc) {
    if (canReach(hero.cell, target) && !hero.isMoving) return interact(occ);
    const path = findPath(hero.cell, target, (x, z) => canReach({ gx: x, gz: z }, target), blockedFor(null));
    if (!path) { popupHero(t('ui.tooFar'), 'info'); audio.sfx('bump'); return; }
    dialog.hide();
    hero.moveAlong(toSteps(path), () => interact(occ));
    return;
  }
  if (board.isBlocked(gx, gz)) {
    if (!lockedExitMessage(gx, gz)) audio.sfx('bump');
    return;
  }
  const path = findPath(hero.cell, target, (x, z) => x === gx && z === gz, blockedFor(target));
  if (!path) return;
  dialog.hide();
  hero.moveAlong(toSteps(path));
}

hero.onStep = (cell) => {
  audio.sfx('step');
  const coin = board.collectCoin(cell.gx, cell.gz);
  if (coin) {
    audio.sfx('coin');
    state.gold += coin;
    popupHero(`+${coin}g`, 'gold');
    changed();
  }
  const exit = board.exitAt(cell.gx, cell.gz);
  if (exit && exit.open && !transitioning) {
    hero.stop();
    travel(exit, cell);
  }
};

// ---------------- Board switching ----------------
async function travel(exit, fromCell) {
  const to = getBoard(exit.to);
  const back = to.exits.find((e) => e.to === board.id);
  const idx = Math.max(0, exit.cells.findIndex(([x, z]) => x === fromCell.gx && z === fromCell.gz));
  const [ax, az] = back.cells[Math.min(idx, back.cells.length - 1)];
  const arrival = { gx: ax - back.dir.x, gz: az - back.dir.z }; // one step inward
  await switchBoard(to, arrival, exit.dir);
}

/**
 * Lift the party, slide the old board away and the new one in underneath,
 * then set everyone down around `arrival`.
 */
async function switchBoard(to, arrival, dir) {
  transitioning = true;
  locked = true;
  hoverRing.visible = false;
  waypoint.hide();
  party.setVisible(false);
  hero.object.visible = true;
  const from = board;
  const moved = from !== to;
  to.refresh(present, openExit);
  const env = BOARDS[to.id].env;
  lights.setMood(env);
  snow.fade(MOODS[env].snow);

  const P = hero.object.position.clone();
  const lift = 1.0;
  if (moved) {
    const local = to.localPos(arrival.gx, arrival.gz);
    const finalOff = new Vector3(P.x - local.x, 0, P.z - local.z);
    const span = Math.max(to.W, to.H, from.W, from.H) + 10;
    const startOff = finalOff.clone().addScaledVector(dir, span);
    to.group.position.copy(startOff);
    to.group.visible = true;
    banner.show(boardName(to.id), t(`board.${to.id}.subtitle`), t('ui.entering'));
    musicOverride = null;
    audio.music(boardSong(to.id));
    audio.sfx('lift');

    const fromStart = from.group.position.clone();
    await tween(0.3, (k) => { hero.object.position.y = P.y + k * lift; }, ease.outCubic);
    audio.sfx('whoosh');
    await tween(1.2, (k) => {
      from.group.position.copy(fromStart).addScaledVector(dir, -span * k);
      to.group.position.lerpVectors(startOff, finalOff, k);
    }, ease.inOut);
    from.group.visible = false;
    table.recenter(finalOff.x + to.W / 2, finalOff.z + to.H / 2);
  }

  board = to;
  state.board = to.id;
  party.setBoard(to);
  const ground = to.worldPos(arrival.gx, arrival.gz);
  hero.place(arrival, ground.clone().setY(ground.y + lift));
  await tween(0.28, (k) => { hero.object.position.y = ground.y + (1 - k * k) * lift; });
  hero.object.position.y = ground.y;
  hero.land();
  audio.sfx('land');
  party.gather(isFreeForParty);

  if (moved) advanceSong(1);
  transitioning = false;
  locked = false;
  changed();
  if (moved) scenes.onEnter(to.id);
}

// ---------------- Waypoint ----------------
let wpKey = '';
function updateWaypoint(force = false) {
  if (transitioning) return;
  const step = currentStep(state);
  const obj = step.board && step.npc ? step : null;
  const k = `${board.id}|${hero.cell.gx},${hero.cell.gz}|${state.tracked}|${obj?.board}|${obj?.npc}`;
  if (!force && k === wpKey) return;
  wpKey = k;
  const prevGuidance = guidance;
  guidance = '';
  if (!obj) {
    waypoint.hide();
  } else if (obj.board === board.id) {
    const npc = board.npcs.get(obj.npc);
    if (!npc || !present(obj.npc)) {
      waypoint.hide();
    } else {
      const goal = npc.cell;
      const path = canReach(hero.cell, goal) ? [] : findPath(hero.cell, goal, (x, z) => canReach({ gx: x, gz: z }, goal), blockedFor(null)) ?? [];
      const pts = [hero.cell, ...path].map((c) => board.worldPos(c.gx, c.gz));
      if (state.tracked) waypoint.set(pts, board.worldPos(goal.gx, goal.gz), (npc.top ?? 1.05) + 0.55);
      else waypoint.hide();
      guidance = t('ui.find');
    }
  } else {
    const hint = routeHint(board.id, obj, state);
    const exit = hint && board.exits.find((e) => e.to === hint.next);
    if (exit) {
      const cells = exit.cells.map(([gx, gz]) => ({ gx, gz }));
      const dist = (c) => Math.abs(c.gx - hero.cell.gx) + Math.abs(c.gz - hero.cell.gz);
      cells.sort((a, b) => dist(a) - dist(b));
      const goal = cells[0];
      const path = findPath(hero.cell, goal, (x, z) => x === goal.gx && z === goal.gz, blockedFor(goal)) ?? [];
      const pts = [hero.cell, ...path].map((c) => board.worldPos(c.gx, c.gz));
      if (state.tracked) waypoint.set(pts, board.worldPos(goal.gx, goal.gz), 1.2);
      else waypoint.hide();
      guidance = t('ui.route', { side: t(`ui.sides.${exit.side}`), next: boardName(hint.next) }) +
        (hint.next !== obj.board ? t('ui.routeOn', { final: boardName(obj.board) }) : '');
    } else {
      waypoint.hide();
    }
  }
  if (guidance !== prevGuidance && !force) renderHud();
}

// ---------------- Ending ----------------
const endingEl = document.createElement('div');
endingEl.id = 'ending';
endingEl.hidden = true;
document.body.appendChild(endingEl);

function showEnding(kind, roll) {
  state.ending = kind;
  dialog.hide();
  locked = true;
  changed();
  music(kind === 'death' ? null : 'aftermath', kind === 'death' ? { silent: true } : undefined);
  const lines = [
    t(f.victimsDead ? 'ending.victimsDead' : 'ending.victimsSaved'),
    f.hunters === 'ally' ? t('ending.huntersAlly') : f.hunters === 'dead' ? t('ending.huntersDead') : f.huntersJoined ? t('ending.huntersOther') : '',
    state.flags.searched.rat ? t('ending.rat') : '',
    t('ending.songs', { n: state.songs }),
  ].filter(Boolean);
  endingEl.className = `ending-${kind}`;
  endingEl.innerHTML = `
    <div class="ending-card">
      <div class="ending-roll">${t('ending.rolled', { r: roll })}</div>
      <h1>${t(`ending.${kind}.title`)}</h1>
      <p>${t(`ending.${kind}.text`)}</p>
      ${kind !== 'death' ? `<p class="ending-below">${t('ending.below')}</p>` : ''}
      <div class="ending-summary"><h2>${t('ending.summary')}</h2><ul>${lines.map((l) => `<li>${l}</li>`).join('')}</ul></div>
      <div class="ending-tbc">${t('ending.tbc')}</div>
      <div class="ending-buttons">
        ${kind !== 'safe' ? `<button type="button" data-act="retry">${t('ending.retry')}</button>` : ''}
        <button type="button" data-act="again">${t('ending.again')}</button>
      </div>
    </div>`;
  endingEl.hidden = false;
  requestAnimationFrame(() => endingEl.classList.add('show'));
}

endingEl.addEventListener('click', (e) => {
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (act === 'again') window.location.reload();
  if (act === 'retry') {
    endingEl.hidden = true;
    endingEl.classList.remove('show');
    state.ending = null;
    locked = false;
    music(null);
    changed();
    scenes.open('well');
  }
});

// ---------------- Pointer ----------------
const hoverRing = new Mesh(
  new RingGeometry(0.34, 0.41, 40),
  new MeshBasicMaterial({ color: '#ffd76a', transparent: true, opacity: 0.8, depthWrite: false }),
);
hoverRing.rotation.x = -Math.PI / 2;
hoverRing.visible = false;
scene.add(hoverRing);

const raycaster = new Raycaster();
const pointer = new Vector2();
const groundPlane = new Plane(new Vector3(0, 1, 0), 0);
let hoveredTag = null;
let downAt = null;

function pickCell(e) {
  pointer.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  const list = [...board.npcs.values()].filter((n) => n.object.visible && present(n.id));
  const objs = list.map((n) => n.object);
  const hit = raycaster.intersectObjects(objs, true)[0];
  if (hit) {
    let o = hit.object;
    while (o.parent && !objs.includes(o)) o = o.parent;
    const npc = list.find((n) => n.object === o);
    if (npc) return { ...npc.cell };
  }
  const p = raycaster.ray.intersectPlane(groundPlane, v3);
  return p ? board.cellFromWorld(p) : null;
}

renderer.domElement.addEventListener('pointermove', (e) => {
  hoveredTag?.show(false);
  hoveredTag = null;
  if (transitioning || !hero.object.visible) { hoverRing.visible = false; return; }
  const c = pickCell(e);
  if (!c || !board.cellAt(c.gx, c.gz)) { hoverRing.visible = false; return; }
  const occ = board.occupantAt(c.gx, c.gz);
  const exit = board.exitAt(c.gx, c.gz);
  const blocked = board.isBlocked(c.gx, c.gz);
  hoverRing.visible = !blocked || !!occ?.npc;
  hoverRing.material.color.set(occ?.npc ? (isHostile(occ.id) ? '#ff6a5a' : '#7fe0ff') : exit ? '#ffffff' : '#ffd76a');
  board.worldPos(c.gx, c.gz, hoverRing.position).y += 0.006;
  if (occ?.npc) {
    hoveredTag = nameTags.get(occ.npc);
    hoveredTag?.show(true);
  }
  renderer.domElement.style.cursor = blocked && !occ?.npc ? 'not-allowed' : 'pointer';
});
renderer.domElement.addEventListener('pointerdown', (e) => { downAt = { x: e.clientX, y: e.clientY }; });
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!downAt || Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 5) return;
  if (!hero.object.visible) return;
  const c = pickCell(e);
  if (c) goTo(c.gx, c.gz);
});

// ---------------- Keyboard (camera-relative WASD / arrows) ----------------
const held = new Set();
const KEYMAP = { w: 'f', arrowup: 'f', s: 'b', arrowdown: 'b', a: 'l', arrowleft: 'l', d: 'r', arrowright: 'r' };
window.addEventListener('keydown', (e) => {
  const k = KEYMAP[e.key.toLowerCase()];
  if (k) { held.add(k); e.preventDefault(); }
});
window.addEventListener('keyup', (e) => held.delete(KEYMAP[e.key.toLowerCase()]));
window.addEventListener('blur', () => held.clear());

let bumpCooldown = 0;
function keyboardStep(dt) {
  bumpCooldown -= dt;
  if (locked || transitioning || hero.isMoving || !held.size || !hero.object.visible) return;
  const fwdV = v3.subVectors(controls.target, camera.position);
  const fwd = Math.abs(fwdV.x) > Math.abs(fwdV.z) ? { x: Math.sign(fwdV.x), z: 0 } : { x: 0, z: Math.sign(fwdV.z) };
  const right = { x: -fwd.z, z: fwd.x };
  const dir = held.has('f') ? fwd : held.has('b') ? { x: -fwd.x, z: -fwd.z }
    : held.has('r') ? right : { x: -right.x, z: -right.z };
  const next = { gx: hero.cell.gx + dir.x, gz: hero.cell.gz + dir.z };
  const occ = board.occupantAt(next.gx, next.gz);
  if (occ?.npc) {
    held.clear();
    interact(occ);
  } else if (board.isBlocked(next.gx, next.gz)) {
    if (bumpCooldown <= 0) {
      hero.bump(dir);
      if (!lockedExitMessage(next.gx, next.gz)) audio.sfx('bump');
      bumpCooldown = 0.6;
    }
  } else {
    dialog.hide();
    hero.moveAlong(toSteps([next]));
  }
}

// ---------------- Resize ----------------
window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  fx.setSize(w, h);
});

// ---------------- Start ----------------
createDebugUI({ fx, lights });
createSettings(audio, realDice);
table.recenter(board.W / 2, board.H / 2);
changed();
scenes.intro();

// Browsers only allow audio after a user gesture.
const unlockAudio = () => audio.unlock();
window.addEventListener('pointerdown', unlockAudio);
window.addEventListener('keydown', unlockAudio);

const hint = document.getElementById('hint');
function applyLanguage() {
  if (hint) hint.textContent = t('ui.hint');
  for (const [npc, tag] of nameTags) tag.set(t(`npc.${npc.id}`));
  changed();
  if (!state.route) scenes.intro();
  else if (dialog.isOpen && !locked && !encounters.active) dialog.hide();
}
onLangChange(applyLanguage);
if (hint) hint.textContent = t('ui.hint');

const clock = new Clock();
const focusPoint = new Vector3();
const follow = new Vector3();
const keyOffset = lights.key.position.clone();

renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  updateTweens(dt);
  keyboardStep(dt);
  party.update(dt);
  for (const b of boards.values()) {
    if (!b.group.visible) continue;
    b.animate(dt);
    for (const npc of b.npcs.values()) npc.update(dt);
  }
  dice.update(dt);
  updateWaypoint();
  waypoint.update(dt);
  lights.update(dt);
  snow.update(dt, controls.target);

  // Camera + shadow light follow the hero (but hold still while boards swap).
  if (!transitioning) {
    follow.copy(hero.object.position).setY(0).sub(controls.target).multiplyScalar(Math.min(1, dt * 4));
    controls.target.add(follow);
    camera.position.add(follow);
  }
  controls.update();
  lights.key.position.copy(controls.target).add(keyOffset);
  lights.key.target.position.copy(controls.target);

  if (fx.params.autoFocus) {
    focusPoint.copy(hero.object.position).setY(hero.object.position.y + 0.45).project(camera);
    const target = (focusPoint.y + 1) / 2;
    fx.params.focusY += (target - fx.params.focusY) * Math.min(1, dt * 6);
  }

  labels.update();
  fx.render(dt);
});
