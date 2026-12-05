import { BOARDS, nextBoardToward } from '../world/boards.js';

// The story spine: what to do next, who is present where, which exits are open.
// All text lives in i18n under story.<step> and lock.<name>.

const ROOMS = ['opener', 'purse', 'note', 'rat'];

/** The current story step: { id, board, npc, params } (board/npc may be null). */
export function currentStep(s) {
  const f = s.flags;
  const step = (id, board, npc, params = {}) => ({ id, board, npc, params });
  if (s.ending) return step('end', null, null);
  if (!s.route) return step('intro', null, null);
  if (s.route === 'prison' && !f.barsOpen) return step('escape', 'prison', 'window');
  if (!f.checkedIn) return step('inn', 'stair', 'ilsa');
  const left = ROOMS.filter((k) => !f.searched[k]);
  if (left.length) return step('rooms', 'stair', left[0], { n: ROOMS.length - left.length });
  if (!f.drayDone) return step('dray', 'streets', 'drayStop');
  if (!f.banditsDone) return step('bandits', 'road', 'banditBoss');
  if (f.finale === 'won') {
    if (!f.stageMoved) return step('leave', 'road', 'tam');
    return step('well', 'portal', 'well');
  }
  if (f.finale === 'fighting') return step('finale', 'portal', 'lillian');
  if (!f.plea) return step('bar', 'portal', 'bartender');
  if (!f.basementVisited) return step('kitchen', 'portal', 'fireplace');
  if (f.hunters === 'unknown') return step('hunters', 'basement', 'oz');
  if (f.basementLocked && !f.leverFound && !f.crackOpen) return step('trapped', 'basement', 'cellarDoor');
  if (f.crackOpen && !f.alleyWon && !f.leverFound) return step('alley', 'alley', 'greycoat');
  return step('unmask', 'portal', 'lillian');
}

/** Recruited hunters follow the party up once it has found a way out of the basement. */
const alliesUpstairs = (f) => f.hunters === 'ally' && (f.leverFound || f.alleyWon);

/** Is this character / object on its board right now? */
export function isPresent(id, s) {
  const f = s.flags;
  const d = s.defeated;
  switch (id) {
    case 'window': return !f.barsOpen;
    case 'rat': return !f.searched.rat;
    case 'bandit':
    case 'banditBoss': return !f.banditsDone;
    case 'jackal1': case 'jackal2': case 'jackal3': case 'jackal4': return !f.jackalsDone && !d.has(id);
    case 'bigman': return !f.bigmanGone;
    case 'lillian': return f.finale !== 'won' && !d.has(id);
    case 'guitarist':
    case 'bouncer': return !d.has(id);
    case 'bartender': return !d.has(id) && !d.has('barjack');
    case 'eleana':
    case 'gustavo': return !f.victimsDead;
    case 'date':
    case 'patron1': case 'patron2': case 'patron3': case 'patron4': case 'patron5': case 'patron6':
      return f.finale !== 'won';
    case 'aeh2': return alliesUpstairs(f) || f.huntersJoined;
    case 'oz2': return alliesUpstairs(f) || (f.huntersJoined && f.hunters !== 'dead');
    case 'wj1': case 'wj2': case 'wj3': return f.windowsBurst && !d.has(id);
    case 'well': return f.stageMoved;
    case 'secretDoor': return !f.secretOpen;
    case 'aeh':
    case 'oz': return !alliesUpstairs(f) && !d.has(id);
    case 'cellarDoor': return f.basementLocked && !f.leverFound;
    case 'crackWall': return !f.crackOpen;
    case 'greycoat': case 'jw4': case 'jw5': return !d.has(id);
    case 'barjack': return f.barjackJoined && !d.has(id);
    default: return true;
  }
}

const LOCKS = {
  bars: (s) => s.flags.barsOpen,
  jail: () => false,
  dray: (s) => s.flags.drayDone,
  bandits: (s) => s.flags.banditsDone,
  secret: (s) => s.flags.secretOpen,
  alleyDoor: (s) => s.flags.alleyWon,
  cellar: (s) => !s.flags.basementLocked || s.flags.leverFound,
  crack: (s) => s.flags.crackOpen,
  alleyClear: (s) => s.flags.alleyWon,
};

export const exitOpen = (ex, s) => !ex.lock || !!LOCKS[ex.lock]?.(s);

/** For an objective on another board: which exit of the current board to take. */
export function routeHint(currentBoard, obj, s) {
  const next = nextBoardToward(currentBoard, obj.board, (b, ex) => exitOpen(ex, s));
  if (!next) return null;
  const exit = BOARDS[currentBoard].exits.find((e) => e.to === next);
  return { next, exit };
}
