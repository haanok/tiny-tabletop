import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  DoubleSide,
  Group,
  Mesh,
  PointLight,
  TorusGeometry,
} from 'three';
import { paint, metal, glow, castAll, seededRandom } from '../minis/materials.js';
import { buildHorse } from '../minis/creatures.js';
import { OBJECTS } from './objects.js';

// Every builder returns a Group centred on its footprint, sitting at y = 0.
// Optional g.userData.animate(t, dt) is called each frame while the board is shown.

const M = {
  wood: paint('#6b4a2e'),
  darkWood: paint('#3e2a1a'),
  oldWood: paint('#5a4a3a'),
  iron: metal('#34363a', { roughness: 0.6 }),
  linen: paint('#cfc6b0'),
  blanket: paint('#5a2a24'),
  blanket2: paint('#2a3a4a'),
  straw: paint('#a08a4a'),
  stone: paint('#6e6a64'),
  stoneDark: paint('#4a4744'),
  snow: paint('#e4ecf4'),
  flame: glow('#ffa040', 3),
  ember: glow('#ff5a1a', 2.2),
  candle: paint('#e8dcc0'),
  red: paint('#7a1f24'),
  brass: metal('#b08a46'),
  glass: glow('#ffd08a', 1.6),
};

function box(w, h, d, mat, x = 0, y = 0, z = 0) {
  const m = new Mesh(new BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  return m;
}
function cyl(rt, rb, h, seg, mat, x = 0, y = 0, z = 0) {
  const m = new Mesh(new CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z);
  return m;
}
function legs4(g, w, d, h, mat, t = 0.035) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box(t, h, t, mat, sx * (w / 2 - t), h / 2, sz * (d / 2 - t)));
}
function flicker(light, base, t, seed = 0) {
  light.intensity = base * (0.85 + Math.sin(t * 13 + seed) * 0.07 + Math.sin(t * 7.3 + seed * 2) * 0.08);
}
function flameCluster(g, x, y, z, n = 3, r = 0.05) {
  const flames = [];
  for (let i = 0; i < n; i++) {
    const f = new Mesh(new ConeGeometry(r, r * 3.2, 5), i % 2 ? M.ember : M.flame);
    f.position.set(x + (i - (n - 1) / 2) * r * 0.9, y + r * 1.4, z + (i % 2 ? r * 0.4 : -r * 0.3));
    g.add(f);
    flames.push(f);
  }
  return flames;
}

export function bed({ blanket = 0 } = {}) {
  const g = new Group();
  g.add(box(0.5, 0.18, 0.86, M.wood, 0, 0.12, 0));
  g.add(box(0.46, 0.08, 0.82, M.linen, 0, 0.25, 0));
  g.add(box(0.48, 0.05, 0.52, blanket ? M.blanket2 : M.blanket, 0, 0.29, 0.14));
  g.add(box(0.3, 0.06, 0.16, M.linen, 0, 0.31, -0.3));
  g.add(box(0.52, 0.34, 0.05, M.darkWood, 0, 0.2, -0.44));
  return castAll(g);
}

export function cot() {
  const g = new Group();
  g.add(box(0.44, 0.06, 0.84, M.oldWood, 0, 0.16, 0));
  legs4(g, 0.44, 0.84, 0.14, M.oldWood);
  g.add(box(0.4, 0.05, 0.78, M.straw, 0, 0.21, 0));
  const blanket = box(0.42, 0.03, 0.4, paint('#4a4236'), 0, 0.245, 0.15);
  blanket.rotation.y = 0.08;
  g.add(blanket);
  return castAll(g);
}

export function bucket() {
  const g = new Group();
  g.add(cyl(0.11, 0.09, 0.2, 8, M.oldWood, 0, 0.1, 0));
  const band = new Mesh(new TorusGeometry(0.105, 0.008, 3, 10), M.iron);
  band.rotation.x = Math.PI / 2;
  band.position.y = 0.15;
  g.add(band);
  return castAll(g);
}

export function table({ w = 0.8, d = 0.6, food = false, seed = 1 } = {}) {
  const g = new Group();
  g.add(box(w, 0.04, d, M.wood, 0, 0.38, 0));
  legs4(g, w, d, 0.36, M.darkWood);
  const rand = seededRandom(seed);
  if (food) {
    for (let i = 0; i < 4; i++) {
      const plate = cyl(0.06, 0.05, 0.015, 8, paint('#c8c0b0'), (rand() - 0.5) * w * 0.7, 0.41, (rand() - 0.5) * d * 0.6);
      g.add(plate);
      const bit = new Mesh(new DodecahedronGeometry(0.03, 0), paint(['#8a5a2a', '#c89a4a', '#6a8a3a'][i % 3]));
      bit.position.copy(plate.position).y += 0.025;
      g.add(bit);
    }
    g.add(box(0.2, 0.06, 0.1, paint('#c8a060'), w * 0.25, 0.43, -d * 0.2));
  } else {
    for (let i = 0; i < 2; i++) g.add(cyl(0.025, 0.022, 0.06, 7, metal('#8a8478'), (rand() - 0.5) * w * 0.6, 0.43, (rand() - 0.5) * d * 0.5));
  }
  return castAll(g);
}

/** Basement table strewn with notes and a lantern (casts the only light down there). */
export function huntersTable() {
  const g = table({ w: 1.6, d: 0.6, seed: 7 });
  const rand = seededRandom(3);
  for (let i = 0; i < 6; i++) {
    const p = box(0.14, 0.004, 0.18, paint('#d8ccb0'), (rand() - 0.5) * 1.2, 0.403, (rand() - 0.5) * 0.4);
    p.rotation.y = rand() * 3;
    g.add(p);
  }
  g.add(box(0.06, 0.08, 0.06, M.glass, 0.1, 0.44, 0));
  g.add(box(0.07, 0.01, 0.07, M.iron, 0.1, 0.49, 0));
  const light = new PointLight('#ffb060', 1.8, 4.5, 1.6);
  light.position.set(0.1, 0.65, 0);
  g.add(light);
  g.userData.animate = (t) => flicker(light, 1.8, t, 4);
  return g;
}

export function stool() {
  const g = new Group();
  g.add(cyl(0.11, 0.11, 0.04, 8, M.wood, 0, 0.24, 0));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const l = box(0.025, 0.24, 0.025, M.darkWood, Math.cos(a) * 0.07, 0.12, Math.sin(a) * 0.07);
    g.add(l);
  }
  return castAll(g);
}

export function bench({ w = 0.9 } = {}) {
  const g = new Group();
  g.add(box(w, 0.04, 0.2, M.wood, 0, 0.24, 0));
  for (const x of [-1, 1]) g.add(box(0.04, 0.24, 0.18, M.darkWood, x * (w / 2 - 0.06), 0.12, 0));
  return castAll(g);
}

export function barrel({ snow = false } = {}) {
  const g = new Group();
  const b = cyl(0.15, 0.15, 0.4, 9, M.oldWood, 0, 0.2, 0);
  g.add(b);
  for (const y of [0.06, 0.34]) {
    const band = new Mesh(new TorusGeometry(0.152, 0.01, 3, 12), M.iron);
    band.rotation.x = Math.PI / 2;
    band.position.y = y;
    g.add(band);
  }
  if (snow) g.add(cyl(0.14, 0.15, 0.04, 9, M.snow, 0, 0.42, 0));
  return castAll(g);
}

export function crates({ snow = false } = {}) {
  const g = new Group();
  for (const [x, y, z, s] of [[-0.14, 0.13, 0, 0.26], [0.15, 0.11, 0.06, 0.22], [0.0, 0.37, 0.02, 0.22]]) {
    const c = box(s, s, s, paint('#7a5a36'), x, y, z);
    c.rotation.y = x * 2;
    g.add(c);
    g.add(box(s + 0.01, 0.025, s + 0.01, M.darkWood, x, y + s * 0.3, z).rotateY(x * 2));
    if (snow && y > 0.3) g.add(box(s * 0.95, 0.03, s * 0.95, M.snow, x, y + s / 2 + 0.015, z));
  }
  return castAll(g);
}

/** Wall torch in an iron bracket; place on a wall tile, yaw so +Z faces the room. */
export function sconce({ intensity = 1.6 } = {}) {
  const g = new Group();
  g.add(box(0.05, 0.12, 0.04, M.iron, 0, 0.55, 0.5));
  const stick = cyl(0.016, 0.012, 0.18, 5, M.darkWood, 0, 0.62, 0.56);
  stick.rotation.x = 0.35;
  g.add(stick);
  const flames = flameCluster(g, 0, 0.66, 0.6, 2, 0.035);
  const light = new PointLight('#ff9a4a', intensity, 4.5, 1.7);
  light.position.set(0, 0.75, 0.8);
  g.add(light);
  castAll(g);
  g.userData.animate = (t) => {
    flames.forEach((f, i) => { f.scale.y = 0.8 + Math.sin(t * 11 + i * 2) * 0.25; });
    flicker(light, intensity, t, g.id);
  };
  return g;
}

/** A candelabra (three candles) for tabletops or shelves. */
export function candles({ intensity = 1.1, h = 0.4 } = {}) {
  const g = new Group();
  g.add(cyl(0.05, 0.06, 0.02, 8, M.brass, 0, h, 0));
  g.add(cyl(0.008, 0.008, 0.1, 5, M.brass, 0, h + 0.05, 0));
  g.add(box(0.14, 0.01, 0.01, M.brass, 0, h + 0.1, 0));
  const flames = [];
  for (const x of [-0.06, 0, 0.06]) {
    g.add(cyl(0.012, 0.012, 0.06, 5, M.candle, x, h + 0.14, 0));
    const f = new Mesh(new ConeGeometry(0.01, 0.03, 4), M.flame);
    f.position.set(x, h + 0.185, 0);
    g.add(f);
    flames.push(f);
  }
  const light = new PointLight('#ffb070', intensity, 3.5, 1.6);
  light.position.set(0, h + 0.35, 0);
  g.add(light);
  castAll(g);
  g.userData.animate = (t) => {
    flames.forEach((f, i) => { f.scale.y = 0.85 + Math.sin(t * 15 + i * 3) * 0.2; });
    flicker(light, intensity, t, g.id * 0.7);
  };
  return g;
}

/** Table with candles. */
export function candleTable({ seed = 1 } = {}) {
  const g = table({ w: 0.62, d: 0.62, seed });
  const c = candles({ h: 0.4, intensity: 1.0 });
  g.add(c);
  g.userData.animate = c.userData.animate;
  return g;
}

/** Inn hearth built into the west wall: the fireplace object turned to face +X. */
export function hearth() {
  const ctrl = OBJECTS.fireplace();
  const g = new Group();
  ctrl.object.rotation.y = Math.PI / 2;
  g.add(ctrl.object);
  g.userData.animate = (t, dt) => ctrl.update(dt);
  return g;
}

/**
 * The Yawning Portal's sturdy stage, built over the well (3×3 tiles).
 * userData.slide(k) slides it aside to reveal the shaft.
 */
export function stage() {
  const g = new Group();
  const well = new Group();
  const ring = new Mesh(new CylinderGeometry(1.25, 1.3, 0.12, 14, 1, true), paint('#5a5650', { side: DoubleSide }));
  ring.position.y = 0.06;
  const hole = new Mesh(new CylinderGeometry(1.2, 1.2, 0.02, 14), paint('#020202'));
  hole.position.y = 0.01;
  const rim = new Mesh(new TorusGeometry(1.25, 0.08, 4, 14), M.stone);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.12;
  well.add(ring, hole, rim);
  g.add(well);

  const platform = new Group();
  platform.add(box(2.9, 0.26, 2.9, M.darkWood, 0, 0.13, 0));
  const rand = seededRandom(5);
  for (let i = 0; i < 9; i++) {
    const plank = box(2.9, 0.025, 0.31, rand() < 0.5 ? M.wood : paint('#5e4128'), 0, 0.27, -1.3 + i * 0.325);
    platform.add(plank);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) platform.add(box(0.12, 0.3, 0.12, M.darkWood, sx * 1.38, 0.15, sz * 1.38));
  // Footlights: two shuttered lanterns at the front edge
  const lights = [];
  for (const x of [-1.1, 1.1]) {
    platform.add(box(0.1, 0.12, 0.1, M.iron, x, 0.34, 1.32), box(0.07, 0.08, 0.02, M.glass, x, 0.34, 1.37));
    const l = new PointLight('#ffc070', 1.4, 3.6, 1.5);
    l.position.set(x, 0.55, 1.6);
    platform.add(l);
    lights.push(l);
  }
  // A banner behind the performers
  const banner = box(2.4, 0.9, 0.03, M.red, 0, 0.75, -1.42);
  platform.add(banner, box(2.6, 0.05, 0.05, M.brass, 0, 1.22, -1.42));
  g.add(platform);
  castAll(g);
  hole.receiveShadow = false;

  g.userData.slide = (k) => {
    platform.position.set(-k * 2.6, Math.sin(k * Math.PI) * 0.15, k * 0.4);
    platform.rotation.y = k * 0.25;
  };
  g.userData.animate = (t) => lights.forEach((l, i) => flicker(l, 1.4, t, i * 3));
  return g;
}

/** Market stall with a snow-laden awning; goods: 'food' or 'arms'. */
export function stall({ goods = 'food', stripe = '#6a2a24' } = {}) {
  const g = new Group();
  g.add(box(0.86, 0.36, 0.42, M.wood, 0, 0.18, 0));
  g.add(box(0.9, 0.03, 0.46, M.darkWood, 0, 0.375, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box(0.04, 0.95, 0.04, M.darkWood, sx * 0.42, 0.475, sz * 0.2));
  const awn = new Group();
  const stripeMat = paint(stripe);
  for (let i = 0; i < 6; i++) awn.add(box(0.16, 0.02, 0.62, i % 2 ? M.linen : stripeMat, -0.4 + i * 0.16, 0, 0));
  awn.add(box(0.98, 0.04, 0.6, M.snow, 0, 0.03, -0.01));
  awn.position.set(0, 0.95, 0.04);
  awn.rotation.x = 0.22;
  g.add(awn);
  const rand = seededRandom(goods === 'food' ? 3 : 4);
  if (goods === 'food') {
    for (let i = 0; i < 5; i++) {
      const item = new Mesh(new DodecahedronGeometry(0.045, 0), paint(['#a83a2a', '#c8a050', '#6a8a3a', '#8a5a2a', '#d8c8a0'][i]));
      item.position.set(-0.32 + i * 0.16, 0.42, (rand() - 0.5) * 0.15);
      g.add(item);
    }
    g.add(cyl(0.05, 0.05, 0.12, 7, paint('#3a5a2a'), 0.3, 0.45, -0.12));
  } else {
    const steel = metal('#8d939b');
    for (let i = 0; i < 4; i++) {
      const blade = box(0.025, 0.36, 0.006, steel, -0.3 + i * 0.12, 0.6, -0.12);
      blade.rotation.z = (rand() - 0.5) * 0.2;
      g.add(blade, box(0.07, 0.012, 0.02, M.iron, -0.3 + i * 0.12, 0.43, -0.12));
    }
    g.add(box(0.24, 0.2, 0.04, paint('#5a3a22'), 0.25, 0.5, -0.1));
  }
  return castAll(g);
}

/** Iron street lamp with a lit glass head. */
export function lamp({ intensity = 2.0 } = {}) {
  const g = new Group();
  g.add(cyl(0.025, 0.035, 1.1, 6, M.iron, 0, 0.55, 0));
  g.add(cyl(0.06, 0.07, 0.06, 6, M.iron, 0, 0.03, 0));
  g.add(box(0.12, 0.16, 0.12, M.glass, 0, 1.16, 0));
  const capM = new Mesh(new ConeGeometry(0.11, 0.1, 4), M.iron);
  capM.rotation.y = Math.PI / 4;
  capM.position.y = 1.29;
  g.add(capM, new Mesh(new ConeGeometry(0.1, 0.06, 4), M.snow).translateY(1.33).rotateY(Math.PI / 4));
  const light = new PointLight('#ffc27a', intensity, 5.5, 1.6);
  light.position.y = 1.15;
  g.add(light);
  castAll(g);
  g.userData.animate = (t) => flicker(light, intensity, t, g.id);
  return g;
}

/** Fire pan on a tripod: the dray-stop warming fire. */
export function brazier() {
  const g = new Group();
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const leg = box(0.025, 0.42, 0.025, M.iron, Math.cos(a) * 0.12, 0.2, Math.sin(a) * 0.12);
    leg.rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25);
    g.add(leg);
  }
  const pan = new Mesh(new CylinderGeometry(0.2, 0.12, 0.1, 8, 1, true), paint('#2a2624', { side: DoubleSide }));
  pan.position.y = 0.42;
  g.add(pan, cyl(0.17, 0.17, 0.02, 8, M.ember, 0, 0.42, 0));
  const flames = flameCluster(g, 0, 0.43, 0, 4, 0.05);
  const light = new PointLight('#ff8a3a', 2.4, 5.5, 1.5);
  light.position.y = 0.8;
  g.add(light);
  castAll(g);
  g.userData.animate = (t) => {
    flames.forEach((f, i) => { f.scale.y = 0.7 + Math.sin(t * 10 + i * 2.1) * 0.3; f.rotation.y = t + i; });
    flicker(light, 2.4, t, 3);
  };
  return g;
}

/** Covered passenger dray (2 tiles long, east-west). */
export function dray() {
  const g = new Group();
  g.add(box(1.5, 0.08, 0.66, M.wood, 0, 0.32, 0));
  for (const sz of [-1, 1]) g.add(box(1.5, 0.18, 0.04, M.darkWood, 0, 0.44, sz * 0.32));
  g.add(box(0.04, 0.4, 0.66, M.darkWood, -0.73, 0.52, 0));
  for (const x of [-0.5, 0.5]) for (const sz of [-1, 1]) {
    const wheel = new Mesh(new TorusGeometry(0.17, 0.03, 4, 12), M.darkWood);
    wheel.position.set(x, 0.18, sz * 0.38);
    g.add(wheel, box(0.04, 0.3, 0.02, M.darkWood, x, 0.18, sz * 0.38), box(0.3, 0.04, 0.02, M.darkWood, x, 0.18, sz * 0.38));
  }
  // Canvas hood over hoops, with snow
  const hood = new Mesh(new CylinderGeometry(0.36, 0.36, 1.2, 9, 1, true, -Math.PI / 2, Math.PI), paint('#bfb49a', { side: DoubleSide }));
  hood.rotation.z = Math.PI / 2;
  hood.position.set(-0.1, 0.52, 0);
  hood.scale.set(1, 1, 0.92);
  g.add(hood);
  const snowCap = new Mesh(new CylinderGeometry(0.37, 0.37, 1.18, 9, 1, true, -Math.PI / 4, Math.PI / 2), paint('#e4ecf4', { side: DoubleSide }));
  snowCap.rotation.z = Math.PI / 2;
  snowCap.position.set(-0.1, 0.53, 0);
  g.add(snowCap);
  g.add(box(0.04, 0.04, 0.9, M.darkWood, 0.85, 0.3, 0.15), box(0.04, 0.04, 0.9, M.darkWood, 0.85, 0.3, -0.15));
  const lantern = box(0.06, 0.08, 0.06, M.glass, 0.72, 0.82, 0.3);
  g.add(lantern, box(0.02, 0.3, 0.02, M.iron, 0.72, 0.65, 0.3));
  const light = new PointLight('#ffc070', 1.2, 3.5, 1.6);
  light.position.set(0.72, 0.9, 0.5);
  g.add(light);
  castAll(g);
  g.userData.animate = (t) => flicker(light, 1.2, t, 5);
  return g;
}

/** A dray horse in harness, idly shifting its weight. */
export function horse() {
  const built = buildHorse();
  const g = new Group();
  g.add(built.figure);
  built.figure.rotation.y = Math.PI / 2;
  built.figure.position.y = 0;
  castAll(g);
  g.userData.animate = (t) => {
    built.rig.head.rotation.x = Math.sin(t * 0.7) * 0.08 + Math.max(0, Math.sin(t * 0.23)) * 0.25;
    built.rig.body.position.y = Math.sin(t * 1.3) * 0.005;
  };
  return g;
}

/** Hanging tavern sign on a bracket. */
export function sign({ text = '#7a1f24' } = {}) {
  const g = new Group();
  g.add(box(0.05, 1.3, 0.05, M.darkWood, 0, 0.65, 0));
  g.add(box(0.5, 0.04, 0.04, M.iron, 0.22, 1.25, 0));
  const board = box(0.38, 0.28, 0.03, M.wood, 0.28, 1.04, 0);
  g.add(board, box(0.24, 0.16, 0.035, paint(text), 0.28, 1.04, 0), box(0.4, 0.03, 0.05, M.snow, 0.28, 1.19, 0));
  castAll(g);
  g.userData.animate = (t) => { board.rotation.x = Math.sin(t * 1.4) * 0.06; };
  return g;
}

export function bin() {
  const g = new Group();
  g.add(cyl(0.16, 0.14, 0.38, 8, paint('#3a3a36'), 0, 0.19, 0));
  g.add(cyl(0.17, 0.17, 0.03, 8, paint('#2a2a26'), 0.04, 0.4, 0).rotateZ(0.2));
  for (let i = 0; i < 3; i++) {
    const s = new Mesh(new DodecahedronGeometry(0.07, 0), paint('#2a2a24'));
    s.position.set(0.2 + i * 0.05, 0.06, (i - 1) * 0.12);
    s.scale.set(1, 0.8, 1);
    g.add(s);
  }
  return castAll(g);
}

export function snowpile({ seed = 1 } = {}) {
  const g = new Group();
  const rand = seededRandom(seed);
  const geo = new DodecahedronGeometry(1, 1);
  for (let i = 0; i < 4; i++) {
    const m = new Mesh(geo, M.snow);
    const s = 0.12 + rand() * 0.14;
    m.scale.set(s * 1.4, s * 0.6, s);
    m.position.set((rand() - 0.5) * 0.5, s * 0.25, (rand() - 0.5) * 0.5);
    g.add(m);
  }
  return castAll(g);
}

export function desk() {
  const g = new Group();
  g.add(box(0.5, 0.5, 0.9, M.darkWood, 0, 0.25, 0));
  g.add(box(0.56, 0.04, 0.96, M.wood, 0, 0.52, 0));
  g.add(box(0.16, 0.005, 0.2, paint('#e0d6bc'), 0.05, 0.545, 0.15));
  const bell = new Mesh(new ConeGeometry(0.03, 0.04, 8), M.brass);
  bell.position.set(0.05, 0.56, -0.2);
  g.add(bell);
  const c = candles({ h: 0.54, intensity: 1.0 });
  c.position.z = -0.32;
  g.add(c);
  castAll(g);
  g.userData.animate = c.userData.animate;
  return g;
}

export function wardrobe() {
  const g = new Group();
  g.add(box(0.7, 0.85, 0.36, M.darkWood, 0, 0.425, 0));
  g.add(box(0.012, 0.75, 0.01, paint('#1e140c'), 0, 0.43, 0.185));
  g.add(box(0.74, 0.04, 0.4, M.wood, 0, 0.87, 0));
  return castAll(g);
}

export function armchair({ color = '#5a2a24' } = {}) {
  const g = new Group();
  const fab = paint(color);
  g.add(box(0.42, 0.18, 0.42, fab, 0, 0.18, 0));
  g.add(box(0.42, 0.36, 0.08, fab, 0, 0.36, -0.18));
  for (const x of [-1, 1]) g.add(box(0.07, 0.14, 0.4, fab, x * 0.2, 0.32, 0));
  legs4(g, 0.4, 0.4, 0.1, M.darkWood, 0.03);
  return castAll(g);
}

export function shelf() {
  const g = new Group();
  g.add(box(0.8, 0.8, 0.22, M.darkWood, 0, 0.4, 0));
  const rand = seededRandom(6);
  for (const y of [0.25, 0.55]) {
    g.add(box(0.76, 0.02, 0.24, M.wood, 0, y, 0.01));
    for (let i = 0; i < 5; i++) {
      const bottle = cyl(0.025, 0.028, 0.12 + rand() * 0.05, 6, paint(['#2a4a2a', '#5a2a1a', '#3a3a5a', '#7a6a3a'][i % 4], { roughness: 0.3 }), -0.3 + i * 0.15, y + 0.08, 0.04);
      g.add(bottle);
    }
  }
  return castAll(g);
}

/** Bottles and taps lining the bar counter (decorative, sits on a counter tile). */
export function bottles({ seed = 1 } = {}) {
  const g = new Group();
  const rand = seededRandom(seed);
  for (let i = 0; i < 3; i++) {
    const b = cyl(0.022, 0.025, 0.11, 6, paint(['#2a4a2a', '#5a2a1a', '#6a5a2a'][i % 3], { roughness: 0.3 }), (rand() - 0.5) * 0.5, 0.62, (rand() - 0.5) * 0.4);
    g.add(b);
  }
  g.add(cyl(0.03, 0.026, 0.06, 7, metal('#8a8478'), 0.15, 0.59, 0.1));
  return castAll(g);
}

export function stairs() {
  const g = new Group();
  for (let i = 0; i < 5; i++) g.add(box(0.8, 0.1 + i * 0.12, 0.2, M.wood, 0, (0.1 + i * 0.12) / 2, 0.4 - i * 0.2));
  return castAll(g);
}

/** Wooden porch steps & door frame on a building front (decorative). */
export function doorway({ color = '#3e2a1a' } = {}) {
  const g = new Group();
  g.add(box(0.5, 0.7, 0.06, paint(color), 0, 0.35, -0.47));
  g.add(box(0.6, 0.06, 0.1, M.darkWood, 0, 0.73, -0.45));
  g.add(box(0.6, 0.05, 0.25, M.stone, 0, 0.025, -0.38));
  return castAll(g);
}

export const PROP_BUILDERS = {
  bed: (p) => bed(p),
  cot: () => cot(),
  bucket: () => bucket(),
  table: (p) => table(p),
  huntersTable: () => huntersTable(),
  stool: () => stool(),
  bench: (p) => bench(p),
  barrel: (p) => barrel(p),
  crates: (p) => crates(p),
  sconce: (p) => sconce(p),
  candles: (p) => candles(p),
  candleTable: (p) => candleTable(p),
  hearth: () => hearth(),
  stage: () => stage(),
  stall: (p) => stall(p),
  lamp: (p) => lamp(p),
  brazier: () => brazier(),
  dray: () => dray(),
  horse: () => horse(),
  sign: (p) => sign(p),
  bin: () => bin(),
  snowpile: (p) => snowpile(p),
  desk: () => desk(),
  wardrobe: () => wardrobe(),
  armchair: (p) => armchair(p),
  shelf: () => shelf(),
  bottles: (p) => bottles(p),
  stairs: () => stairs(),
  doorway: (p) => doorway(p),
};
