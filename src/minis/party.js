import { BoxGeometry, Group, Mesh, SphereGeometry } from 'three';
import { buildHumanoid, makeMini } from './figure.js';
import { paint } from './materials.js';

export const FIGHTER = {
  skin: '#d8a888', hair: '#4a3020', hairStyle: 'short', beard: 'stubble',
  chest: 'mail', tabard: '#6b1d1a', cloak: '#3a1a16', pants: '#3a3028', boots: '#241a12', belt: '#2a1a10',
  right: 'sword', left: 'shield',
};
const ROGUE = {
  skin: '#e8c0a0', hair: '#141010', hairStyle: 'ponytail', shirt: '#2e3430', coat: '#2a3028', coatLen: 'hip',
  pants: '#22241f', boots: '#161512', cloak: '#283028', hat: 'hood', right: 'dagger', left: 'dagger', pose: 'guard',
};
const CLERIC = {
  skin: '#a87454', hair: '#1a1412', hairStyle: 'short', beard: 'full', coat: '#d8ccb0', coatLen: 'ankle',
  tabard: '#2a4a7a', pants: '#3a3228', boots: '#2a2018', right: 'mace', build: 1.08,
};
const WIZARD = {
  skin: '#f0d0b8', hair: '#c8c4bc', hairStyle: 'long', beard: 'long', coat: '#2a3a6a', coatLen: 'ankle',
  pants: '#22263a', boots: '#1a1a22', cloak: '#1e2a4a', right: 'staff', height: 0.97,
};

const same = (a, b) => a && b && a.gx === b.gx && a.gz === b.gz;

/**
 * The hero (the Fighter, who you steer) plus companions who walk in single file behind.
 * setBoard(board) tells the party how to turn cells into world positions.
 */
export function createParty(scene) {
  const hero = makeMini(buildHumanoid(FIGHTER), { seed: 11, base: 'stone', name: 'hero' });
  hero.role = 'fighter';
  // Leather pauldrons, shown once the armour is bought.
  const leather = new Group();
  const leatherMat = paint('#5a3a22');
  for (const s of [-1, 1]) {
    const p = new Mesh(new SphereGeometry(0.05, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2), leatherMat);
    p.position.set(s * 0.12, 0.72, 0);
    p.rotation.z = -s * 0.5;
    leather.add(p);
  }
  const strap = new Mesh(new BoxGeometry(0.03, 0.3, 0.13), leatherMat);
  strap.position.set(0, 0.6, 0);
  strap.rotation.z = 0.6;
  leather.add(strap);
  leather.visible = false;
  hero.rig.body.add(leather);
  scene.add(hero.object);

  const followers = [
    Object.assign(makeMini(buildHumanoid(ROGUE), { seed: 12, base: 'stone' }), { role: 'rogue' }),
    Object.assign(makeMini(buildHumanoid(CLERIC), { seed: 13, base: 'stone' }), { role: 'cleric' }),
    Object.assign(makeMini(buildHumanoid(WIZARD), { seed: 14, base: 'stone' }), { role: 'wizard' }),
  ];
  for (const f of followers) scene.add(f.object);

  let board = null;
  let chain = [];
  const posOf = (c) => board.worldPos(c.gx, c.gz);

  hero.onLeave = (from) => {
    if (!board) return;
    const next = [{ ...from }, ...chain].slice(0, followers.length);
    followers.forEach((f, i) => {
      if (!same(next[i], chain[i])) f.enqueue({ gx: next[i].gx, gz: next[i].gz, pos: posOf(next[i]) });
    });
    chain = next;
  };

  /** Free cells near `cell`, nearest first (for setting the companions down after travel). */
  function freeCellsNear(cell, isFree, n) {
    const out = [];
    const seen = new Set([`${cell.gx},${cell.gz}`]);
    const queue = [cell];
    while (queue.length && out.length < n) {
      const c = queue.shift();
      for (const [dx, dz] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
        const nc = { gx: c.gx + dx, gz: c.gz + dz };
        const k = `${nc.gx},${nc.gz}`;
        if (seen.has(k) || !isFree(nc.gx, nc.gz)) continue;
        seen.add(k);
        out.push(nc);
        queue.push(nc);
        if (out.length >= n) break;
      }
    }
    while (out.length < n) out.push({ ...cell });
    return out;
  }

  return {
    hero,
    followers,
    setBoard(b) { board = b; },
    /** Put the companions on free tiles around the hero (after a board change or respawn). */
    gather(isFree) {
      const cells = freeCellsNear(hero.cell, isFree, followers.length);
      followers.forEach((f, i) => {
        f.place(cells[i], posOf(cells[i]));
        f.faceTowards(hero.object.position);
        f.object.visible = true;
      });
      chain = cells.map((c) => ({ ...c }));
    },
    setVisible(v) { for (const f of followers) f.object.visible = v; },
    addMember(actor, role) {
      actor.role = role;
      scene.add(actor.object);
      const last = chain.at(-1) ?? hero.cell;
      actor.place({ ...last }, posOf(last));
      followers.push(actor);
      chain.push({ ...last });
    },
    setGear({ leather: hasLeather }) { leather.visible = !!hasLeather; },
    update(dt) {
      hero.update(dt);
      for (const f of followers) f.update(dt);
    },
  };
}
