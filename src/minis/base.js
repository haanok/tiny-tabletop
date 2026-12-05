import { CylinderGeometry, DodecahedronGeometry, Group, Mesh } from 'three';
import { paint, seededRandom } from './materials.js';

export const BASE_HEIGHT = 0.05;

const TOPS = {
  stone: ['#5d5a55', '#77726a'],
  snow: ['#c9d2dc', '#e8eef4'],
  wood: ['#4a3322', '#5e4430'],
  dirt: ['#3a3128', '#4d4236'],
};

/**
 * Bevelled miniature base: dark rim with a textured top (scatter of pebbles).
 * Returns a group whose top surface sits at y = BASE_HEIGHT.
 */
export function createBase({ radius = 0.3, seed = 7, top = 'stone' } = {}) {
  const g = new Group();
  const rand = seededRandom(seed);
  const [baseCol, pebbleCol] = TOPS[top] ?? TOPS.stone;

  const rim = new Mesh(new CylinderGeometry(radius * 0.96, radius, BASE_HEIGHT, 24), paint('#151312', { roughness: 0.55 }));
  rim.position.y = BASE_HEIGHT / 2;
  g.add(rim);

  const face = new Mesh(new CylinderGeometry(radius * 0.93, radius * 0.93, 0.008, 24), paint(baseCol));
  face.position.y = BASE_HEIGHT + 0.001;
  g.add(face);

  const pebbleGeo = new DodecahedronGeometry(1, 0);
  const pebbleMat = paint(pebbleCol);
  for (let i = 0; i < 7; i++) {
    const a = rand() * Math.PI * 2;
    const r = radius * (0.45 + rand() * 0.42);
    const s = 0.014 + rand() * 0.016;
    const p = new Mesh(pebbleGeo, pebbleMat);
    p.scale.set(s, s * 0.6, s);
    p.position.set(Math.cos(a) * r, BASE_HEIGHT + s * 0.3, Math.sin(a) * r);
    p.rotation.set(rand() * 3, rand() * 3, 0);
    g.add(p);
  }
  return g;
}
