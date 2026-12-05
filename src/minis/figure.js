import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  Mesh,
  SphereGeometry,
  TorusGeometry,
} from 'three';
import { BASE_HEIGHT, createBase } from './base.js';
import { paint, metal, glow, castAll } from './materials.js';
import { tween, flash, materialsOf, ease } from '../core/anim.js';

/** Seconds to walk from one tile to the next. */
export const STEP_TIME = 0.34;

// ---------------------------------------------------------------------------
// Geometry helpers (geometry is shared; materials stay per-figure so hit flashes stay local)
// ---------------------------------------------------------------------------
const GEO = new Map();
const geo = (key, make) => {
  if (!GEO.has(key)) GEO.set(key, make());
  return GEO.get(key);
};
const cyl = (rt, rb, h, seg = 6, open = false, ts = 0, tl = Math.PI * 2) =>
  geo(`c${rt},${rb},${h},${seg},${open},${ts},${tl}`, () => new CylinderGeometry(rt, rb, h, seg, 1, open, ts, tl));
const box = (w, h, d) => geo(`b${w},${h},${d}`, () => new BoxGeometry(w, h, d));
const ico = (r, d = 0) => geo(`i${r},${d}`, () => new IcosahedronGeometry(r, d));
const cone = (r, h, seg = 6) => geo(`k${r},${h},${seg}`, () => new ConeGeometry(r, h, seg));
const cap = (r, ws, hs, frac) => geo(`s${r},${ws},${hs},${frac}`, () => new SphereGeometry(r, ws, hs, 0, Math.PI * 2, 0, Math.PI * frac));
const torus = (r, t, rs = 4, ts = 10, arc = Math.PI * 2) => geo(`t${r},${t},${rs},${ts},${arc}`, () => new TorusGeometry(r, t, rs, ts, arc));

function mesh(g, m, x = 0, y = 0, z = 0) {
  const o = new Mesh(g, m);
  o.position.set(x, y, z);
  return o;
}

// ---------------------------------------------------------------------------
// Hand-held items. Each is built grip-at-origin with its long axis along +Y.
// `mode` says how the hand should orient it: 'point' (forward), 'upright' (world vertical) or 'hang'.
// ---------------------------------------------------------------------------
export function buildItem(kind, M) {
  const g = new Group();
  let mode = 'point';
  const steel = M.steel ??= metal('#8d939b');
  const dark = M.darkSteel ??= metal('#3e4248');
  const wood = M.wood ??= paint('#6b4a2e');
  const leather = M.leather ??= paint('#3a2618');
  const brass = M.brass ??= metal('#b08a46');
  switch (kind) {
    case 'sword':
    case 'shortsword':
    case 'dagger':
    case 'knife': {
      const len = { sword: 0.36, shortsword: 0.26, dagger: 0.13, knife: 0.1 }[kind];
      g.add(mesh(box(kind === 'sword' ? 0.03 : 0.024, len, 0.007), steel, 0, 0.04 + len / 2, 0));
      g.add(mesh(cone(0.015, 0.04, 4), steel, 0, 0.06 + len, 0));
      g.add(mesh(box(kind === 'knife' ? 0.03 : 0.09, 0.014, 0.02), dark, 0, 0.035, 0));
      g.add(mesh(cyl(0.01, 0.01, 0.06), leather, 0, 0, 0));
      g.add(mesh(ico(0.014), brass, 0, -0.035, 0));
      break;
    }
    case 'shield': {
      const face = mesh(cyl(0.13, 0.13, 0.018, 12), M.shieldPaint ??= paint('#6b1d1a'));
      face.rotation.x = Math.PI / 2;
      const rim = mesh(torus(0.128, 0.01, 4, 16), dark);
      const boss = mesh(cap(0.035, 8, 3, 0.5), steel, 0, 0, 0.008);
      boss.rotation.x = Math.PI / 2;
      for (let i = -1; i <= 1; i += 2) {
        const plank = mesh(box(0.004, 0.25, 0.02), M.shieldLine ??= paint('#3a120f'), i * 0.045, 0, 0.002);
        g.add(plank);
      }
      g.add(face, rim, boss);
      mode = 'shield';
      break;
    }
    case 'halberd': {
      g.add(mesh(cyl(0.009, 0.01, 1.05), wood, 0, 0.3, 0));
      const blade = mesh(box(0.08, 0.075, 0.006), steel, 0.04, 0.74, 0);
      g.add(blade, mesh(cone(0.012, 0.1, 4), steel, 0, 0.87, 0), mesh(box(0.03, 0.012, 0.006), steel, -0.025, 0.74, 0));
      mode = 'upright';
      break;
    }
    case 'staff': {
      g.add(mesh(cyl(0.011, 0.014, 1.0), wood, 0, 0.3, 0));
      g.add(mesh(ico(0.028), wood, 0, 0.8, 0));
      g.add(mesh(ico(0.018), M.staffGem ??= glow('#7fc8ff', 1.6), 0, 0.84, 0));
      mode = 'upright';
      break;
    }
    case 'mace': {
      g.add(mesh(cyl(0.01, 0.01, 0.24), wood, 0, 0.08, 0));
      g.add(mesh(ico(0.035), steel, 0, 0.22, 0));
      break;
    }
    case 'hammer': {
      g.add(mesh(cyl(0.01, 0.011, 0.24), wood, 0, 0.08, 0));
      g.add(mesh(box(0.08, 0.04, 0.04), dark, 0, 0.2, 0));
      break;
    }
    case 'club': {
      g.add(mesh(cyl(0.028, 0.012, 0.26, 6), wood, 0, 0.11, 0));
      break;
    }
    case 'crossbow': {
      g.add(mesh(box(0.024, 0.2, 0.022), wood, 0, 0.06, 0));
      const bow = mesh(torus(0.1, 0.007, 4, 8, Math.PI * 0.7), dark, 0, 0.16, 0);
      bow.rotation.z = Math.PI * 0.15;
      g.add(bow);
      break;
    }
    case 'mug': {
      g.add(mesh(cyl(0.024, 0.021, 0.055, 8), M.pewter ??= metal('#8a8478'), 0, 0.02, 0.0));
      g.add(mesh(cyl(0.022, 0.022, 0.004, 8), M.ale ??= paint('#c9a24a'), 0, 0.047, 0));
      mode = 'upright';
      break;
    }
    case 'goblet': {
      g.add(mesh(cyl(0.02, 0.008, 0.035, 8), brass, 0, 0.03, 0));
      g.add(mesh(cyl(0.004, 0.004, 0.03, 5), brass, 0, 0.0, 0));
      g.add(mesh(cyl(0.014, 0.014, 0.004, 8), brass, 0, -0.015, 0));
      mode = 'upright';
      break;
    }
    case 'lantern': {
      g.add(mesh(torus(0.014, 0.003, 3, 8, Math.PI), dark, 0, -0.01, 0));
      g.add(mesh(box(0.05, 0.008, 0.05), dark, 0, -0.03, 0));
      g.add(mesh(box(0.038, 0.05, 0.038), M.flame ??= glow('#ffb347', 2.6), 0, -0.06, 0));
      g.add(mesh(box(0.05, 0.008, 0.05), dark, 0, -0.09, 0));
      mode = 'hang';
      break;
    }
    case 'torch': {
      g.add(mesh(cyl(0.01, 0.008, 0.2), wood, 0, 0.06, 0));
      g.add(mesh(cone(0.026, 0.07, 5), M.flame ??= glow('#ffb347', 2.6), 0, 0.19, 0));
      mode = 'upright';
      break;
    }
    case 'cloth': {
      g.add(mesh(box(0.05, 0.07, 0.012), M.linen ??= paint('#d8d0c0'), 0, -0.03, 0));
      mode = 'hang';
      break;
    }
    case 'sack': {
      const s = mesh(ico(0.06), M.sack ??= paint('#3a3a36'), 0, -0.07, 0);
      s.scale.set(1, 1.2, 0.9);
      g.add(s);
      mode = 'hang';
      break;
    }
    case 'book': {
      g.add(mesh(box(0.06, 0.08, 0.018), M.book ??= paint('#5a2a2a'), 0, 0.02, 0));
      mode = 'upright';
      break;
    }
    case 'keys': {
      g.add(mesh(torus(0.018, 0.003, 3, 8), brass, 0, -0.02, 0));
      g.add(mesh(box(0.004, 0.03, 0.004), brass, 0.01, -0.045, 0));
      mode = 'hang';
      break;
    }
    case 'pipe': {
      g.add(mesh(cyl(0.004, 0.004, 0.06, 4), wood, 0, 0.02, 0));
      g.add(mesh(cyl(0.01, 0.008, 0.016, 6), wood, 0, 0.05, 0));
      break;
    }
    default:
      return null;
  }
  g.userData.mode = mode;
  return g;
}

/** Long-necked guitar, slung across the chest. */
function guitar(M) {
  const g = new Group();
  const bodyMat = M.guitarBody ??= paint('#8a4a22');
  const b1 = mesh(ico(0.075, 1), bodyMat, 0, 0, 0);
  b1.scale.set(1, 1.15, 0.35);
  const b2 = mesh(ico(0.058, 1), bodyMat, 0, 0.1, 0);
  b2.scale.set(1, 1, 0.35);
  const hole = mesh(cyl(0.02, 0.02, 0.004, 8), M.black ??= paint('#120c08'), 0, 0.05, 0.026);
  hole.rotation.x = Math.PI / 2;
  const neck = mesh(box(0.024, 0.24, 0.014), M.wood ??= paint('#6b4a2e'), 0, 0.27, 0.01);
  const head = mesh(box(0.034, 0.06, 0.016), M.black, 0, 0.42, 0.01);
  g.add(b1, b2, hole, neck, head);
  return g;
}

// ---------------------------------------------------------------------------
// Heads
// ---------------------------------------------------------------------------
function humanHead(o, M, head) {
  const skin = M.skin;
  const skull = mesh(ico(0.066, 1), skin);
  skull.scale.set(0.92, 1.1, 1);
  head.add(skull);
  const nose = mesh(cone(0.011, 0.026, 4), skin, 0, -0.008, 0.064);
  nose.rotation.x = Math.PI / 2;
  head.add(nose);
  const eyeMat = M.eye ??= paint('#120d0b', { roughness: 0.4 });
  for (const s of [-1, 1]) {
    head.add(mesh(box(0.014, 0.007, 0.004), eyeMat, s * 0.023, 0.01, 0.059));
    head.add(mesh(box(0.012, 0.024, 0.016), skin, s * 0.061, 0, 0));
  }
  const hair = M.hair;
  if (o.hairStyle !== 'bald') head.add(mesh(box(0.058, 0.007, 0.01), hair, 0, 0.026, 0.057));
  const capMesh = (scaleY = 1) => {
    const c = mesh(cap(0.071, 7, 4, 0.5), hair, 0, 0.012, -0.006);
    c.rotation.x = -0.45;
    c.scale.y = scaleY;
    return c;
  };
  switch (o.hairStyle) {
    case 'short': head.add(capMesh()); break;
    case 'slick': head.add(capMesh(0.7)); break;
    case 'long':
      head.add(capMesh(), mesh(box(0.12, 0.17, 0.05), hair, 0, -0.06, -0.045));
      for (const s of [-1, 1]) head.add(mesh(box(0.026, 0.12, 0.06), hair, s * 0.058, -0.035, -0.012));
      break;
    case 'bun': head.add(capMesh(), mesh(ico(0.032), hair, 0, 0.035, -0.068)); break;
    case 'updo': {
      const u = mesh(ico(0.048), hair, 0, 0.065, -0.02);
      u.scale.set(1, 0.8, 1);
      head.add(capMesh(), u);
      break;
    }
    case 'ponytail': {
      const p = mesh(cone(0.022, 0.13, 5), hair, 0, -0.045, -0.078);
      p.rotation.x = Math.PI - 0.35;
      head.add(capMesh(), p);
      break;
    }
    case 'balding':
      for (const s of [-1, 1]) head.add(mesh(box(0.02, 0.04, 0.07), hair, s * 0.06, 0.0, -0.02));
      break;
    default: break;
  }
  switch (o.beard) {
    case 'full': {
      const b = mesh(ico(0.05), hair, 0, -0.045, 0.028);
      b.scale.set(1.05, 0.95, 0.78);
      head.add(b);
      break;
    }
    case 'long': {
      const b = mesh(cone(0.046, 0.16, 6), hair, 0, -0.1, 0.035);
      b.rotation.x = Math.PI;
      head.add(b);
      break;
    }
    case 'moustache': head.add(mesh(box(0.042, 0.01, 0.012), hair, 0, -0.022, 0.062)); break;
    case 'stubble': {
      const b = mesh(ico(0.052), M.stubble ??= paint(o.hair, { opacity: 0.5, transparent: true }), 0, -0.035, 0.02);
      b.scale.set(1, 0.8, 0.8);
      head.add(b);
      break;
    }
    default: break;
  }
}

function jackalHead(o, M, head) {
  const fur = M.skin;
  const dark = M.furDark ??= paint(o.furDark ?? '#3a2a1c');
  const skull = mesh(ico(0.07, 1), fur);
  skull.scale.set(0.95, 1, 1.08);
  head.add(skull);
  const snout = mesh(cone(0.042, 0.13, 6), fur, 0, -0.02, 0.1);
  snout.rotation.x = Math.PI / 2;
  head.add(snout);
  head.add(mesh(ico(0.013), M.nose ??= paint('#0c0a08'), 0, -0.02, 0.165));
  head.add(mesh(box(0.04, 0.014, 0.085), dark, 0, -0.05, 0.075));
  const eyeMat = M.beastEye ??= glow('#ffb52a', 2.2);
  for (const s of [-1, 1]) {
    const ear = mesh(cone(0.026, 0.09, 4), dark, s * 0.042, 0.085, -0.01);
    ear.rotation.z = -s * 0.25;
    head.add(ear, mesh(box(0.016, 0.008, 0.006), eyeMat, s * 0.03, 0.016, 0.06));
  }
}

function snakeHead(o, M, head) {
  const skin = M.skin;
  const skull = mesh(ico(0.064, 1), skin);
  skull.scale.set(0.9, 0.95, 1.15);
  head.add(skull);
  const snout = mesh(cone(0.04, 0.06, 6), skin, 0, -0.01, 0.075);
  snout.rotation.x = Math.PI / 2;
  head.add(snout);
  const hood = mesh(ico(0.12, 1), M.scales ??= paint(o.scales ?? '#24402a'), 0, -0.035, -0.05);
  hood.scale.set(1.25, 1.15, 0.22);
  head.add(hood);
  const eyeMat = M.snakeEye ??= glow('#e8f04a', 2.4);
  for (const s of [-1, 1]) head.add(mesh(box(0.016, 0.009, 0.006), eyeMat, s * 0.026, 0.014, 0.062));
  const tongue = mesh(box(0.006, 0.002, 0.04), M.tongue ??= paint('#b0202a'), 0, -0.03, 0.115);
  head.add(tongue);
}

function addHat(o, M, head) {
  const hatMat = M.hat ??= paint(o.hatColor ?? '#2a2622');
  switch (o.hat) {
    case 'kettle': {
      const steel = M.helmSteel ??= metal('#7d838a');
      head.add(mesh(cap(0.078, 8, 4, 0.5), steel, 0, 0.012, 0), mesh(cyl(0.112, 0.112, 0.008, 10), steel, 0, 0.014, 0));
      break;
    }
    case 'wide': {
      const brim = mesh(cyl(0.125, 0.125, 0.008, 10), hatMat, 0, 0.038, 0);
      brim.rotation.x = -0.06;
      head.add(brim, mesh(cyl(0.056, 0.066, 0.075, 8), hatMat, 0, 0.076, 0));
      break;
    }
    case 'cap': {
      const c = mesh(cap(0.074, 8, 3, 0.5), hatMat, 0, 0.02, -0.004);
      c.scale.y = 0.55;
      head.add(c, mesh(box(0.08, 0.006, 0.05), hatMat, 0, 0.03, 0.07));
      break;
    }
    case 'hood': {
      const h = mesh(cap(0.09, 8, 5, 0.62), M.cloak ?? hatMat, 0, 0.004, -0.012);
      h.rotation.x = -0.32;
      const tip = mesh(cone(0.04, 0.1, 5), M.cloak ?? hatMat, 0, -0.01, -0.09);
      tip.rotation.x = -2.3;
      head.add(h, tip);
      break;
    }
    case 'circlet': {
      const c = mesh(torus(0.069, 0.005, 3, 14), M.gold ??= metal('#d4b048'), 0, 0.03, 0);
      c.rotation.x = Math.PI / 2 - 0.12;
      head.add(c);
      break;
    }
    case 'bandana': {
      const b = mesh(cap(0.073, 8, 3, 0.5), hatMat, 0, 0.012, -0.004);
      b.rotation.x = -0.25;
      b.scale.y = 0.6;
      head.add(b);
      break;
    }
    default: break;
  }
}

// ---------------------------------------------------------------------------
// Humanoid
// ---------------------------------------------------------------------------
const POSES = {
  //       right: [shoulderX, outward, elbowX]   left: same
  idle: { r: [-0.1, 0.1, -0.3], l: [-0.1, 0.1, -0.3] },
  hold: { r: [-0.3, 0.12, -1.0], l: [-0.1, 0.1, -0.3] },
  guard: { r: [-0.35, 0.14, -1.05], l: [-0.55, 0.05, -1.25] },
  both: { r: [-0.35, 0.1, -1.0], l: [-0.35, 0.1, -1.0] },
  crossed: { r: [-0.55, -0.32, -1.85], l: [-0.6, -0.3, -1.85] },
  hips: { r: [0.05, 0.55, -1.4], l: [0.05, 0.55, -1.4] },
  sing: { r: [-1.25, 0.32, -0.35], l: [-0.95, 0.42, -0.25] },
  guitar: { r: [-0.45, -0.18, -1.3], l: [-0.85, 0.3, -1.25] },
  table: { r: [-0.65, 0.05, -0.75], l: [-0.65, 0.05, -0.75] },
  cower: { r: [-1.2, -0.2, -1.9], l: [-1.2, -0.2, -1.9] },
};

/**
 * A realistically proportioned 28mm-style figure (~0.88 tall), faceted. Faces +Z.
 * Returns { figure, rig, M } — rig drives the walk cycle in createActor.
 */
export function buildHumanoid(opts = {}) {
  const o = {
    skin: '#c99a7a', hair: '#3a2a1e', hairStyle: 'short', beard: null,
    shirt: '#7a6a55', pants: '#3d3a36', boots: '#2a2018', belt: '#3a2618',
    coat: null, coatLen: 'knee', dress: null, cloak: null, apron: null,
    hat: null, hatColor: null, head: 'human', build: 1, height: 1,
    right: null, left: null, pose: null, seated: false, legs: true, chest: null,
    ...opts,
  };
  const M = {
    skin: paint(o.skin),
    hair: paint(o.hair),
    shirt: paint(o.shirt),
    pants: paint(o.pants),
    boots: paint(o.boots),
    belt: paint(o.belt),
  };
  if (o.coat) M.coat = paint(o.coat);
  if (o.dress) M.dress = paint(o.dress);
  if (o.cloak) M.cloak = paint(o.cloak, { side: DoubleSide });
  if (o.chest === 'mail') M.mail = metal('#6f747b', { roughness: 0.6 });
  if (o.chest === 'plate') M.mail = metal('#8d939b');

  const figure = new Group();
  figure.position.y = BASE_HEIGHT;
  const body = new Group();
  body.scale.set(o.build, o.height, o.build);
  figure.add(body);

  const legs = [];
  if (o.legs) {
    for (const side of [-1, 1]) {
      const hip = new Group();
      hip.position.set(side * 0.052, 0.42, 0);
      hip.add(mesh(cyl(0.043, 0.034, 0.22), M.pants, 0, -0.11, 0));
      const knee = new Group();
      knee.position.y = -0.21;
      knee.add(mesh(cyl(0.034, 0.028, 0.2), M.boots, 0, -0.1, 0));
      knee.add(mesh(box(0.05, 0.034, 0.105), M.boots, 0, -0.198, 0.022));
      hip.add(knee);
      body.add(hip);
      legs.push({ hip, knee, phase: side > 0 ? 0 : Math.PI });
    }
  }

  const torsoMat = M.dress ?? M.coat ?? M.mail ?? M.shirt;
  body.add(mesh(cyl(0.085, 0.09, 0.09, 7), M.dress ?? M.pants, 0, 0.44, 0));
  const torso = mesh(cyl(0.1, 0.083, 0.27, 7), torsoMat, 0, 0.585, 0);
  torso.scale.z = 0.64;
  body.add(torso);
  const shoulders = mesh(cap(0.1, 7, 3, 0.5), torsoMat, 0, 0.718, 0);
  shoulders.scale.set(1, 0.42, 0.64);
  body.add(shoulders);
  if (M.coat && !M.dress) body.add(mesh(box(0.045, 0.18, 0.012), M.mail ?? M.shirt, 0, 0.62, 0.058));
  if (o.chest === 'tabard' || o.tabard) {
    const tab = M.tabard = paint(o.tabard ?? '#6b1d1a');
    body.add(mesh(box(0.1, 0.36, 0.012), tab, 0, 0.52, 0.06), mesh(box(0.1, 0.36, 0.012), tab, 0, 0.52, -0.06));
  }
  const belt = mesh(cyl(0.089, 0.089, 0.024, 7), M.belt, 0, 0.47, 0);
  belt.scale.z = 0.68;
  body.add(belt);
  body.add(mesh(box(0.024, 0.02, 0.01), M.brass ??= metal('#b08a46'), 0, 0.47, 0.062));

  if (M.coat) {
    const len = { hip: 0.1, knee: 0.25, ankle: 0.4 }[o.coatLen];
    const skirt = mesh(cyl(0.09, 0.09 + len * 0.25, len, 8, true), M.coat, 0, 0.47 - len / 2, 0);
    skirt.material = M.coatSide ??= paint(o.coat, { side: DoubleSide });
    skirt.scale.z = 0.78;
    body.add(skirt);
  }
  if (M.dress) {
    const skirt = mesh(cyl(0.088, 0.16, 0.44, 9), M.dress, 0, 0.25, 0);
    skirt.scale.z = 0.85;
    body.add(skirt);
  }
  if (o.apron) {
    const ap = mesh(box(0.13, 0.3, 0.008), M.apron ??= paint(o.apron), 0, 0.37, M.dress ? 0.1 : 0.068);
    ap.rotation.x = M.dress ? -0.14 : -0.04;
    body.add(ap);
  }
  if (M.cloak) {
    const c = mesh(cyl(0.1, 0.17, 0.62, 9, true, Math.PI - 1.25, 2.5), M.cloak, 0, 0.41, -0.012);
    body.add(c);
  }

  body.add(mesh(cyl(0.029, 0.033, 0.06), M.skin, 0, 0.745, 0));

  // Arms: index 0 is the character's right (-X).
  const sleeve = M.coat ?? M.dress ?? M.mail ?? M.shirt;
  const arms = [];
  const hands = [];
  for (const side of [-1, 1]) {
    const shoulder = new Group();
    shoulder.position.set(side * 0.122, 0.705, 0);
    shoulder.add(mesh(cyl(0.03, 0.026, 0.17), sleeve, 0, -0.085, 0));
    const elbow = new Group();
    elbow.position.y = -0.17;
    elbow.add(mesh(cyl(0.026, 0.021, 0.15), sleeve, 0, -0.075, 0));
    const hand = new Group();
    hand.position.y = -0.16;
    const h = mesh(ico(0.026), M.skin);
    h.scale.set(0.8, 1.1, 0.9);
    hand.add(h);
    if (o.claws) {
      for (const dx of [-0.012, 0, 0.012]) {
        const cl = mesh(cone(0.005, 0.03, 3), M.claw ??= paint('#1a1612'), dx, -0.035, 0.008);
        cl.rotation.x = Math.PI;
        hand.add(cl);
      }
    }
    elbow.add(hand);
    shoulder.add(elbow);
    body.add(shoulder);
    arms.push({ shoulder, elbow, side, phase: side > 0 ? Math.PI : 0 });
    hands.push(hand);
  }

  // Head
  const head = new Group();
  head.position.y = 0.8;
  body.add(head);
  if (o.head === 'jackal') jackalHead(o, M, head);
  else if (o.head === 'snake') snakeHead(o, M, head);
  else humanHead(o, M, head);
  if (o.hat) addHat(o, M, head);

  if (o.tail) {
    const tail = mesh(cone(0.035, 0.24, 5), M.skin, 0, 0.36, -0.13);
    tail.rotation.x = -2.1;
    body.add(tail);
  }

  // Pose & items
  const poseName = o.pose ?? (o.right && o.left ? 'guard' : o.right ? 'hold' : 'idle');
  const pose = POSES[poseName] ?? POSES.idle;
  const rest = [pose.r, pose.l];
  arms.forEach((a, i) => {
    const [sx, out, ex] = rest[i];
    a.rest = { x: sx, z: a.side * out, e: ex };
    a.shoulder.rotation.set(sx, 0, a.side * out);
    a.elbow.rotation.x = ex;
  });
  [o.right, o.left].forEach((kind, i) => {
    if (!kind) return;
    const item = buildItem(kind, M);
    if (!item) return;
    const a = arms[i];
    const total = a.rest.x + a.rest.e;
    if (item.userData.mode === 'point') item.rotation.x = Math.PI / 2;
    else if (item.userData.mode === 'upright' || item.userData.mode === 'hang') item.rotation.x = -total;
    else if (item.userData.mode === 'shield') {
      item.rotation.set(-total, a.side * 0.5, 0);
      item.position.set(a.side * 0.03, 0, 0.03);
    }
    hands[i].add(item);
    a.item = item;
  });
  if (o.instrument === 'guitar') {
    const gtr = guitar(M);
    gtr.position.set(0.02, 0.5, 0.085);
    gtr.rotation.set(0.1, 0, 0.95);
    body.add(gtr);
  }

  const rig = { figure, body, legs, arms, head, seated: o.seated, bob: 0.012, stride: 0.55, armSwing: 0.32 };
  return { figure, rig, M };
}

// ---------------------------------------------------------------------------
// Quadrupeds (jackals, rats, horses)
// ---------------------------------------------------------------------------
export function buildQuadruped(opts = {}) {
  const o = {
    length: 0.34, height: 0.24, bodyR: 0.06, color: '#a8865a', dark: '#5a4128', belly: null,
    head: 'jackal', tail: 'brush', eyes: '#ffb52a', ...opts,
  };
  const M = { fur: paint(o.color), dark: paint(o.dark), belly: paint(o.belly ?? o.color) };
  const figure = new Group();
  figure.position.y = BASE_HEIGHT;
  const body = new Group();
  figure.add(body);
  const legLen = o.height - o.bodyR * 0.6;
  const torso = mesh(cyl(o.bodyR * 0.92, o.bodyR, o.length, 7), M.fur, 0, o.height, 0);
  torso.rotation.x = Math.PI / 2;
  body.add(torso);
  const back = mesh(box(o.bodyR * 0.9, o.bodyR * 0.25, o.length * 0.8), M.dark, 0, o.height + o.bodyR * 0.82, 0);
  body.add(back);
  const chest = mesh(ico(o.bodyR * 1.05, 0), M.fur, 0, o.height + o.bodyR * 0.1, o.length * 0.45);
  body.add(chest);

  const legs = [];
  const legR = o.bodyR * 0.3;
  [[-1, 1, 0], [1, 1, Math.PI], [-1, -1, Math.PI], [1, -1, 0]].forEach(([sx, sz, ph]) => {
    const hip = new Group();
    hip.position.set(sx * o.bodyR * 0.62, o.height, sz * o.length * 0.4);
    hip.add(mesh(cyl(legR, legR * 0.7, legLen, 5), M.fur, 0, -legLen / 2, 0));
    hip.add(mesh(box(legR * 2, legR * 1.2, legR * 2.6), M.dark, 0, -legLen, legR * 0.6));
    body.add(hip);
    legs.push({ hip, phase: ph });
  });

  const head = new Group();
  head.position.set(0, o.height + o.bodyR * 1.0, o.length * 0.55);
  body.add(head);
  const eyeMat = o.eyes ? glow(o.eyes, 1.8) : paint('#0a0807');
  if (o.head === 'horse') {
    const neck = mesh(cyl(o.bodyR * 0.45, o.bodyR * 0.7, o.bodyR * 2.6, 6), M.fur, 0, o.bodyR * 0.9, 0.02);
    neck.rotation.x = 0.6;
    const skull = mesh(box(o.bodyR * 0.8, o.bodyR * 0.85, o.bodyR * 1.9), M.fur, 0, o.bodyR * 2.0, o.bodyR * 1.3);
    skull.rotation.x = 0.55;
    const mane = mesh(box(o.bodyR * 0.25, o.bodyR * 0.5, o.bodyR * 2.4), M.dark, 0, o.bodyR * 1.3, -o.bodyR * 0.15);
    mane.rotation.x = 0.6;
    head.add(neck, skull, mane);
    for (const s of [-1, 1]) {
      head.add(mesh(cone(o.bodyR * 0.16, o.bodyR * 0.5, 4), M.fur, s * o.bodyR * 0.25, o.bodyR * 2.75, o.bodyR * 0.75));
      head.add(mesh(box(o.bodyR * 0.08, o.bodyR * 0.12, o.bodyR * 0.12), eyeMat, s * o.bodyR * 0.42, o.bodyR * 2.2, o.bodyR * 1.25));
    }
  } else {
    const r = o.bodyR;
    const skull = mesh(ico(r * 0.85, 0), M.fur, 0, 0.0, 0);
    skull.scale.set(0.9, 0.85, 1.1);
    const snout = mesh(cone(r * 0.45, r * 1.5, 5), M.fur, 0, -r * 0.12, r * 0.95);
    snout.rotation.x = Math.PI / 2;
    head.add(skull, snout, mesh(ico(r * 0.14, 0), M.dark, 0, -r * 0.12, r * 1.7));
    for (const s of [-1, 1]) {
      const ear = o.head === 'rat'
        ? mesh(cyl(r * 0.38, r * 0.38, r * 0.08, 7), M.belly, s * r * 0.45, r * 0.6, -r * 0.1)
        : mesh(cone(r * 0.32, r * 1.1, 4), M.dark, s * r * 0.42, r * 0.85, -r * 0.1);
      if (o.head === 'rat') ear.rotation.x = Math.PI / 2;
      else ear.rotation.z = -s * 0.2;
      head.add(ear, mesh(box(r * 0.2, r * 0.12, r * 0.08), eyeMat, s * r * 0.36, r * 0.18, r * 0.62));
    }
  }

  if (o.tail === 'brush') {
    const t = mesh(cone(o.bodyR * 0.45, o.length * 0.6, 5), M.dark, 0, o.height - 0.01, -o.length * 0.72);
    t.rotation.x = -2.2;
    body.add(t);
  } else if (o.tail === 'thin') {
    const t = mesh(cyl(0.004, 0.007, o.length * 1.1, 4), M.belly, 0, o.height * 0.7, -o.length * 0.95);
    t.rotation.x = -1.2;
    body.add(t);
  } else if (o.tail === 'horse') {
    const t = mesh(cone(o.bodyR * 0.3, o.length * 0.45, 5), M.dark, 0, o.height - o.bodyR * 0.5, -o.length * 0.6);
    t.rotation.x = Math.PI - 0.25;
    body.add(t);
  }

  const rig = { figure, body, legs, arms: [], head, bob: o.bodyR * 0.12, stride: 0.5, armSwing: 0 };
  return { figure, rig, M };
}

// ---------------------------------------------------------------------------
// Actor: walking, turning, attacking, getting hit, falling over.
// ---------------------------------------------------------------------------
const lerp = (a, b, t) => a + (b - a) * t;

export function createActor(root, rig, { stepTime = STEP_TIME } = {}) {
  let r = rig;
  const cell = { gx: 0, gz: 0 };
  const queue = [];
  let step = null;
  let onArrive = null;
  let targetYaw = root.rotation.y;
  let time = Math.random() * 10;
  let walk = 0;
  let phase = 0;
  let lunge = 0;
  let swing = 0;
  let shake = 0;
  let seat = r.seated ? 1 : 0;
  let seatTarget = seat;
  let defeated = false;
  let mats = materialsOf(root);

  function finishArrive() {
    const cb = onArrive;
    onArrive = null;
    cb?.();
  }

  const api = {
    object: root,
    cell,
    onStep: null,
    onLeave: null,
    get rig() { return r; },
    get isMoving() { return !!step || queue.length > 0; },
    get defeated() { return defeated; },

    setRig(next) {
      r = next;
      mats = materialsOf(root);
    },
    setSeated(v) { seatTarget = v ? 1 : 0; },
    place(c, pos) {
      queue.length = 0;
      step = null;
      onArrive = null;
      cell.gx = c.gx;
      cell.gz = c.gz;
      root.position.copy(pos);
    },
    /** steps: [{ gx, gz, pos }] excluding the current cell. Replaces any pending path. */
    moveAlong(steps, arrive) {
      queue.length = 0;
      queue.push(...steps);
      onArrive = arrive ?? null;
      if (!steps.length && !step) finishArrive();
    },
    /** Append one step to the current path (companions following the leader). */
    enqueue(s) { queue.push(s); },
    stop() { queue.length = 0; onArrive = null; },
    faceTowards(pos) {
      targetYaw = Math.atan2(pos.x - root.position.x, pos.z - root.position.z);
    },
    setYaw(y) { targetYaw = y; },
    land() {},

    async attack() {
      await tween(0.38, (t) => {
        const k = Math.sin(t * Math.PI);
        lunge = k * 0.2;
        swing = k * 1.5;
      });
      lunge = swing = 0;
    },
    async hit() {
      flash(mats);
      await tween(0.4, (t) => { shake = (1 - t) * Math.sin(t * 40) * 0.04; });
      shake = 0;
    },
    async bump(dir) {
      targetYaw = Math.atan2(dir.x, dir.z);
      await tween(0.18, (t) => { lunge = Math.sin(t * Math.PI) * 0.08; });
      lunge = 0;
    },
    async defeat() {
      defeated = true;
      await tween(0.7, (t) => {
        r.figure.rotation.x = -t * Math.PI * 0.48;
        r.figure.position.y = BASE_HEIGHT + Math.sin(t * Math.PI) * 0.05;
      }, ease.outCubic);
      await tween(0.6, (t) => { root.scale.setScalar(1 - t); });
      root.visible = false;
    },
    reset() {
      defeated = false;
      root.visible = true;
      root.scale.setScalar(1);
      r.figure.rotation.x = 0;
      r.figure.position.y = BASE_HEIGHT;
    },

    update(dt) {
      time += dt;
      if (!step && queue.length) {
        const next = queue.shift();
        const from = root.position.clone();
        targetYaw = Math.atan2(next.pos.x - from.x, next.pos.z - from.z);
        const prev = { gx: cell.gx, gz: cell.gz };
        cell.gx = next.gx;
        cell.gz = next.gz;
        step = { from, to: next.pos.clone(), t: 0 };
        api.onLeave?.(prev, cell);
      }
      if (step) {
        step.t = Math.min(1, step.t + dt / stepTime);
        root.position.lerpVectors(step.from, step.to, step.t);
        if (step.t >= 1) {
          step = null;
          api.onStep?.(cell);
          if (!queue.length) finishArrive();
        }
      }
      const moving = step || queue.length ? 1 : 0;
      walk += (moving - walk) * Math.min(1, dt * 12);
      if (walk > 0.02) phase += (dt * Math.PI) / stepTime;
      seat += (seatTarget - seat) * Math.min(1, dt * 6);

      let dy = targetYaw - root.rotation.y;
      dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      root.rotation.y += dy * Math.min(1, dt * 12);
      if (defeated) return;

      const w = walk;
      for (const L of r.legs) {
        const s = Math.sin(phase + L.phase);
        L.hip.rotation.x = lerp(0, -1.5, seat) + s * r.stride * w;
        if (L.knee) L.knee.rotation.x = lerp(0, 1.5, seat) + Math.max(0, Math.sin(phase + L.phase - 1.2)) * 0.9 * w;
      }
      r.arms.forEach((a, i) => {
        const s = Math.sin(phase + a.phase);
        const atk = i === 0 ? swing : 0;
        a.shoulder.rotation.x = a.rest.x + s * r.armSwing * w * (a.item ? 0.4 : 1) - atk + Math.sin(time * 1.7 + i) * 0.02;
        a.elbow.rotation.x = a.rest.e - (i === 0 ? swing * 0.3 : 0);
      });
      const breathe = Math.sin(time * 2.1) * 0.008;
      r.body.position.y = Math.abs(Math.sin(phase)) * r.bob * w - seat * 0.2;
      r.body.position.z = seat * 0.04;
      r.body.scale.y = (r.body.userData.sy ??= r.body.scale.y) + breathe;
      r.head.rotation.y = Math.sin(time * 0.6) * 0.18 * (1 - w);
      r.head.rotation.x = Math.sin(time * 0.9) * 0.04;
      r.figure.position.z = lunge;
      r.figure.position.x = shake;
      r.figure.rotation.z = Math.sin(time * 1.1) * 0.012 * (1 - w);
    },
  };
  return api;
}

/** Wrap a built figure in a based root group with an actor controller. */
export function makeMini(built, { seed = 7, base = 'stone', radius = 0.28, top = 1.05, name = '' } = {}) {
  const root = new Group();
  root.name = name;
  root.add(createBase({ seed, top: base, radius }));
  root.add(built.figure);
  castAll(root);
  const actor = createActor(root, built.rig);
  actor.top = top;
  actor.M = built.M;
  return actor;
}
