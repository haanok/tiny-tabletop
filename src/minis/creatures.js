import {
  CatmullRomCurve3,
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshStandardMaterial,
  TubeGeometry,
  Vector3,
} from 'three';
import { BASE_HEIGHT, createBase } from './base.js';
import { paint, castAll, glow } from './materials.js';
import { buildHumanoid, buildQuadruped, createActor } from './figure.js';
import { tween } from '../core/anim.js';

/** Lower body of a serpent: a coil on the base rising into the hips. */
function serpentTail(color, belly) {
  const g = new Group();
  const pts = [];
  pts.push(new Vector3(0, 0.46, 0.0), new Vector3(0, 0.34, -0.01), new Vector3(0.03, 0.2, -0.04));
  for (let i = 0; i <= 14; i++) {
    const a = -0.6 + i * 0.75;
    const r = 0.17 - i * 0.004;
    pts.push(new Vector3(Math.cos(a) * r, 0.06 + Math.max(0, 0.08 - i * 0.012), Math.sin(a) * r));
  }
  const curve = new CatmullRomCurve3(pts);
  const mat = paint(color);
  g.add(new Mesh(new TubeGeometry(curve, 60, 0.062, 6, false), mat));
  const tip = [];
  const last = pts.at(-1);
  for (let i = 0; i < 4; i++) {
    const a = 9.9 + i * 0.5;
    tip.push(new Vector3(Math.cos(a) * (0.11 - i * 0.012), 0.04, Math.sin(a) * (0.11 - i * 0.012)));
  }
  g.add(new Mesh(new TubeGeometry(new CatmullRomCurve3([last, ...tip]), 12, 0.035, 5, false), mat));
  const bellyStrip = new Mesh(new TubeGeometry(new CatmullRomCurve3(pts.slice(0, 4)), 12, 0.05, 5, false), paint(belly));
  bellyStrip.position.z = 0.012;
  g.add(bellyStrip);
  return g;
}

/** Yuan-ti: a woman's torso, arms and serpent head on a coiled tail. */
export function buildYuanTi() {
  const built = buildHumanoid({
    legs: false, head: 'snake', skin: '#5f7d4a', scales: '#2b4a2c', dress: '#5a1020', hair: '#101010',
    hairStyle: 'bald', pose: 'sing', claws: true, hat: 'circlet',
  });
  built.figure.add(serpentTail('#3c5a32', '#a8a86a'));
  built.rig.bob = 0;
  return built;
}

/** Jackalwere in hybrid form: jackal head, fur, claws, torn clothes. */
export function buildJackalwere({ shirt = '#4a4236', pants = '#2e2a24', fur = '#9a7a52', coat = null, build = 1.05, height = 1.04, right = null } = {}) {
  return buildHumanoid({
    head: 'jackal', skin: fur, furDark: '#4a3420', shirt, pants, boots: fur, coat, coatLen: 'knee',
    claws: true, tail: true, build, height, pose: right ? 'hold' : 'guard', right,
  });
}

export function buildJackal(seed = 0) {
  const tones = ['#a8865a', '#9a7a4e', '#b39064', '#8e7048'];
  return buildQuadruped({ color: tones[seed % tones.length], dark: '#4f3a24', length: 0.32, height: 0.2, bodyR: 0.055 });
}

export function buildRat() {
  const built = buildQuadruped({
    color: '#6a625a', dark: '#4a443e', belly: '#c8a8a0', length: 0.12, height: 0.06, bodyR: 0.034,
    head: 'rat', tail: 'thin', eyes: null,
  });
  // A dapper little top hat.
  const hatMat = paint('#141210');
  const hat = new Group();
  const brim = new Mesh(new CylinderGeometry(0.032, 0.032, 0.004, 10), hatMat);
  const crown = new Mesh(new CylinderGeometry(0.019, 0.021, 0.04, 10), hatMat);
  crown.position.y = 0.022;
  const band = new Mesh(new CylinderGeometry(0.0215, 0.0215, 0.008, 10), paint('#8a1f24'));
  band.position.y = 0.007;
  hat.add(brim, crown, band);
  hat.position.set(0, 0.03, -0.004);
  hat.rotation.z = 0.25;
  built.rig.head.add(hat);
  built.rig.stride = 0.8;
  return built;
}

export function buildHorse() {
  return buildQuadruped({
    color: '#5a3a24', dark: '#1e1612', length: 0.62, height: 0.42, bodyR: 0.1, head: 'horse', tail: 'horse', eyes: null,
  });
}

/** Expanding puff of grey smoke at a local position (used for transformations). */
export function puff(parent, pos, color = '#9a9490') {
  const mat = new MeshStandardMaterial({ color, transparent: true, opacity: 0.85, roughness: 1, flatShading: true, depthWrite: false });
  const geo = new IcosahedronGeometry(0.1, 0);
  const balls = [];
  for (let i = 0; i < 9; i++) {
    const b = new Mesh(geo, mat);
    const a = (i / 9) * Math.PI * 2;
    b.userData.dir = new Vector3(Math.cos(a) * 0.4, 0.4 + Math.random() * 0.6, Math.sin(a) * 0.4);
    b.position.copy(pos);
    parent.add(b);
    balls.push(b);
  }
  return tween(0.9, (t) => {
    for (const b of balls) {
      b.position.copy(pos).addScaledVector(b.userData.dir, t * 0.7);
      b.scale.setScalar(0.6 + t * 2.2);
    }
    mat.opacity = 0.85 * (1 - t);
  }).then(() => balls.forEach((b) => parent.remove(b)));
}

/**
 * A mini with two forms (person and monster). transform() swaps to the monster form
 * in a puff of smoke; the actor controller switches rigs.
 */
export function makeShapeshifter(human, beast, { seed = 7, base = 'wood', radius = 0.28, top = 1.05, name = '' } = {}) {
  const root = new Group();
  root.name = name;
  root.add(createBase({ seed, top: base, radius }));
  root.add(human.figure, beast.figure);
  beast.figure.visible = false;
  castAll(root);
  const actor = createActor(root, human.rig);
  actor.top = top;
  actor.revealed = false;
  actor.transform = async () => {
    if (actor.revealed) return;
    actor.revealed = true;
    const p = puff(root, new Vector3(0, 0.45, 0));
    await tween(0.25, (t) => { human.figure.scale.setScalar(1 - t * 0.6); });
    human.figure.visible = false;
    beast.figure.visible = true;
    actor.setRig(beast.rig);
    await tween(0.3, (t) => { beast.figure.scale.setScalar(0.5 + t * 0.5); });
    await p;
  };
  actor.unreveal = () => {
    actor.revealed = false;
    human.figure.visible = true;
    human.figure.scale.setScalar(1);
    beast.figure.visible = false;
    actor.setRig(human.rig);
  };
  return actor;
}

export { BASE_HEIGHT, glow };
