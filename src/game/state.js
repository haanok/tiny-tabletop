export const BASE_HP = 8;
export const SETLIST = 9;

export function createState() {
  return {
    route: null, // 'prison' | 'pardon'
    board: 'streets',
    gold: 8,
    silver: 0,
    hp: BASE_HP,
    items: {
      stew: 0, ale: 0, snowballs: 0, torch: false, lantern: false,
      opener: false, note: false, amulet: false, tickets: false,
    },
    gear: { dagger: false, shortsword: false, leather: false },
    songs: 0, // how far through Lillian's setlist the night has got
    defeated: new Set(),
    collected: new Set(),
    tracked: true,
    ending: null,
    flags: {
      // jail
      screwFound: false, barsOpen: false, readWriting: false, askedKesk: false,
      // inn
      checkedIn: false, rulesRead: false, rested: false,
      searched: { opener: false, purse: false, note: false, rat: false },
      // streets & road
      drayDone: false, jackalsDone: false, banditsDone: false, banditsPaid: false, amuletKnown: false,
      // the Yawning Portal
      bumped: false, bigmanGone: false, bigmanNoticed: false, plea: false, painNoticed: false,
      truths: 0, truthsAsked: [], wonderwall: false, doorPropped: false, warnedRule4: 0, compromised: false,
      secretOpen: false, basementVisited: false,
      // basement
      hunters: 'unknown', // unknown | talked | ally | dead
      niceToAeh: false, huntersInfo: false, basementLocked: false, leverFound: false, crackOpen: false,
      // alley
      alleyVisited: false, alleyWon: false, barjackJoined: false, interrogated: false,
      // finale
      finale: 'none', // none | fighting | won
      exposedBy: null, massacre: false, victimsDead: false, huntersJoined: false, windowsBurst: false, bouncerJoined: false,
      stageMoved: false,
    },
  };
}

export const maxHp = (s) => BASE_HP + (s.gear.leather ? 1 : 0);
export const armour = (s) => 12 + (s.gear.leather ? 1 : 0);
export const weaponBonus = (s) => (s.gear.shortsword ? 2 : s.gear.dagger ? 1 : 0);
export const baseAttack = (s) => 3 + weaponBonus(s);
export const concertOn = (s) => s.songs > 0 && s.flags.finale === 'none';
