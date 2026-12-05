import { MeshStandardMaterial } from 'three';

/**
 * Matte painted surface. Flat shading by default: every facet catches the light on its own,
 * which gives the faceted "low-poly but grounded" look.
 */
export function paint(color, opts = {}) {
  return new MeshStandardMaterial({ color, roughness: 0.86, metalness: 0, flatShading: true, ...opts });
}

/** Smooth-shaded variant for the few things that should not look faceted (water, glass). */
export function smooth(color, opts = {}) {
  return new MeshStandardMaterial({ color, roughness: 0.6, metalness: 0, ...opts });
}

const metals = [];
let metalEnv = null;

/** Worn metal. Picks up the shared reflection map once one is set. */
export function metal(color, opts = {}) {
  const m = new MeshStandardMaterial({
    color, roughness: 0.42, metalness: 0.75, flatShading: true, envMap: metalEnv, envMapIntensity: 0.6, ...opts,
  });
  metals.push(m);
  return m;
}

/** Self-lit material for flames, embers, lit windows and glowing eyes. */
export function glow(color, intensity = 2, opts = {}) {
  return new MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, roughness: 1, flatShading: true, ...opts });
}

/** Give every metal material (existing and future) a reflection map. */
export function setMetalEnv(tex) {
  metalEnv = tex;
  for (const m of metals) { m.envMap = tex; m.needsUpdate = true; }
}

/** Deterministic RNG so scenery is the same every load. */
export function seededRandom(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer hash → [0, 1). */
export function hash(x, z, s = 0) {
  let h = Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(s + 71, 982451653);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** Enable shadows on every mesh in a group. */
export function castAll(obj) {
  obj.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return obj;
}
