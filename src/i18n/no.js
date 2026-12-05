// Norsk bokmål. Fortellingsteksten er foreløpig bare på engelsk (faller tilbake til en.js).
export default {
  ui: {
    hint: 'Klikk eller bruk WASD for å gå · klikk på folk og ting · dra for å rotere · scroll for å zoome',
    party: 'Kompaniet',
    narrator: 'Forteller',
    youHave: 'Du har',
    music: 'Musikk',
    sfx: 'Lydeffekter',
    language: 'Språk',
    realDiceOff: 'Ekte terninger: av (spillet slår for deg). Klikk for å bruke dine egne terninger.',
    realDiceOn: 'Ekte terninger: på (du slår og skriver inn tallet). Klikk for å la spillet slå.',
    entering: 'Velkommen til',
    find: 'Den er her',
    route: 'Gå mot {side} til {next}',
    routeOn: ', og videre til {final}',
    sides: { north: 'nord', south: 'sør', east: 'øst', west: 'vest' },
    rested: 'Uthvilt',
    tooFar: 'Du når ikke dit herfra',
    gold: 'Gull',
    silver: 'Sølvmynter',
    attack: 'Angrepsbonus (d20 + denne)',
    armour: 'Rustning (fiender må slå minst dette)',
    goal: 'Neste',
    trail: 'Vis sporet',
    setlist: 'Låt {n} av {max}',
    setlistTip: 'Lillian synger {max} låter. Hver gang dere går mellom rom, går det en låt til.',
    skills: 'Ferdigheter',
    inv: {
      stew: 'Varm gryte (gir 3 hjerter i kamp)', ale: 'Øl (kan kastes)', snowballs: 'Snøballer', torch: 'Fakkel', lantern: 'Jegernes lykt',
      opener: 'Brevkniv i sølv (et sølvvåpen)', note: 'Jegernes lapp', amulet: 'Merkelig amulett', amuletKnown: 'Bhaal-amulett',
      tickets: 'Konsertbilletter', dagger: 'Dolk (+1)', shortsword: 'Kortsverd (+2)', leather: 'Lærrustning +1', rat: 'En rotte med hatt',
    },
  },

  board: {
    prison: { name: 'Fengselet i Waterdeep', subtitle: 'Tre celler, to skurker og et vindu' },
    stair: { name: 'The Splintered Stair', subtitle: 'Et vertshus i havnekvarteret' },
    streets: { name: 'Havnekvarteret', subtitle: 'Snø på brosteinen, røyk i lufta' },
    road: { name: 'Hovedveien', subtitle: 'En halvtime med hestevogn, en stille natt' },
    portal: { name: 'The Yawning Portal', subtitle: 'I kveld: Lillian Temid, utsolgt' },
    basement: { name: 'Kjelleren', subtitle: 'Kald, mørk og tørr' },
    alley: { name: 'Bakgata', subtitle: 'Bak The Yawning Portal' },
  },

  party: { fighter: 'Krigeren', rogue: 'Tyven', cleric: 'Presten', wizard: 'Trollmannen', rat: 'Rotta' },

  skill: {
    strength: 'Styrke', dexterity: 'Smidighet', athletics: 'Atletikk', perception: 'Oppmerksomhet', sleight: 'Fingerferdighet',
    stealth: 'Sniking', religion: 'Religion', insight: 'Innsikt', medicine: 'Medisin', persuasion: 'Overtalelse',
    intimidation: 'Skremming', arcana: 'Magikunnskap', investigation: 'Etterforskning', history: 'Historie',
  },

  dice: {
    prompt: 'Slå en ekte d{sides}',
    hint: 'Trykk på tallet du slo, eller skriv det og trykk Enter.',
    auto: 'Slå for meg (Esc)',
  },

  check: {
    rolling: '{who} slår <b>{skill}</b> (d20 + {bonus}) mot DC {dc}...',
    adv: ' <span class="muted">(et hint hjelper: +{n})</span>',
    success: '{who} slo <b>{r}</b> + {bonus} = <b>{total}</b> mot DC {dc}. <b class="good">Klarte det!</b>',
    fail: '{who} slo <b>{r}</b> + {bonus} = <b>{total}</b> mot DC {dc}. <b class="bad">Mislyktes.</b>',
    crit: '{who} slo en <b>naturlig 20</b>! <b class="good">Strålende!</b>',
    fumble: '{who} slo en <b>naturlig 1</b>. <b class="bad">Å nei.</b>',
  },

  story: {
    intro: 'Velg hvordan historien begynner.',
    escape: 'Kom deg ut av cella.',
    inn: 'Finn verten på The Splintered Stair.',
    rooms: 'Undersøk rommene ({n}/4).',
    dray: 'Ta hestevogna til The Yawning Portal.',
    bandits: 'Ta dere av dem som stoppet vogna.',
    bar: 'Noe er galt. Snakk med bartenderen.',
    kitchen: 'Finn veien ned i kjelleren.',
    hunters: 'Finn ut hvem som er her nede.',
    trapped: 'Døra er låst. Finn en annen vei ut.',
    alley: 'Overlev bakgata.',
    unmask: 'Avslør monstrene før siste låt.',
    finale: 'Kjemp!',
    leave: 'Gå ut og trekk litt frisk luft.',
    well: 'Følg yuan-ti-en ned i brønnen.',
    end: 'Slutt... foreløpig.',
  },

  common: {
    back: '(Tilbake)', farewell: 'Gå', ok: 'OK', continue: 'Fortsett', lookAround: 'Se deg rundt',
    tryAgain: 'Prøv igjen', brace: 'Gjør dere klare!', uhoh: 'Oi.',
  },

  fight: {
    party: 'Kompaniet',
    turn: 'Runde {n}',
    yourMove: 'Ditt trekk.',
    attackX: 'Angrip {name}',
    flee: 'Flykt',
    won: 'Seier!',
    victory: 'Seier!',
    knockedOut: 'Slått ut!',
    fightChoice: 'Kjemp!',
    backAway: 'Trekk deg unna',
  },

  ending: {
    again: 'Spill igjen',
    retry: 'Prøv klatringen på nytt',
    tbc: 'Fortsettelse følger...',
    summary: 'Natta deres',
  },
};
