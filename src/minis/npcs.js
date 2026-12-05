import { buildHumanoid, makeMini } from './figure.js';
import { buildJackal, buildJackalwere, buildRat, buildYuanTi, makeShapeshifter } from './creatures.js';
import { seededRandom } from './materials.js';

// Every character on every board. `color` tints the name chip in dialogue.
// Names live in i18n under npc.<id>.

const human = (o, mini = {}) => () => makeMini(buildHumanoid(o), mini);

const WATCH = { shirt: '#3e4a3a', coat: '#2f4a3a', coatLen: 'knee', pants: '#2c2a26', boots: '#1d1915', hat: 'kettle', right: 'halberd', belt: '#1e1a14' };
const BANDIT = { shirt: '#3a3632', pants: '#26231f', boots: '#1a1714', cloak: '#2a2622', hat: 'hood', hatColor: '#2a2622', belt: '#2a1a10' };

function patron(seed) {
  const r = seededRandom(seed);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const female = r() < 0.5;
  const o = {
    skin: pick(['#e0b294', '#c99a7a', '#a87454', '#7a4e32', '#f0c8a8']),
    hair: pick(['#2a1e16', '#5a3a22', '#8a6a3a', '#1a1412', '#7a7068', '#a0522d']),
    hairStyle: female ? pick(['long', 'bun', 'ponytail', 'updo']) : pick(['short', 'short', 'balding', 'slick']),
    beard: female ? null : pick([null, 'full', 'moustache', 'stubble']),
    shirt: pick(['#6a5a48', '#5a6a72', '#7a4a3a', '#4a5a3a', '#8a7a5a']),
    pants: pick(['#3a342c', '#2c2a28', '#4a3a2a']),
    boots: '#221a14',
    pose: pick(['idle', 'idle', 'hold']),
  };
  if (female) o.dress = pick(['#6a2a3a', '#2a4a5a', '#5a4a2a', '#4a2a5a', '#3a5a4a']);
  else if (r() < 0.6) o.coat = pick(['#4a3a2a', '#2a3440', '#5a2a22', '#3a3a30']);
  if (o.pose === 'hold') o.right = pick(['mug', 'mug', 'goblet']);
  return () => makeMini(buildHumanoid(o), { seed, base: 'wood' });
}

export const CAST = {
  // ---- The party ----
  fighter: { color: '#8a2a22' },
  rogue: { color: '#3a4a3a' },
  cleric: { color: '#b8a060' },
  wizard: { color: '#3a4a8a' },

  // ---- Waterdeep jail ----
  kesk: { color: '#6a5a3a', make: human({ skin: '#d8a888', hair: '#141010', hairStyle: 'short', beard: 'stubble', shirt: '#6a5a44', pants: '#3a3228', boots: '#2a2018', pose: 'crossed', build: 0.92 }, { base: 'stone', seed: 3 }) },
  hobb: { color: '#7a6a5a', make: human({ skin: '#e0b8a0', hair: '#9a948c', hairStyle: 'balding', beard: 'full', shirt: '#5a4a3a', coat: '#4a3e32', coatLen: 'knee', pants: '#3a3228', right: 'mug', build: 1.1 }, { base: 'stone', seed: 4 }) },
  dunmore: { color: '#2f4a3a', make: human({ ...WATCH, skin: '#d8a888', hair: '#4a3020', beard: 'moustache' }, { base: 'stone', seed: 5 }) },
  rell: { color: '#2f4a3a', make: human({ ...WATCH, skin: '#a87454', hair: '#1a1412', hairStyle: 'ponytail' }, { base: 'stone', seed: 6 }) },

  // ---- The Splintered Stair ----
  ilsa: { color: '#7a2a2a', make: human({ skin: '#e8c0a0', hair: '#6a5a50', hairStyle: 'bun', dress: '#6a2a2a', apron: '#d8d0c0', right: 'keys', pose: 'hold' }, { base: 'wood', seed: 8 }) },
  rat: { color: '#6a625a', make: () => makeMini(buildRat(), { base: 'wood', radius: 0.14, top: 0.35, seed: 9 }) },

  // ---- Docks Ward streets ----
  grocer: { color: '#5a7a3a', make: human({ skin: '#f0c8a8', hair: '#8a5a2a', hairStyle: 'bun', dress: '#4a5a3a', apron: '#c8c0a8', cloak: '#5a3a2a', right: 'cloth', pose: 'hold' }, { base: 'snow', seed: 10 }) },
  armorer: { color: '#6a4a2a', make: human({ skin: '#c99a7a', hair: '#2a1e16', hairStyle: 'balding', beard: 'full', shirt: '#5a4a3a', apron: '#3a2618', pants: '#2c2a26', right: 'hammer', build: 1.2, height: 1.04 }, { base: 'snow', seed: 11 }) },
  jackal1: { color: '#8a6a3a', make: () => makeMini(buildJackal(0), { base: 'snow', radius: 0.22, top: 0.55, seed: 12 }) },
  jackal2: { color: '#8a6a3a', make: () => makeMini(buildJackal(1), { base: 'snow', radius: 0.22, top: 0.55, seed: 13 }) },
  jackal3: { color: '#8a6a3a', make: () => makeMini(buildJackal(2), { base: 'snow', radius: 0.22, top: 0.55, seed: 14 }) },
  jackal4: { color: '#8a6a3a', make: () => makeMini(buildJackal(3), { base: 'snow', radius: 0.22, top: 0.55, seed: 15 }) },

  // ---- The dray road ----
  tam: { color: '#5a4a3a', make: human({ skin: '#d8a888', hair: '#7a7068', hairStyle: 'short', beard: 'full', shirt: '#4a3e32', coat: '#3a3020', coatLen: 'knee', hat: 'wide', hatColor: '#2a2018', right: 'lantern', pose: 'hold' }, { base: 'snow', seed: 16 }) },
  bandit: { color: '#4a3a3a', make: human({ ...BANDIT, skin: '#c99a7a', hair: '#2a1e16', right: 'dagger', left: 'dagger', pose: 'guard' }, { base: 'snow', seed: 17 }) },
  banditBoss: { color: '#5a2a2a', make: human({ ...BANDIT, skin: '#e0b294', hair: '#5a3a22', beard: 'full', coat: '#3a2a22', cloak: '#4a2a24', hatColor: '#4a2a24', right: 'shortsword', build: 1.12 }, { base: 'snow', seed: 18 }) },

  // ---- The Yawning Portal ----
  lillian: {
    color: '#8a1f3a',
    make: () => makeShapeshifter(
      buildHumanoid({ skin: '#f0d0b8', hair: '#120c0a', hairStyle: 'long', dress: '#7a0f24', hat: 'circlet', pose: 'sing' }),
      buildYuanTi(),
      { base: 'wood', seed: 19, top: 1.1 },
    ),
  },
  guitarist: {
    color: '#5a3a6a',
    make: () => makeShapeshifter(
      buildHumanoid({ skin: '#e0b294', hair: '#3a2a1a', hairStyle: 'long', beard: 'stubble', shirt: '#2a2a3a', coat: '#4a2a5a', coatLen: 'hip', pants: '#1e1c1a', instrument: 'guitar', pose: 'guitar' }),
      buildJackalwere({ shirt: '#2a2a3a', coat: '#4a2a5a', fur: '#8a6a44' }),
      { base: 'wood', seed: 20 },
    ),
  },
  bartender: {
    color: '#6a4a2a',
    make: () => makeShapeshifter(
      buildHumanoid({ skin: '#d8a888', hair: '#5a3a22', hairStyle: 'short', beard: 'moustache', shirt: '#c8c0a8', apron: '#4a3a2a', pants: '#2c2a26', right: 'cloth', left: 'mug', pose: 'both' }),
      buildJackalwere({ shirt: '#c8c0a8', fur: '#a08058' }),
      { base: 'wood', seed: 21 },
    ),
  },
  bouncer: {
    color: '#3a3a3a',
    make: () => makeShapeshifter(
      buildHumanoid({ skin: '#8a5a3a', hair: '#141010', hairStyle: 'bald', beard: 'full', shirt: '#2a2622', coat: '#1e1c1a', coatLen: 'hip', pants: '#1e1c1a', pose: 'crossed', build: 1.28, height: 1.06 }),
      buildJackalwere({ shirt: '#2a2622', fur: '#6a5438', build: 1.3, height: 1.1 }),
      { base: 'wood', seed: 22, top: 1.15 },
    ),
  },
  bigman: { color: '#4a4a4a', make: human({ skin: '#c99a7a', hair: '#3a3028', hairStyle: 'short', beard: 'full', shirt: '#3a3632', coat: '#5a5a58', coatLen: 'ankle', pants: '#2a2826', hat: 'wide', hatColor: '#3a3a38', build: 1.3, height: 1.08 }, { base: 'wood', seed: 23, top: 1.15 }) },
  eleana: { color: '#5a2a6a', make: human({ skin: '#f0d0b8', hair: '#c8a060', hairStyle: 'updo', dress: '#4a2060', hat: 'circlet', right: 'goblet' }, { base: 'wood', seed: 24 }) },
  gustavo: { color: '#2a2a2a', make: human({ skin: '#d8a888', hair: '#0e0c0a', hairStyle: 'slick', beard: 'stubble', shirt: '#e8e0d0', coat: '#1a1a1e', coatLen: 'knee', pants: '#1a1a1e', boots: '#0e0c0a', right: 'goblet', build: 1.18 }, { base: 'wood', seed: 25 }) },
  date: { color: '#8a2a3a', make: human({ skin: '#e8c0a0', hair: '#7a1a1a', hairStyle: 'long', dress: '#a01a2a', right: 'goblet' }, { base: 'wood', seed: 26 }) },
  patron1: { color: '#5a4a3a', make: patron(31) },
  patron2: { color: '#5a4a3a', make: patron(32) },
  patron3: { color: '#5a4a3a', make: patron(33) },
  patron4: { color: '#5a4a3a', make: patron(34) },
  patron5: { color: '#5a4a3a', make: patron(35) },
  patron6: { color: '#5a4a3a', make: patron(36) },
  aeh2: { color: '#8a3a2a', make: human({ skin: '#e0b294', hair: '#a0522d', hairStyle: 'short', shirt: '#4a3a2a', coat: '#5a3a22', coatLen: 'ankle', pants: '#2c2a26', hat: 'wide', hatColor: '#3a2a1a', cloak: '#8a2a1a', right: 'crossbow' }, { base: 'wood', seed: 27 }) },
  oz2: { color: '#4a4a3a', make: human({ skin: '#a87454', hair: '#3a3a3a', hairStyle: 'short', beard: 'full', shirt: '#3a3a30', coat: '#2a2a22', coatLen: 'ankle', pants: '#1e1c1a', hat: 'wide', hatColor: '#1e1c1a', right: 'sword', build: 1.1 }, { base: 'wood', seed: 28 }) },
  wj1: { color: '#7a5a3a', make: () => makeMini(buildJackalwere({ fur: '#9a7a52' }), { base: 'wood', seed: 40 }) },
  wj2: { color: '#7a5a3a', make: () => makeMini(buildJackalwere({ fur: '#8a6a44', shirt: '#3a3a30' }), { base: 'wood', seed: 41 }) },
  wj3: { color: '#7a5a3a', make: () => makeMini(buildJackalwere({ fur: '#a8865a', shirt: '#4a3a3a' }), { base: 'wood', seed: 42 }) },

  // ---- The basement ----
  aeh: { color: '#8a3a2a', make: human({ skin: '#e0b294', hair: '#a0522d', hairStyle: 'short', shirt: '#4a3a2a', coat: '#5a3a22', coatLen: 'ankle', pants: '#2c2a26', cloak: '#8a2a1a', pose: 'table', seated: true }, { base: 'stone', seed: 27 }) },
  oz: { color: '#4a4a3a', make: human({ skin: '#a87454', hair: '#3a3a3a', hairStyle: 'short', beard: 'full', shirt: '#3a3a30', coat: '#2a2a22', coatLen: 'ankle', pants: '#1e1c1a', pose: 'table', seated: true, build: 1.1 }, { base: 'stone', seed: 28 }) },

  // ---- The back alley ----
  greycoat: { color: '#4a4a4a', make: () => makeMini(buildJackalwere({ coat: '#5a5a58', fur: '#7a6448', build: 1.3, height: 1.1 }), { base: 'snow', seed: 43, top: 1.15 }) },
  jw4: { color: '#7a5a3a', make: () => makeMini(buildJackalwere({ fur: '#9a7a52' }), { base: 'snow', seed: 44 }) },
  jw5: { color: '#7a5a3a', make: () => makeMini(buildJackalwere({ fur: '#a08058', shirt: '#3a3632' }), { base: 'snow', seed: 45 }) },
  barjack: { color: '#6a4a2a', make: () => makeMini(buildJackalwere({ shirt: '#c8c0a8', fur: '#a08058', right: 'sack' }), { base: 'snow', seed: 21 }) },
};

/** Characters that are just part of the crowd: clicking them gives a flavour line. */
export const DECOR = new Set(['patron1', 'patron2', 'patron3', 'patron4', 'patron5', 'patron6', 'date']);
