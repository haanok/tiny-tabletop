/**
 * Hand-authored boards. Each row is one line of tiles, north at the top.
 *
 * Floors                      Walls (blocked)
 *   .  snow                     S  stone wall
 *   ,  trodden snow / slush     P  plaster & timber wall
 *   #  cobblestones (snowy)     H  townhouse (exterior boards)
 *   f  flagstones               B  iron bars
 *   w  wooden planks            C  bar counter
 *   r  rug on planks            ~  water
 *   k  kitchen tiles
 *   d  packed dirt
 *
 * Cells are [x, y] = [column, row]. Props with size [w, d] occupy that footprint.
 * npcs are characters and clickable objects (see minis/npcs.js and world/objects.js);
 * `y` lifts something onto a platform (the stage).
 * Exits sit on the board edge; `lock` names a rule in game/story.js that must pass.
 * `env` picks lighting, fog and snowfall (scene/lighting.js).
 */
export const BOARDS = {
  prison: {
    env: 'dungeon',
    edge: '#2a2826',
    rows: [
      'SSfSSSSSSSSSSS',
      'SfffBffffBfffS',
      'SfffBffffBfffS',
      'SfffBffffBfffS',
      'SBBBSBBBBSBBBS',
      'SffffffffffffS',
      'SffffffffffffS',
      'SffffffffffffS',
      'SSSSSSSSSSSSSS',
    ],
    start: [2, 2],
    npcs: [
      { id: 'window', at: [2, 0] },
      { id: 'writing', at: [0, 2] },
      { id: 'kesk', at: [5, 2], yaw: -Math.PI / 2 },
      { id: 'hobb', at: [11, 2], yaw: -Math.PI / 2 },
      { id: 'dunmore', at: [2, 5], yaw: Math.PI },
      { id: 'rell', at: [9, 7], yaw: -Math.PI / 2 },
    ],
    props: [
      { type: 'cot', at: [1, 3] },
      { type: 'bucket', at: [3, 3] },
      { type: 'cot', at: [8, 1] },
      { type: 'cot', at: [12, 1] },
      { type: 'candleTable', at: [8, 7], seed: 4 },
      { type: 'stool', at: [6, 6] },
      { type: 'sconce', at: [0, 6], yaw: Math.PI / 2, block: false },
      { type: 'sconce', at: [7, 0], block: false, intensity: 1.2 },
      { type: 'barrel', at: [12, 7] },
    ],
    coins: [],
    exits: [{ to: 'streets', side: 'north', cells: [[2, 0]], lock: 'bars' }],
  },

  stair: {
    env: 'inn',
    edge: '#3a2a1e',
    rows: [
      'PPPPPPPPPPPPPPPP',
      'PwwwPwwwPwwwPwwP',
      'PwwwPwwwPwwwPwwP',
      'PwwwPwwwPwwwPwwP',
      'PPwPPPwPPPwPPwPP',
      'PwwwwwwwwwwwwwwP',
      'PrrrrwwwwwwwwwwP',
      'PrrrrwwwwwwwwwwP',
      'PrrrrwwwwwwwwwwP',
      'PPPPPPPwwPPPPPPP',
    ],
    start: [8, 7],
    npcs: [
      { id: 'ilsa', at: [12, 6], yaw: -Math.PI / 2 },
      { id: 'paper', at: [3, 7] },
      { id: 'opener', at: [1, 1] },
      { id: 'purse', at: [5, 1] },
      { id: 'note', at: [9, 1] },
      { id: 'rat', at: [14, 2], yaw: -2.4 },
    ],
    props: [
      { type: 'desk', at: [11, 6], size: [1, 2] },
      { type: 'hearth', at: [0, 7], block: false },
      { type: 'armchair', at: [2, 6], yaw: -Math.PI / 2 },
      { type: 'armchair', at: [2, 8], yaw: -Math.PI / 2, color: '#2a3a4a' },
      { type: 'bed', at: [3, 1] },
      { type: 'wardrobe', at: [1, 3], yaw: Math.PI / 2 },
      { type: 'bed', at: [7, 1], blanket: 1 },
      { type: 'bed', at: [11, 1] },
      { type: 'bed', at: [13, 1], blanket: 1 },
      { type: 'candleTable', at: [14, 8], seed: 2 },
      { type: 'sconce', at: [6, 0], block: false, intensity: 1.0 },
      { type: 'shelf', at: [14, 5], yaw: -Math.PI / 2 },
      { type: 'barrel', at: [9, 8] },
    ],
    coins: [],
    exits: [{ to: 'streets', side: 'south', cells: [[7, 9], [8, 9]] }],
  },

  streets: {
    env: 'snow',
    edge: '#2a2e36',
    rows: [
      'HHHHHHHHH##HHHHHHHHH',
      'HHHHHHHHH##HHHHHHHHH',
      'HH.,,,,,,##,,,,,,.HH',
      'H..##############..H',
      '..################,,',
      '..################,,',
      'H..##############..H',
      'HH.,,,,,,,,,,,,,,.HH',
      'HHH...HHHHHHH,,HHHHH',
      '......HHHHHHH,,HHHHH',
      '.,....HHHHHHH,,HHHHH',
      '......HHHHHHH,,HHHHH',
      'HHHHHHHHHHHHH,,HHHHH',
    ],
    start: [9, 5],
    npcs: [
      { id: 'grocer', at: [4, 2] },
      { id: 'armorer', at: [15, 2] },
      { id: 'drayStop', at: [17, 6], yaw: -Math.PI / 2 },
      { id: 'drift', at: [0, 4] },
      { id: 'jackal1', at: [2, 9], yaw: 0.4 },
      { id: 'jackal2', at: [4, 10], yaw: 1.2 },
      { id: 'jackal3', at: [1, 11], yaw: 0.2 },
      { id: 'jackal4', at: [3, 11], yaw: 0.9 },
    ],
    props: [
      { type: 'stall', at: [3, 2], goods: 'food', stripe: '#3a5a2a' },
      { type: 'stall', at: [16, 2], goods: 'arms', stripe: '#6a2a24' },
      { type: 'sign', at: [8, 2], text: '#5a3a22' },
      { type: 'brazier', at: [17, 7] },
      { type: 'lamp', at: [1, 3] },
      { type: 'lamp', at: [18, 3] },
      { type: 'lamp', at: [2, 7] },
      { type: 'bin', at: [5, 9] },
      { type: 'crates', at: [0, 9], snow: true },
      { type: 'snowpile', at: [5, 11], seed: 3 },
      { type: 'barrel', at: [13, 2], snow: true },
      { type: 'snowpile', at: [18, 6], seed: 5, block: false },
    ],
    coins: [[0, 10], [12, 7], [6, 2]],
    exits: [
      { to: 'stair', side: 'north', cells: [[9, 0], [10, 0]] },
      { to: 'road', side: 'east', cells: [[19, 4], [19, 5]], lock: 'dray' },
      { to: 'prison', side: 'south', cells: [[13, 12], [14, 12]], lock: 'jail' },
    ],
  },

  road: {
    env: 'snow',
    edge: '#2a2e36',
    rows: [
      'HHHHHHHHHHHHHHHHHH',
      'HHHHHHHHHHHHHHHHHH',
      'HH...,..HHH..,..HH',
      'H.,,,,,,,,,,,,,,.H',
      '##################',
      '##################',
      '##################',
      'H.,,,,,,,,,,,,,,.H',
      'HH..,...HHH...,.HH',
      'HHHHHHHHHHHHHHHHHH',
    ],
    start: [6, 5],
    npcs: [
      { id: 'tam', at: [8, 4], yaw: 0.3 },
      { id: 'banditBoss', at: [11, 5], yaw: -Math.PI / 2 },
      { id: 'bandit', at: [11, 6], yaw: -Math.PI / 2 - 0.3 },
      { id: 'drift', at: [16, 3] },
    ],
    props: [
      { type: 'dray', at: [7, 5], size: [2, 1] },
      { type: 'horse', at: [9, 5] },
      { type: 'lamp', at: [1, 3] },
      { type: 'lamp', at: [16, 7] },
      { type: 'sign', at: [14, 3], text: '#7a1f24' },
      { type: 'snowpile', at: [2, 2], seed: 7 },
      { type: 'snowpile', at: [12, 8], seed: 8 },
      { type: 'barrel', at: [4, 7], snow: true },
    ],
    coins: [[5, 2], [13, 8]],
    exits: [
      { to: 'streets', side: 'west', cells: [[0, 4], [0, 5]] },
      { to: 'portal', side: 'east', cells: [[17, 5], [17, 6]], lock: 'bandits' },
    ],
  },

  portal: {
    env: 'tavern',
    edge: '#2e2018',
    rows: [
      'SSSSSSSSSSSSSSSSkSSS',
      'SwwwwwwwwwwwwSkkkkkS',
      'SwwwwwwwwwwwwSkkkkkS',
      'SwwwwwwwwwwwwSkkkkkS',
      'SwwwwwwwwwwwwSSSkSSS',
      'wwwwwwwwwwwwwwCwwwwS',
      'SwwwwwwwwwwwwwCwwwwS',
      'SwrrrrrrrrrwwwCwwwwS',
      'SwrrrrrrrrrwwwCwwwwS',
      'SwrrrrrrrrrwwwCCwwwS',
      'SwwwwwwwwwwwwwwwwwwS',
      'SwwwwwwwwwwwwwwwwwwS',
      'SSSSSSSSSwwSSSSSSSSS',
    ],
    start: [9, 11],
    npcs: [
      { id: 'lillian', at: [6, 4], y: 0.28 },
      { id: 'guitarist', at: [5, 3], y: 0.28, yaw: 0.5 },
      { id: 'bartender', at: [15, 7], yaw: -Math.PI / 2 },
      { id: 'bouncer', at: [12, 11], yaw: Math.PI },
      { id: 'bigman', at: [11, 10], yaw: Math.PI / 2 },
      { id: 'eleana', at: [3, 8], yaw: Math.PI - 0.3 },
      { id: 'gustavo', at: [9, 7], yaw: Math.PI + 0.3 },
      { id: 'date', at: [10, 7], yaw: -Math.PI / 2 },
      { id: 'patron1', at: [4, 7], yaw: Math.PI },
      { id: 'patron2', at: [6, 8], yaw: Math.PI + 0.2 },
      { id: 'patron3', at: [8, 9], yaw: Math.PI + 0.4 },
      { id: 'patron4', at: [2, 10], yaw: 2.6 },
      { id: 'patron5', at: [11, 6], yaw: -2.2 },
      { id: 'patron6', at: [13, 9], yaw: -Math.PI / 2 },
      { id: 'aeh2', at: [12, 2], yaw: -Math.PI / 2 },
      { id: 'oz2', at: [12, 3], yaw: -Math.PI / 2 },
      { id: 'wj1', at: [1, 7], yaw: Math.PI / 2 },
      { id: 'wj2', at: [1, 9], yaw: Math.PI / 2 },
      { id: 'wj3', at: [1, 11], yaw: Math.PI / 2 },
      { id: 'well', at: [6, 4] },
      { id: 'doorstop', at: [8, 11] },
      { id: 'fireplace', at: [15, 0] },
      { id: 'secretDoor', at: [16, 0] },
      { id: 'knives', at: [18, 0] },
    ],
    props: [
      { type: 'stage', at: [5, 2], size: [3, 3] },
      { type: 'candleTable', at: [2, 3], seed: 3 },
      { type: 'candleTable', at: [11, 4], seed: 5 },
      { type: 'stool', at: [3, 3] },
      { type: 'stool', at: [10, 4] },
      { type: 'bottles', at: [14, 5], block: false, seed: 1 },
      { type: 'bottles', at: [14, 8], block: false, seed: 2 },
      { type: 'shelf', at: [18, 6], yaw: -Math.PI / 2 },
      { type: 'barrel', at: [18, 9] },
      { type: 'table', at: [14, 2], food: true, w: 0.6, d: 0.9 },
      { type: 'stairs', at: [18, 3], yaw: -Math.PI / 2 },
      { type: 'barrel', at: [14, 1] },
      { type: 'sconce', at: [0, 9], yaw: Math.PI / 2, block: false, intensity: 1.3 },
      { type: 'bench', at: [4, 11] },
      { type: 'crates', at: [17, 3] },
    ],
    coins: [],
    exits: [
      { to: 'road', side: 'south', cells: [[9, 12], [10, 12]] },
      { to: 'basement', side: 'north', cells: [[16, 0]], lock: 'secret' },
      { to: 'alley', side: 'west', cells: [[0, 5]], lock: 'alleyDoor' },
    ],
  },

  basement: {
    env: 'cellar',
    edge: '#1e1c1a',
    rows: [
      'SSSdSSSSSSSSSS',
      'SSSdSSSSSSSSSS',
      'SSSdSSSSSSSSSS',
      'SddddSfffffffS',
      'SdddddfffffffS',
      'SddddSfffffffS',
      'dddddSfffffffS',
      'SddddSfffffffS',
      'SSSSSSSSSSSSSS',
    ],
    start: [3, 1],
    npcs: [
      { id: 'aeh', at: [8, 5], yaw: Math.PI / 2 },
      { id: 'oz', at: [11, 5], yaw: -Math.PI / 2 },
      { id: 'cellarDoor', at: [3, 0] },
      { id: 'crackWall', at: [0, 6] },
    ],
    props: [
      { type: 'huntersTable', at: [9, 5], size: [2, 1] },
      { type: 'stool', at: [8, 5], block: false },
      { type: 'stool', at: [11, 5], block: false },
      { type: 'barrel', at: [1, 3] },
      { type: 'barrel', at: [2, 3] },
      { type: 'crates', at: [1, 7] },
      { type: 'crates', at: [12, 7] },
      { type: 'shelf', at: [12, 3], yaw: -Math.PI / 2 },
      { type: 'sconce', at: [0, 4], yaw: Math.PI / 2, block: false, intensity: 0.7 },
    ],
    coins: [[4, 7]],
    exits: [
      { to: 'portal', side: 'north', cells: [[3, 0]], lock: 'cellar' },
      { to: 'alley', side: 'west', cells: [[0, 6]], lock: 'crack' },
    ],
  },

  alley: {
    env: 'snow',
    edge: '#2a2e36',
    rows: [
      'HHHHHHHHHHHHHHHH',
      'HHHHHHHHHHHHHHHH',
      'HH..,,....,,..HH',
      'H..,,,,,,,,,,,.,',
      'H.,,,,,,,,,,,,.H',
      'H..,,,,,,,,,,..,',
      'HH...,,...,,..HH',
      'HHHHHHHHHHHHHHHH',
    ],
    start: [14, 5],
    npcs: [
      { id: 'greycoat', at: [10, 4], yaw: Math.PI / 2 },
      { id: 'jw4', at: [9, 3], yaw: Math.PI / 2 },
      { id: 'jw5', at: [9, 5], yaw: Math.PI / 2 },
      { id: 'barjack', at: [13, 3], yaw: -Math.PI / 2 },
      { id: 'drift', at: [2, 3] },
    ],
    props: [
      { type: 'bin', at: [12, 2] },
      { type: 'bin', at: [3, 2] },
      { type: 'crates', at: [2, 6], snow: true },
      { type: 'lamp', at: [8, 2] },
      { type: 'snowpile', at: [13, 6], seed: 11 },
      { type: 'barrel', at: [6, 6], snow: true },
    ],
    coins: [[4, 4]],
    exits: [
      { to: 'portal', side: 'east', cells: [[15, 3]], lock: 'alleyClear' },
      { to: 'basement', side: 'east', cells: [[15, 5]], lock: 'crack' },
    ],
  },
};

export const SIDE_DIR = {
  north: [0, -1],
  south: [0, 1],
  east: [1, 0],
  west: [-1, 0],
};

/** BFS over the board graph (only through open exits); returns the next board to step into, or null. */
export function nextBoardToward(from, to, isOpen = () => true) {
  if (from === to) return null;
  const prev = new Map([[from, null]]);
  const queue = [from];
  while (queue.length) {
    const b = queue.shift();
    for (const ex of BOARDS[b].exits) {
      if (prev.has(ex.to) || !isOpen(b, ex)) continue;
      prev.set(ex.to, b);
      if (ex.to === to) {
        let cur = to;
        while (prev.get(cur) !== from) cur = prev.get(cur);
        return cur;
      }
      queue.push(ex.to);
    }
  }
  return null;
}
