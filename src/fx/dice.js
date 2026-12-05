import {
  BufferGeometry,
  EdgesGeometry,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  Vector3,
} from 'three';
import { paint } from '../minis/materials.js';
import { wait } from '../core/anim.js';

/** Pentagonal trapezohedron (a d10), built as 20 triangles with outward winding. */
function d10Geometry(r) {
  const top = new Vector3(0, r, 0);
  const bot = new Vector3(0, -r, 0);
  const ring = [];
  for (let k = 0; k < 10; k++) {
    const a = (k * Math.PI * 2) / 10;
    ring.push(new Vector3(Math.cos(a) * r * 0.95, (k % 2 ? -1 : 1) * r * 0.11, Math.sin(a) * r * 0.95));
  }
  const R = (i) => ring[i % 10];
  const tris = [];
  for (let k = 0; k < 10; k += 2) {
    tris.push([top, R(k), R(k + 1)], [top, R(k + 1), R(k + 2)]);
    tris.push([bot, R(k + 1), R(k + 2)], [bot, R(k + 2), R(k + 3)]);
  }
  const pos = [];
  const n = new Vector3();
  const e1 = new Vector3();
  const e2 = new Vector3();
  for (const [a, b, c] of tris) {
    n.crossVectors(e1.subVectors(b, a), e2.subVectors(c, a));
    const centroid = new Vector3().add(a).add(b).add(c);
    const [p, q, s] = n.dot(centroid) < 0 ? [a, c, b] : [a, b, c];
    pos.push(p.x, p.y, p.z, q.x, q.y, q.z, s.x, s.y, s.z);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

function makeDie(geo, color) {
  const g = new Group();
  const body = new Mesh(geo, paint(color, { roughness: 0.3 }));
  body.castShadow = true;
  const edges = new LineSegments(new EdgesGeometry(geo, 20), new LineBasicMaterial({ color: '#f4ead8' }));
  edges.scale.setScalar(1.003);
  g.add(body, edges);
  g.visible = false;
  return g;
}

/**
 * Physical-looking dice that drop, bounce and settle, then show their number.
 * roll(at, groundY, judge?, sides = 20) resolves with the result once the number is shown.
 * askReal(sides) may resolve a number the player rolled on a real die (or null to roll here).
 */
export function createDice(scene, labels, sfx = () => {}, askReal = async () => null) {
  const R = 0.17;
  const dice = { 20: makeDie(new IcosahedronGeometry(R, 0), '#8a1a22'), 10: makeDie(d10Geometry(R * 1.05), '#1e3a5a') };
  for (const d of Object.values(dice)) scene.add(d);
  let die = dice[20];

  let sim = null;
  let tag = null;

  function update(dt) {
    if (!sim) return;
    const s = sim;
    s.vel.y -= 14 * dt;
    die.position.addScaledVector(s.vel, dt);
    die.rotation.x += s.spin.x * dt;
    die.rotation.y += s.spin.y * dt;
    die.rotation.z += s.spin.z * dt;
    const floor = s.ground + R * 0.8;
    if (die.position.y < floor) {
      die.position.y = floor;
      s.vel.y = -s.vel.y * 0.45;
      s.vel.x *= 0.6;
      s.vel.z *= 0.6;
      s.spin.multiplyScalar(0.55);
      s.bounces++;
      sfx('diceBounce', { strength: Math.min(1, Math.abs(s.vel.y) / 4) });
      if (s.bounces >= 4 || Math.abs(s.vel.y) < 0.6) {
        sim = null;
        s.done();
      }
    }
  }

  async function roll(at, ground, judge = () => '', sides = 20) {
    tag?.remove();
    for (const d of Object.values(dice)) d.visible = false;
    die = dice[sides] ?? dice[20];
    const real = await askReal(sides);
    const result = real ?? 1 + Math.floor(Math.random() * sides);
    die.visible = true;
    die.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    if (real != null) {
      // A real die was rolled: set ours down on the table to show the number.
      die.position.set(at.x, ground + R * 0.8, at.z);
      sfx('diceBounce', { strength: 0.6 });
    } else await new Promise((done) => {
      die.position.set(at.x - 0.4, ground + 1.6, at.z + 0.4);
      sim = {
        ground,
        bounces: 0,
        vel: new Vector3(1.0 + Math.random() * 0.4, 0, -0.8 - Math.random() * 0.4),
        spin: new Vector3(14 + Math.random() * 8, 10 * Math.random(), 12 + Math.random() * 8),
        done,
      };
    });
    const cls = judge(result);
    sfx(cls || 'success');
    const current = die;
    tag = labels.attach(current, { y: 0.32, className: `dice-result ${cls}`, html: `${result}` });
    await wait(0.9);
    const t = tag;
    setTimeout(() => { t.remove(); if (tag === t) current.visible = false; }, 1800);
    return result;
  }

  return { roll, update };
}
