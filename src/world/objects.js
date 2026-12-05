import { BoxGeometry, ConeGeometry, CylinderGeometry, DodecahedronGeometry, Group, Mesh, PointLight, TorusGeometry } from 'three';
import { paint, metal, glow, castAll, seededRandom } from '../minis/materials.js';
import { WALL_HIGH } from './dims.js';

// Things you can click that aren't people: windows, notes, chests, doors, the well.
// Each returns an npc-like controller (object/update/faceTowards) with static: true.

const M = {
  stone: paint('#6e6a64'),
  stoneDark: paint('#4e4b47'),
  mortar: paint('#2e2c2a'),
  iron: metal('#3a3c40', { roughness: 0.6 }),
  wood: paint('#6b4a2e'),
  darkWood: paint('#3e2a1a'),
  paper: paint('#e0d6bc'),
  silver: metal('#d8dce4', { roughness: 0.25, emissive: '#30343a', emissiveIntensity: 0.4 }),
  gold: metal('#d4b048', { roughness: 0.3 }),
  snow: paint('#e4ecf4'),
  rust: paint('#7a3a1a'),
  flame: glow('#ffa040', 3),
  ember: glow('#ff5a1a', 2),
  rope: paint('#8a6a3a'),
};

function box(w, h, d, mat, x = 0, y = 0, z = 0) {
  const m = new Mesh(new BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  return m;
}

/** A chunk of wall built from staggered stone blocks, filling one tile. */
export function stoneChunk(h = WALL_HIGH, seed = 1) {
  const g = new Group();
  const rand = seededRandom(seed);
  g.add(box(0.98, h, 0.98, M.mortar, 0, h / 2, 0));
  const rows = Math.max(1, Math.round(h / 0.19));
  const rh = h / rows;
  for (let r = 0; r < rows; r++) {
    const off = r % 2 ? 0.25 : 0;
    for (let i = -1; i <= 1; i++) {
      const x = i * 0.5 + off;
      if (Math.abs(x) > 0.5) continue;
      const w = Math.min(0.48, 0.98 / 2 - Math.abs(x) + 0.24);
      const b = box(w, rh - 0.02, 1.0, rand() < 0.5 ? M.stone : M.stoneDark, x, r * rh + rh / 2, 0);
      b.scale.z = 0.99 + rand() * 0.02;
      g.add(b);
    }
  }
  return g;
}

function obj(group, { top = 0.8, animate } = {}) {
  castAll(group);
  let time = 0;
  return {
    object: group,
    static: true,
    top,
    faceTowards() {},
    update(dt) {
      time += dt;
      animate?.(time, dt);
    },
  };
}

function flicker(light, base, t, seed = 0) {
  light.intensity = base * (0.85 + Math.sin(t * 13 + seed) * 0.06 + Math.sin(t * 7.3 + seed * 2) * 0.09);
}

export const OBJECTS = {
  /** Barred window in the cell's north wall; one screw is loose. */
  window() {
    const g = stoneChunk(WALL_HIGH, 3);
    g.add(box(0.5, 0.36, 1.02, paint('#0c0f16'), 0, 0.6, 0));
    for (let i = -2; i <= 2; i++) g.add(box(0.022, 0.38, 0.022, M.iron, i * 0.1, 0.6, 0.5));
    g.add(box(0.52, 0.03, 0.03, M.iron, 0, 0.79, 0.5), box(0.52, 0.03, 0.03, M.iron, 0, 0.41, 0.5));
    const screw = box(0.026, 0.026, 0.02, M.silver, 0.2, 0.41, 0.52);
    g.add(screw);
    const moon = new PointLight('#8aa8ff', 0.6, 3, 1.5);
    moon.position.set(0, 0.6, 0.8);
    g.add(moon);
    return obj(g, { top: 1.1 });
  },

  /** Scratched writing on the west wall. */
  writing() {
    const g = stoneChunk(WALL_HIGH, 5);
    const rand = seededRandom(9);
    const ink = paint('#1a1816');
    for (let r = 0; r < 4; r++) {
      for (let i = 0; i < 5; i++) {
        const s = box(0.004, 0.05, 0.03 + rand() * 0.05, ink, 0.495, 0.38 + r * 0.09, -0.25 + i * 0.12);
        s.rotation.x = (rand() - 0.5) * 0.8;
        g.add(s);
      }
    }
    // A crude tally and a circle with a teardrop: the mark of Bhaal.
    const ring = new Mesh(new TorusGeometry(0.06, 0.006, 3, 12), ink);
    ring.position.set(0.497, 0.78, 0.15);
    ring.rotation.y = Math.PI / 2;
    g.add(ring);
    return obj(g, { top: 1.1 });
  },

  /** The local paper on a little side table. */
  paper() {
    const g = new Group();
    g.add(box(0.42, 0.04, 0.42, M.wood, 0, 0.32, 0));
    for (const [x, z] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) g.add(box(0.03, 0.3, 0.03, M.darkWood, x, 0.15, z));
    const p = box(0.22, 0.008, 0.16, M.paper, 0.02, 0.345, 0);
    p.rotation.y = 0.3;
    g.add(p);
    return obj(g, { top: 0.7 });
  },

  /** Writing desk with a silver letter opener. */
  opener() {
    const g = new Group();
    g.add(box(0.6, 0.04, 0.36, M.wood, 0, 0.38, 0));
    g.add(box(0.04, 0.36, 0.32, M.darkWood, -0.27, 0.18, 0), box(0.04, 0.36, 0.32, M.darkWood, 0.27, 0.18, 0));
    const blade = box(0.012, 0.006, 0.16, M.silver, 0.08, 0.405, 0.02);
    blade.rotation.y = 0.5;
    g.add(blade, box(0.12, 0.005, 0.16, M.paper, -0.12, 0.403, 0));
    const ink = new Mesh(new CylinderGeometry(0.02, 0.022, 0.04, 6), paint('#141418'));
    ink.position.set(-0.2, 0.42, -0.1);
    g.add(ink);
    return obj(g, { top: 0.75 });
  },

  /** Small iron-bound chest with a coin purse. */
  purse() {
    const g = new Group();
    g.add(box(0.4, 0.22, 0.28, M.wood, 0, 0.11, 0));
    const lid = box(0.42, 0.06, 0.3, M.darkWood, 0, 0.25, 0);
    g.add(lid);
    for (const x of [-0.14, 0.14]) g.add(box(0.03, 0.29, 0.3, M.iron, x, 0.145, 0));
    g.add(box(0.05, 0.05, 0.02, M.gold, 0, 0.18, 0.15));
    return obj(g, { top: 0.6 });
  },

  /** Nightstand with a folded note and a stub of candle. */
  note() {
    const g = new Group();
    g.add(box(0.34, 0.36, 0.3, M.wood, 0, 0.18, 0));
    g.add(box(0.36, 0.03, 0.32, M.darkWood, 0, 0.375, 0));
    const n = box(0.12, 0.006, 0.09, M.paper, 0.04, 0.395, 0.02);
    n.rotation.y = -0.4;
    g.add(n);
    const candle = new Mesh(new CylinderGeometry(0.018, 0.02, 0.07, 6), paint('#e8dcc0'));
    candle.position.set(-0.1, 0.425, -0.06);
    const fl = new Mesh(new ConeGeometry(0.012, 0.035, 5), M.flame);
    fl.position.set(-0.1, 0.48, -0.06);
    g.add(candle, fl);
    return obj(g, { top: 0.75, animate: (t) => { fl.scale.y = 1 + Math.sin(t * 17) * 0.15; } });
  },

  /** Dray stop: signpost with a timetable and a hanging lamp. */
  drayStop() {
    const g = new Group();
    g.add(box(0.06, 1.0, 0.06, M.darkWood, 0, 0.5, 0));
    g.add(box(0.36, 0.22, 0.03, M.wood, 0, 0.82, 0.04));
    g.add(box(0.28, 0.14, 0.005, M.paper, 0, 0.82, 0.058));
    g.add(box(0.3, 0.03, 0.03, M.iron, 0.12, 1.0, 0));
    const lamp = box(0.06, 0.08, 0.06, M.flame, 0.24, 0.93, 0);
    g.add(lamp, box(0.24, 0.03, 0.24, M.snow, 0, 1.02, 0));
    const bench = new Group();
    bench.add(box(0.5, 0.04, 0.16, M.wood, 0, 0.2, 0));
    bench.add(box(0.04, 0.2, 0.14, M.darkWood, -0.2, 0.1, 0), box(0.04, 0.2, 0.14, M.darkWood, 0.2, 0.1, 0));
    bench.add(box(0.5, 0.02, 0.16, M.snow, 0, 0.23, 0));
    bench.position.set(-0.2, 0, -0.26);
    g.add(bench);
    return obj(g, { top: 1.3 });
  },

  /** A drift of snow, perfect for snowballs. */
  drift() {
    const g = new Group();
    const rand = seededRandom(17);
    const geo = new DodecahedronGeometry(1, 1);
    for (let i = 0; i < 5; i++) {
      const m = new Mesh(geo, M.snow);
      const s = 0.14 + rand() * 0.12;
      m.scale.set(s * 1.3, s * 0.7, s);
      m.position.set((rand() - 0.5) * 0.45, s * 0.3, (rand() - 0.5) * 0.45);
      g.add(m);
    }
    const shovel = box(0.02, 0.5, 0.02, M.wood, 0.18, 0.28, 0.1);
    shovel.rotation.z = 0.4;
    g.add(shovel);
    return obj(g, { top: 0.6 });
  },

  /** The kitchen fireplace, built into the north wall. */
  fireplace() {
    const g = stoneChunk(WALL_HIGH, 7);
    g.add(box(0.9, 0.08, 0.3, M.stoneDark, 0, 0.55, 0.58));
    g.add(box(0.12, 0.55, 0.26, M.stone, -0.36, 0.275, 0.58), box(0.12, 0.55, 0.26, M.stone, 0.36, 0.275, 0.58));
    g.add(box(0.6, 0.48, 0.05, paint('#0e0a08'), 0, 0.24, 0.47));
    const logs = new Group();
    for (let i = 0; i < 3; i++) {
      const l = new Mesh(new CylinderGeometry(0.03, 0.03, 0.4, 6), M.darkWood);
      l.rotation.z = Math.PI / 2;
      l.rotation.y = (i - 1) * 0.4;
      l.position.set(0, 0.05 + (i === 2 ? 0.05 : 0), 0.58);
      logs.add(l);
    }
    g.add(logs);
    const flames = [];
    for (let i = 0; i < 4; i++) {
      const f = new Mesh(new ConeGeometry(0.06, 0.22, 5), i % 2 ? M.flame : M.ember);
      f.position.set(-0.15 + i * 0.1, 0.16, 0.58);
      g.add(f);
      flames.push(f);
    }
    const light = new PointLight('#ff8a3a', 2.2, 5, 1.6);
    light.position.set(0, 0.35, 0.85);
    g.add(light);
    return obj(g, {
      top: 1.15,
      animate: (t) => {
        flames.forEach((f, i) => { f.scale.y = 0.8 + Math.sin(t * 9 + i * 2) * 0.25; });
        flicker(light, 2.2, t);
      },
    });
  },

  /** The stretch of wall beside the fireplace that hides the basement stair. */
  secretDoor() {
    const g = stoneChunk(WALL_HIGH, 8);
    const seam = paint('#141210');
    g.add(box(0.012, 0.7, 0.012, seam, -0.3, 0.35, 0.495), box(0.012, 0.7, 0.012, seam, 0.3, 0.35, 0.495));
    return obj(g, { top: 1.1 });
  },

  /** Knife rack on the wall: one rusty knife has scored the wood under it. */
  knives() {
    const g = stoneChunk(WALL_HIGH, 9);
    g.add(box(0.6, 0.08, 0.04, M.wood, 0, 0.6, 0.52));
    for (let i = 0; i < 6; i++) {
      const rusty = i === 3;
      const k = box(0.025, 0.16, 0.006, rusty ? M.rust : M.silver, -0.25 + i * 0.1, 0.5, 0.55);
      g.add(k, box(0.018, 0.06, 0.012, M.darkWood, -0.25 + i * 0.1, 0.64, 0.55));
    }
    g.add(box(0.004, 0.06, 0.004, paint('#d8c8a0'), 0.05, 0.56, 0.542));
    // Shelf of pots below
    g.add(box(0.8, 0.03, 0.2, M.wood, 0, 0.3, 0.6));
    for (let i = 0; i < 3; i++) {
      const pot = new Mesh(new CylinderGeometry(0.06, 0.05, 0.08, 7), metal('#5a4a3a'));
      pot.position.set(-0.25 + i * 0.25, 0.36, 0.6);
      g.add(pot);
    }
    return obj(g, { top: 1.1 });
  },

  /** The cellar door at the top of the basement stair. */
  cellarDoor() {
    const g = stoneChunk(WALL_HIGH, 10);
    g.add(box(0.62, 0.78, 0.06, M.darkWood, 0, 0.39, 0.5));
    for (const y of [0.15, 0.62]) g.add(box(0.64, 0.04, 0.02, M.iron, 0, y, 0.54));
    g.add(box(0.06, 0.04, 0.04, M.iron, 0.22, 0.4, 0.55));
    // The empty square where the lever should be.
    g.add(box(0.06, 0.1, 0.01, paint('#0a0808'), -0.38, 0.45, 0.5));
    return obj(g, { top: 1.1 });
  },

  /** A stretch of basement wall: a cold draught whistles through a crack. */
  crackWall() {
    const g = stoneChunk(WALL_HIGH, 11);
    const dark = paint('#050404');
    for (let i = 0; i < 5; i++) {
      const c = box(0.012, 0.12, 0.012, dark, 0.495, 0.25 + i * 0.1, -0.1 + Math.sin(i * 2) * 0.06);
      c.rotation.x = Math.sin(i * 3) * 0.6;
      g.add(c);
    }
    return obj(g, { top: 1.1 });
  },

  /** Rope tied off at the lip of the well, trailing down into the dark. */
  well() {
    const g = new Group();
    const ring = new Mesh(new TorusGeometry(0.06, 0.015, 4, 10), M.iron);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 0.06, 0.15);
    const stake = box(0.04, 0.12, 0.04, M.iron, 0, 0.06, 0.15);
    const coil = new Mesh(new TorusGeometry(0.1, 0.02, 4, 12), M.rope);
    coil.rotation.x = Math.PI / 2;
    coil.position.set(0.15, 0.03, 0.2);
    const drop = box(0.025, 0.02, 0.6, M.rope, 0, 0.04, -0.18);
    drop.rotation.x = 0.4;
    g.add(ring, stake, coil, drop);
    return obj(g, { top: 0.7 });
  },

  /** A wedge and a coat rack by the front door. */
  doorstop() {
    const g = new Group();
    g.add(box(0.04, 0.9, 0.04, M.darkWood, 0, 0.45, 0));
    for (let i = 0; i < 4; i++) {
      const peg = box(0.14, 0.02, 0.02, M.darkWood, 0, 0.82, 0);
      peg.rotation.y = (i * Math.PI) / 4;
      g.add(peg);
    }
    const coat = box(0.14, 0.36, 0.08, paint('#4a3a2a'), 0.06, 0.62, 0);
    const wedge = new Mesh(new ConeGeometry(0.06, 0.14, 3), M.wood);
    wedge.rotation.z = Math.PI / 2;
    wedge.position.set(-0.2, 0.03, 0.15);
    g.add(coat, wedge);
    return obj(g, { top: 1.1 });
  },
};
