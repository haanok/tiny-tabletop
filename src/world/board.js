import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DodecahedronGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
  Shape,
  ShapeGeometry,
  Vector3,
} from 'three';
import { paint, metal, glow, castAll, hash } from '../minis/materials.js';
import { BOARDS, SIDE_DIR } from './boards.js';
import { PROP_BUILDERS } from './props.js';
import { WALL_HIGH, WALL_MID, WALL_LOW } from './dims.js';

export const key = (gx, gz) => `${gx},${gz}`;

const CHARS = {
  '.': { type: 'snow' },
  ',': { type: 'slush' },
  '#': { type: 'cobble' },
  f: { type: 'flag' },
  w: { type: 'plank' },
  r: { type: 'rug' },
  k: { type: 'ktile' },
  d: { type: 'dirt' },
  '~': { type: 'water' },
  S: { type: 'flag', wall: 'stone' },
  P: { type: 'plank', wall: 'plaster' },
  H: { type: 'cobble', wall: 'building' },
  B: { type: 'flag', wall: 'bars' },
  C: { type: 'plank', wall: 'counter' },
};

/** Height of the walkable surface per floor type. */
const FLOOR_H = { snow: 0.03, slush: 0.025, cobble: 0.04, flag: 0.045, plank: 0.04, rug: 0.05, ktile: 0.035, dirt: 0.02, water: -0.06 };

// ---------------------------------------------------------------------------
// Shared geometry
// ---------------------------------------------------------------------------
function bumpyTile(seed, amp) {
  const g = new PlaneGeometry(1, 1, 4, 4);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    const edge = Math.abs(x) > 0.49 || Math.abs(z) > 0.49;
    p.setY(i, edge ? amp * 0.4 : amp * (0.3 + hash(Math.round(x * 8), Math.round(z * 8), seed) * 0.9));
  }
  g.computeVertexNormals();
  return g;
}

/** Triangular roof prism, ridge along X, 1 tall, eaves at z = ±0.53. */
function roofGeometry() {
  const A = [-0.5, 0, -0.53], B = [0.5, 0, -0.53], C = [0.5, 1, 0], D = [-0.5, 1, 0], E = [-0.5, 0, 0.53], F = [0.5, 0, 0.53];
  const tris = [A, C, B, A, D, C, E, F, C, E, C, D, A, E, D, B, C, F];
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(tris.flat(), 3));
  g.computeVertexNormals();
  return g;
}

const GEO = {
  snow: [bumpyTile(1, 0.04), bumpyTile(2, 0.04)],
  dirt: bumpyTile(3, 0.025),
  flat: new BoxGeometry(1, 1, 1),
  cobble: new DodecahedronGeometry(1, 0),
  rod: new CylinderGeometry(0.012, 0.012, 1, 5),
  roof: roofGeometry(),
  water: new PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
};

const MAT = {
  base: paint('#ffffff'),
  snow: paint('#ffffff', { roughness: 0.95 }),
  water: paint('#1a2a3a', { roughness: 0.15, metalness: 0.2, flatShading: false }),
  iron: metal('#2e3034', { roughness: 0.55 }),
  windowLit: glow('#ffbf6a', 1.7),
  windowDark: paint('#1c222c', { roughness: 0.3 }),
  coin: metal('#e8c25a', { roughness: 0.3, emissive: '#6a4a00', emissiveIntensity: 0.3 }),
};

const BUILDING_WALLS = ['#bdb2a0', '#a8a090', '#8e8a84', '#b9a58a', '#9aa0a6', '#c2b49a', '#7e7468'];

const dummy = new Object3D();
const color = new Color();

function instanced(geo, mat, items, write, { cast = true, receive = true } = {}) {
  if (!items.length) return null;
  const mesh = new InstancedMesh(geo, mat, items.length);
  items.forEach((it, i) => {
    dummy.position.set(0, 0, 0);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    color.set('#ffffff');
    write(it, dummy, color, i);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    mesh.setColorAt(i, color);
  });
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
}

const arrowShape = new Shape();
arrowShape.moveTo(0, 0.26);
arrowShape.lineTo(0.2, 0.02);
arrowShape.lineTo(0.08, 0.02);
arrowShape.lineTo(0.08, -0.22);
arrowShape.lineTo(-0.08, -0.22);
arrowShape.lineTo(-0.08, 0.02);
arrowShape.lineTo(-0.2, 0.02);
arrowShape.closePath();
const arrowGeo = new ShapeGeometry(arrowShape);
const coinGeo = new CylinderGeometry(0.07, 0.07, 0.018, 10);

/**
 * Build a board from its definition.
 * makeNpc(id) → controller with .object; collected: Set of `${boardId}:${x},${y}` coin keys taken.
 */
export function buildBoard(id, makeNpc, collected) {
  const def = BOARDS[id];
  const H = def.rows.length;
  const W = def.rows[0].length;
  const exterior = def.env === 'snow';
  const group = new Group();
  group.name = `board:${id}`;

  // ---- Cells ----
  const cells = [];
  for (let gz = 0; gz < H; gz++) {
    if (def.rows[gz].length !== W) throw new Error(`Board ${id}: row ${gz} is ${def.rows[gz].length} wide, expected ${W}`);
    for (let gx = 0; gx < W; gx++) {
      const ch = def.rows[gz][gx];
      const c = CHARS[ch];
      if (!c) throw new Error(`Board ${id}: unknown tile '${ch}' at ${gx},${gz}`);
      cells.push({ gx, gz, ...c, h: c.wall ? 0.04 : FLOOR_H[c.type] });
    }
  }
  const cellAt = (gx, gz) => (gx < 0 || gz < 0 || gx >= W || gz >= H ? null : cells[gz * W + gx]);
  const wallAt = (gx, gz) => cellAt(gx, gz)?.wall;
  const floors = cells.filter((c) => !c.wall || c.wall === 'bars' || c.wall === 'counter');
  const ofType = (t) => cells.filter((c) => c.type === t && c.wall !== 'building');

  // ---- Board slab ----
  const slab = new Mesh(new BoxGeometry(W + 0.4, 0.34, H + 0.4), paint(def.edge));
  slab.position.set((W - 1) / 2, -0.17, (H - 1) / 2);
  slab.receiveShadow = true;
  slab.castShadow = true;
  group.add(slab);
  const add = (m) => m && group.add(m);

  // ---- Floors ----
  // Snow & slush: bumpy faceted tiles in two variants, turned in 90° steps.
  for (const v of [0, 1]) {
    add(instanced(GEO.snow[v], MAT.snow, [...ofType('snow'), ...ofType('slush')].filter((c) => hash(c.gx, c.gz, 3) < 0.5 === (v === 0)), ({ gx, gz, type }, d, col) => {
      d.position.set(gx, 0, gz);
      d.rotation.y = Math.floor(hash(gx, gz, 4) * 4) * (Math.PI / 2);
      const l = (type === 'slush' ? 0.62 : 0.86) + (hash(gx, gz, 5) - 0.5) * 0.06;
      col.setHSL(type === 'slush' ? 0.08 : 0.6, type === 'slush' ? 0.08 : 0.12, l);
    }, { cast: false }));
  }
  add(instanced(GEO.dirt, MAT.base, ofType('dirt'), ({ gx, gz }, d, col) => {
    d.position.set(gx, 0, gz);
    d.rotation.y = Math.floor(hash(gx, gz, 4) * 4) * (Math.PI / 2);
    col.setHSL(0.08, 0.18, 0.16 + hash(gx, gz, 6) * 0.04);
  }, { cast: false }));

  // Mortar beds under stone floors and boards under plank floors.
  const bedCells = cells.filter((c) => ['cobble', 'flag', 'plank', 'rug', 'ktile'].includes(c.type) && c.wall !== 'building');
  add(instanced(GEO.flat, MAT.base, bedCells, ({ gx, gz, type }, d, col) => {
    d.position.set(gx, 0.01, gz);
    d.scale.set(1, 0.02, 1);
    col.set(type === 'cobble' || type === 'flag' ? '#232120' : type === 'ktile' ? '#3a3632' : '#1c1410');
  }, { cast: false }));

  // Cobblestones: a 3×3 cluster of rounded stones per tile, dusted with snow outdoors.
  const stones = [];
  for (const c of ofType('cobble')) {
    for (let i = 0; i < 9; i++) stones.push({ ...c, i });
  }
  add(instanced(GEO.cobble, MAT.base, stones, ({ gx, gz, i }, d, col) => {
    const ox = (i % 3) - 1;
    const oz = Math.floor(i / 3) - 1;
    const jx = (hash(gx, gz, 10 + i) - 0.5) * 0.06;
    const jz = (hash(gx, gz, 30 + i) - 0.5) * 0.06;
    d.position.set(gx + ox * 0.32 + jx, 0.024, gz + oz * 0.32 + jz + (ox % 2 ? 0.05 : 0));
    d.rotation.set(0, hash(gx, gz, 50 + i) * 3, 0);
    const s = 0.14 + hash(gx, gz, 70 + i) * 0.03;
    d.scale.set(s, 0.04, s * (0.9 + hash(gx, gz, 90 + i) * 0.2));
    const snowy = exterior && hash(gx, gz, 110 + i) < 0.35;
    if (snowy) col.setHSL(0.6, 0.1, 0.78 + hash(gx, gz, 130 + i) * 0.08);
    else col.setHSL(0.07 + hash(gx, gz, 150 + i) * 0.04, 0.06, 0.26 + hash(gx, gz, 170 + i) * 0.12);
  }));

  // Flagstones: 2×2 slabs per tile.
  const slabs = [];
  for (const c of ofType('flag')) if (!c.wall || c.wall === 'bars') for (let i = 0; i < 4; i++) slabs.push({ ...c, i });
  add(instanced(GEO.flat, MAT.base, slabs, ({ gx, gz, i }, d, col) => {
    const ox = (i % 2) - 0.5;
    const oz = Math.floor(i / 2) - 0.5;
    d.position.set(gx + ox * 0.49, 0.025 + hash(gx, gz, 20 + i) * 0.01, gz + oz * 0.49);
    d.rotation.set((hash(gx, gz, 40 + i) - 0.5) * 0.04, 0, (hash(gx, gz, 60 + i) - 0.5) * 0.04);
    d.scale.set(0.46, 0.04, 0.46);
    col.setHSL(0.08, 0.04, 0.27 + hash(gx, gz, 80 + i) * 0.1);
  }, { cast: false }));

  // Planks: four boards per tile, staggered seams.
  const planks = [];
  for (const c of [...ofType('plank'), ...ofType('rug')]) if (!c.wall || c.wall === 'counter') for (let i = 0; i < 4; i++) planks.push({ ...c, i });
  add(instanced(GEO.flat, MAT.base, planks, ({ gx, gz, i }, d, col) => {
    const off = ((gz * 4 + i) % 3) * 0.33 - 0.33;
    d.position.set(gx + off * 0.0, 0.03, gz - 0.375 + i * 0.25);
    d.scale.set(0.995, 0.03, 0.235);
    col.setHSL(0.07 + hash(gx, gz, 20 + i) * 0.02, 0.38, 0.17 + hash(gx * 3 + i, gz, 21) * 0.07);
  }, { cast: false }));

  // Rugs: deep red with a darker border wherever the rug ends.
  const rugCells = ofType('rug');
  add(instanced(GEO.flat, MAT.base, rugCells, ({ gx, gz }, d, col) => {
    d.position.set(gx, 0.048, gz);
    d.scale.set(1, 0.01, 1);
    const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => cellAt(gx + dx, gz + dz)?.type !== 'rug');
    col.set(edge ? '#4a1416' : (gx + gz) % 2 ? '#6e1d20' : '#64191c');
  }, { cast: false }));

  // Kitchen tiles: cream & terracotta checks.
  const kt = [];
  for (const c of ofType('ktile')) for (let i = 0; i < 4; i++) kt.push({ ...c, i });
  add(instanced(GEO.flat, MAT.base, kt, ({ gx, gz, i }, d, col) => {
    const ox = (i % 2) - 0.5;
    const oz = Math.floor(i / 2) - 0.5;
    d.position.set(gx + ox * 0.5, 0.02, gz + oz * 0.5);
    d.scale.set(0.48, 0.03, 0.48);
    col.set((i + (i > 1 ? 1 : 0)) % 2 ? '#8a4a32' : '#c8b8a0').offsetHSL(0, 0, (hash(gx, gz, i) - 0.5) * 0.05);
  }, { cast: false }));

  add(instanced(GEO.water, MAT.water, ofType('water'), ({ gx, gz }, d) => d.position.set(gx, -0.06, gz), { cast: false }));

  // ---- Walls ----
  const wallH = (c) => {
    if (c.wall === 'bars') return 0.9;
    if (c.wall === 'counter') return 0.52;
    if (c.gz === 0 || c.gx === 0) return WALL_HIGH;
    if (c.gz === H - 1 || c.gx === W - 1) return WALL_LOW;
    return WALL_MID;
  };

  // Stone walls: a mortar core with staggered blocks on it.
  const stoneCells = cells.filter((c) => c.wall === 'stone');
  add(instanced(GEO.flat, MAT.base, stoneCells, (c, d, col) => {
    const h = wallH(c);
    d.position.set(c.gx, h / 2, c.gz);
    d.scale.set(0.97, h, 0.97);
    col.set('#242220');
  }));
  const blocks = [];
  for (const c of stoneCells) {
    const h = wallH(c);
    const rows = Math.max(1, Math.round(h / 0.19));
    const rh = h / rows;
    for (let r = 0; r < rows; r++) {
      const off = (r + c.gx + c.gz) % 2 ? 0.25 : 0;
      for (let i = -1; i <= 1; i++) {
        const x = i * 0.5 + off;
        if (Math.abs(x) > 0.5) continue;
        const w = Math.min(0.48, 0.5 - Math.abs(x) + 0.24);
        blocks.push({ c, x, y: r * rh + rh / 2, w, rh, r, i });
      }
    }
  }
  add(instanced(GEO.flat, MAT.base, blocks, ({ c, x, y, w, rh, r, i }, d, col) => {
    // Alternate the block axis per cell so joints show on both faces.
    const alongX = (c.gx + c.gz) % 2 === 0;
    d.position.set(c.gx + (alongX ? x : 0), y, c.gz + (alongX ? 0 : x));
    d.scale.set(alongX ? w : 1.0, rh - 0.025, alongX ? 1.0 : w);
    const t = hash(c.gx * 7 + r, c.gz * 5 + i, 3);
    col.setHSL(0.08 + t * 0.03, 0.05 + t * 0.03, 0.3 + hash(c.gx + i, c.gz + r, 4) * 0.12);
  }));
  add(instanced(GEO.flat, MAT.base, stoneCells, (c, d, col) => {
    const h = wallH(c);
    d.position.set(c.gx, h + 0.015, c.gz);
    d.scale.set(1.0, 0.03, 1.0);
    col.set('#3a3734');
  }));

  // Plaster & timber walls (the inn).
  const plaster = cells.filter((c) => c.wall === 'plaster');
  add(instanced(GEO.flat, MAT.base, plaster, (c, d, col) => {
    const h = wallH(c);
    d.position.set(c.gx, h / 2, c.gz);
    d.scale.set(1, h, 1);
    col.setHSL(0.1, 0.25, 0.68 + hash(c.gx, c.gz, 2) * 0.05);
  }));
  const timbers = [];
  for (const c of plaster) {
    timbers.push({ c, k: 'top' }, { c, k: 'skirt' });
    if ((c.gx + c.gz) % 2 === 0) timbers.push({ c, k: 'post' });
  }
  add(instanced(GEO.flat, MAT.base, timbers, ({ c, k }, d, col) => {
    const h = wallH(c);
    col.set('#3a2616');
    if (k === 'top') { d.position.set(c.gx, h, c.gz); d.scale.set(1.04, 0.06, 1.04); }
    else if (k === 'skirt') { d.position.set(c.gx, 0.05, c.gz); d.scale.set(1.02, 0.1, 1.02); }
    else { d.position.set(c.gx, h / 2, c.gz); d.scale.set(0.08, h, 1.03); }
  }));

  // Iron bars: rods running along the line of the bars.
  const rods = [];
  for (const c of cells.filter((cc) => cc.wall === 'bars')) {
    const horiz = !!wallAt(c.gx - 1, c.gz) || !!wallAt(c.gx + 1, c.gz);
    for (let i = 0; i < 5; i++) rods.push({ c, horiz, o: -0.4 + i * 0.2, k: 'rod' });
    rods.push({ c, horiz, k: 'top' }, { c, horiz, k: 'bottom' });
  }
  add(instanced(GEO.rod, MAT.iron, rods.filter((r) => r.k === 'rod'), ({ c, horiz, o }, d) => {
    d.position.set(c.gx + (horiz ? o : 0), 0.45, c.gz + (horiz ? 0 : o));
    d.scale.set(1, 0.9, 1);
  }));
  add(instanced(GEO.flat, MAT.iron, rods.filter((r) => r.k !== 'rod'), ({ c, horiz, k }, d) => {
    d.position.set(c.gx, k === 'top' ? 0.88 : 0.06, c.gz);
    d.scale.set(horiz ? 1 : 0.05, 0.04, horiz ? 0.05 : 1);
  }));

  // Bar counter.
  const counters = cells.filter((c) => c.wall === 'counter');
  const counterItems = counters.flatMap((c) => [{ c, k: 'body' }, { c, k: 'top' }]);
  add(instanced(GEO.flat, MAT.base, counterItems, ({ c, k }, d, col) => {
    const hz = wallAt(c.gx - 1, c.gz) === 'counter' || wallAt(c.gx + 1, c.gz) === 'counter';
    const vt = wallAt(c.gx, c.gz - 1) === 'counter' || wallAt(c.gx, c.gz + 1) === 'counter';
    const sx = hz ? 1 : 0.62;
    const sz = vt ? 1 : 0.62;
    if (k === 'body') { d.position.set(c.gx, 0.26, c.gz); d.scale.set(sx, 0.52, sz); col.set('#3a2414'); }
    else { d.position.set(c.gx, 0.54, c.gz); d.scale.set(sx + 0.06, 0.04, sz + 0.06); col.set('#5e3a20'); }
  }));

  // ---- Townhouses (exterior 'H' tiles) ----
  const buildings = cells.filter((c) => c.wall === 'building');
  const walkable = (gx, gz) => { const c = cellAt(gx, gz); return !!c && !c.wall; };
  const zone = (c) => (c.gz <= Math.floor(H * 0.25) ? 'tall' : c.gx <= 1 && c.gz < H - 2 ? 'mid' : 'low');
  const bInfo = buildings.map((c) => {
    const z = zone(c);
    const chunk = [Math.floor((c.gx + (c.gz % 2)) / 2), Math.floor(c.gz / 3)];
    const base = { tall: 1.45, mid: 1.0, low: 0.42 }[z];
    const h = base + (z === 'low' ? 0 : hash(chunk[0], chunk[1], 7) * 0.55);
    const ridgeX = walkable(c.gx, c.gz + 1) || walkable(c.gx, c.gz - 1) || !(walkable(c.gx + 1, c.gz) || walkable(c.gx - 1, c.gz));
    const wallCol = BUILDING_WALLS[Math.floor(hash(chunk[0], chunk[1], 8) * BUILDING_WALLS.length)];
    return { c, z, h, ridgeX, wallCol, chunk };
  });
  add(instanced(GEO.flat, MAT.base, bInfo, ({ c, h, wallCol }, d, col) => {
    d.position.set(c.gx, h / 2, c.gz);
    d.scale.set(1, h, 1);
    col.set(wallCol);
  }));
  // Timber bands and a stone plinth on each street-facing side.
  const facades = [];
  for (const b of bInfo) {
    for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      if (!walkable(b.c.gx + dx, b.c.gz + dz)) continue;
      facades.push({ b, dx, dz });
    }
  }
  add(instanced(GEO.flat, MAT.base, facades.flatMap((f) => [{ ...f, k: 'plinth' }, ...(f.b.h > 0.8 ? [{ ...f, k: 'band', y: 0.62 }] : []), ...(f.b.h > 1.4 ? [{ ...f, k: 'band', y: 1.18 }] : [])]),
    ({ b, dx, dz, k, y }, d, col) => {
      const x = b.c.gx + dx * 0.5;
      const z = b.c.gz + dz * 0.5;
      if (k === 'plinth') { d.position.set(x, 0.09, z); d.scale.set(dx ? 0.06 : 1.0, 0.18, dz ? 0.06 : 1.0); col.set('#4a4642'); }
      else { d.position.set(x, y, z); d.scale.set(dx ? 0.04 : 1.0, 0.05, dz ? 0.04 : 1.0); col.set('#3a2616'); }
    }));
  // Windows: lit or dark, one or two floors; occasional doors at street level.
  const windows = [];
  const doors = [];
  for (const f of facades) {
    const { b, dx, dz } = f;
    if (b.h < 0.8) continue;
    const floorsY = [0.38, 0.9, 1.42].filter((y) => y + 0.2 < b.h);
    floorsY.forEach((y, fi) => {
      const k = hash(b.c.gx * 3 + dx, b.c.gz * 3 + dz, 20 + fi);
      if (fi === 0 && k < 0.22) doors.push({ ...f });
      else if (k < 0.85) windows.push({ ...f, y, lit: hash(b.c.gx, b.c.gz + fi, 31 + dx) < 0.55 });
    });
  }
  const placeOnFace = ({ b, dx, dz }, y, d, w, h) => {
    d.position.set(b.c.gx + dx * 0.505, y, b.c.gz + dz * 0.505);
    d.scale.set(dx ? 0.03 : w, h, dz ? 0.03 : w);
  };
  add(instanced(GEO.flat, MAT.windowLit, windows.filter((w) => w.lit), (w, d) => placeOnFace(w, w.y, d, 0.2, 0.24), { cast: false }));
  add(instanced(GEO.flat, MAT.windowDark, windows.filter((w) => !w.lit), (w, d) => placeOnFace(w, w.y, d, 0.2, 0.24), { cast: false }));
  add(instanced(GEO.flat, MAT.base, windows.flatMap((w) => [{ ...w, k: 'sill' }, { ...w, k: 'lintel' }]), (w, d, col) => {
    placeOnFace(w, w.y + (w.k === 'sill' ? -0.14 : 0.14), d, 0.28, 0.035);
    if (w.dx) d.scale.x = 0.06; else d.scale.z = 0.06;
    col.set('#2e2016');
  }));
  add(instanced(GEO.flat, MAT.base, doors, (f, d, col) => {
    placeOnFace(f, 0.2, d, 0.26, 0.4);
    col.set(['#3a2414', '#2a3a2a', '#4a1e18'][Math.floor(hash(f.b.c.gx, f.b.c.gz, 40) * 3)]);
  }));
  // Roofs: gabled slate with snow on the ridge; low cut-away buildings get a snowy cap instead.
  const roofed = bInfo.filter((b) => b.z !== 'low');
  add(instanced(GEO.roof, MAT.base, roofed, ({ c, h, ridgeX, chunk }, d, col) => {
    d.position.set(c.gx, h, c.gz);
    d.rotation.y = ridgeX ? 0 : Math.PI / 2;
    d.scale.set(1.0, 0.42 + hash(chunk[0], chunk[1], 9) * 0.12, 1.0);
    col.setHSL(0.6, 0.08, 0.2 + hash(chunk[0], chunk[1], 10) * 0.06);
  }));
  add(instanced(GEO.roof, MAT.snow, roofed, ({ c, h, ridgeX, chunk }, d, col) => {
    const rh = 0.42 + hash(chunk[0], chunk[1], 9) * 0.12;
    d.position.set(c.gx, h + rh * 0.45 + 0.012, c.gz);
    d.rotation.y = ridgeX ? 0 : Math.PI / 2;
    d.scale.set(1.01, rh * 0.55, 0.55);
    col.setHSL(0.6, 0.15, 0.88);
  }, { cast: false }));
  add(instanced(GEO.flat, MAT.snow, bInfo.filter((b) => b.z === 'low'), ({ c, h }, d, col) => {
    d.position.set(c.gx, h + 0.025, c.gz);
    d.scale.set(1.02, 0.05, 1.02);
    col.setHSL(0.6, 0.12, 0.86);
  }, { cast: false }));
  // Chimneys on some tall roofs.
  add(instanced(GEO.flat, MAT.base, roofed.filter((b) => hash(b.c.gx, b.c.gz, 50) < 0.2), ({ c, h }, d, col) => {
    d.position.set(c.gx + 0.2, h + 0.35, c.gz);
    d.scale.set(0.16, 0.5, 0.16);
    col.set('#4a3a32');
  }));

  // ---- Props ----
  const props = {};
  const propOcc = new Map();
  const animated = [];
  for (const p of def.props) {
    const [w, d] = p.size ?? [1, 1];
    const obj = PROP_BUILDERS[p.type](p);
    const cx = p.at[0] + (w - 1) / 2;
    const cz = p.at[1] + (d - 1) / 2;
    const base = cellAt(p.at[0], p.at[1]);
    obj.position.set(cx, base.wall ? 0 : base.h, cz);
    obj.userData.baseY = obj.position.y;
    obj.rotation.y = p.yaw ?? 0;
    group.add(obj);
    if (obj.userData.animate) animated.push(obj);
    props[p.type] ??= obj;
    if (p.block !== false) {
      for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) propOcc.set(key(p.at[0] + i, p.at[1] + j), { kind: 'prop' });
    }
  }

  // ---- Characters & objects ----
  const npcs = new Map();
  for (const n of def.npcs) {
    const npc = makeNpc(n.id);
    npc.id = n.id;
    npc.cell = { gx: n.at[0], gz: n.at[1] };
    npc.home = { ...npc.cell };
    const c = cellAt(n.at[0], n.at[1]);
    npc.object.position.set(n.at[0], (c.wall ? 0 : c.h) + (n.y ?? 0), n.at[1]);
    npc.object.rotation.y = n.yaw ?? 0;
    npc.homeYaw = n.yaw ?? 0;
    npc.setYaw?.(npc.homeYaw);
    group.add(npc.object);
    npcs.set(n.id, npc);
  }
  let occupied = new Map(propOcc);

  // ---- Exits ----
  const exits = def.exits.map((ex) => {
    const [dx, dz] = SIDE_DIR[ex.side];
    const anchor = new Object3D();
    const mid = ex.cells.reduce((a, [x, z]) => [a[0] + x / ex.cells.length, a[1] + z / ex.cells.length], [0, 0]);
    anchor.position.set(mid[0] + dx * 0.3, 0.95, mid[1] + dz * 0.3);
    group.add(anchor);
    const mat = new MeshBasicMaterial({ color: '#ffe6b0', transparent: true, opacity: 0.6, depthWrite: false, side: DoubleSide });
    const arrows = ex.cells.map(([x, z]) => {
      const a = new Mesh(arrowGeo, mat);
      a.rotation.x = -Math.PI / 2;
      a.rotation.z = Math.atan2(-dx, -dz);
      a.position.set(x, (cellAt(x, z)?.h ?? 0) + 0.012, z);
      group.add(a);
      return a;
    });
    return { ...ex, dir: new Vector3(dx, 0, dz), anchor, mat, arrows, open: !ex.lock };
  });
  const exitAt = (gx, gz) => exits.find((e) => e.cells.some(([x, z]) => x === gx && z === gz)) ?? null;

  // ---- Coins ----
  const coins = new Map();
  for (const [x, z] of def.coins) {
    if (collected.has(`${id}:${x},${z}`)) continue;
    const pile = new Group();
    for (let i = 0; i < 3; i++) {
      const coin = new Mesh(coinGeo, MAT.coin);
      coin.position.set((i - 1) * 0.06, 0.012 + (i === 1 ? 0.018 : 0), (i % 2) * 0.05);
      coin.rotation.set((i - 1) * 0.2, 0, i * 0.3);
      pile.add(coin);
    }
    pile.position.set(x, (cellAt(x, z)?.h ?? 0), z);
    pile.userData.phase = hash(x, z, 9) * 6;
    group.add(pile);
    coins.set(key(x, z), pile);
  }

  castAll(slab);
  group.traverse((o) => {
    if (o.isMesh && o.material?.transparent && o.material.depthWrite === false) o.castShadow = false;
  });

  let time = 0;

  const api = {
    id,
    def,
    W,
    H,
    group,
    npcs,
    exits,
    props,
    get occupied() { return occupied; },
    exitAt,
    cellAt,
    occupantAt: (gx, gz) => occupied.get(key(gx, gz)),
    isFloor(gx, gz) {
      const c = cellAt(gx, gz);
      return !!c && !c.wall && c.type !== 'water';
    },
    isBlocked(gx, gz) {
      const c = cellAt(gx, gz);
      if (!c || c.wall || c.type === 'water' || occupied.has(key(gx, gz))) return true;
      const ex = exitAt(gx, gz);
      return !!ex && !ex.open;
    },
    localPos: (gx, gz, out = new Vector3()) => out.set(gx, cellAt(gx, gz)?.h ?? 0, gz),
    worldPos(gx, gz, out = new Vector3()) {
      return out.set(gx, cellAt(gx, gz)?.h ?? 0, gz).add(group.position);
    },
    cellFromWorld(p) {
      return { gx: Math.round(p.x - group.position.x), gz: Math.round(p.z - group.position.z) };
    },
    /**
     * Re-evaluate who is on the board and which exits are open.
     * present(id) → bool; exitOpen(exit) → bool.
     */
    refresh(present, exitOpen) {
      occupied = new Map(propOcc);
      for (const [nid, npc] of npcs) {
        const here = present(nid);
        if (!here) {
          if (!npc.defeated) npc.object.visible = false;
          continue;
        }
        if (!npc.defeated) npc.object.visible = true;
        occupied.set(key(npc.cell.gx, npc.cell.gz), { kind: 'npc', id: nid, npc });
      }
      for (const ex of exits) {
        ex.open = !ex.lock || exitOpen(ex);
        for (const a of ex.arrows) a.visible = ex.open;
      }
    },
    /** Move a character to another cell (keeps occupancy right). */
    relocate(npc, cell) {
      occupied.delete(key(npc.cell.gx, npc.cell.gz));
      npc.cell = { ...cell };
      occupied.set(key(cell.gx, cell.gz), { kind: 'npc', id: npc.id, npc });
    },
    /** Returns coin value (and removes the pile) or 0. */
    collectCoin(gx, gz) {
      const k = key(gx, gz);
      const pile = coins.get(k);
      if (!pile) return 0;
      group.remove(pile);
      coins.delete(k);
      collected.add(`${id}:${k}`);
      return 2 + Math.floor(hash(gx, gz, 8) * 3);
    },
    animate(dt) {
      time += dt;
      for (const pile of coins.values()) {
        pile.rotation.y = Math.sin(time * 0.8 + pile.userData.phase) * 0.3;
      }
      for (const obj of animated) obj.userData.animate(time, dt);
      for (const ex of exits) ex.mat.opacity = 0.35 + Math.sin(time * 3) * 0.2;
    },
  };
  return api;
}
