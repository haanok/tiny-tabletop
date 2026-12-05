import { melody, arp, bassline, pads, drums } from './synth.js';

// Original looping tunes. `step` is seconds per step; each track compiles to events.

export const SONGS = {
  // Snowy streets of Waterdeep: slow D minor bells over cold pads
  winter: {
    step: 60 / 76 / 2,
    tracks: [
      pads('pad', 0.06, 'Dm Bb F C Dm Bb Gm A', 3, 8),
      melody('bell', 0.2, `
        D5 . . . F5 . A5 . | G5 - - - F5 . E5 . | F5 . . . C5 . F5 . | E5 - - - . . . . |
        D5 . . . F5 . A5 . | D6 - - - C6 . Bb5 . | G5 . Bb5 . A5 . G5 . | A5 - - - . . . . `),
      bassline('bass', 0.2, 'Dm Bb F C Dm Bb Gm A', 'R - - - 5 - - -', 2, 8),
      melody('bell', 0.05, `
        . . . . . . . . | . . A6 . . . . . | . . . . . . . . | . . . . . G6 . . |
        . . . . . . . . | . . . . F6 . . . | . . . . . . . . | . . . E6 . . . . `),
    ],
  },

  // Lillian Temid in concert: a slow, sultry minor waltz. Beautiful, and slightly wrong.
  concert: {
    step: 60 / 96 / 2,
    tracks: [
      melody('flute', 0.15, `
        E5 - - - A5 . | C6 - B5 - A5 . | F5 - - - A5 . | G#5 - - - - . |
        E5 - A5 - C6 . | D6 - C6 - A5 . | F5 - E5 - D5 . | E5 - - - - . `),
      bassline('bass', 0.24, 'Am Am Dm E Am F Dm,E Am', 'R . . . 5 .', 2, 6),
      arp('pluck', 0.09, 'Am Am Dm E Am F Dm,E Am', ['.', '.', 'c', '.', 'c', '.'], 3, 6),
      drums({ x: 0.04, k: 0.12 }, 'k . x . x .', 8),
    ],
  },

  // After the fight: hollow and quiet
  aftermath: {
    step: 60 / 60 / 2,
    tracks: [
      pads('pad', 0.06, 'Am F C G', 3, 8),
      melody('bell', 0.14, `
        A5 - - - - - - - | . . . . C6 . B5 . | A5 - - - - - - - | G5 - - - E5 - - - |`),
      bassline('bass', 0.16, 'Am F C G', 'R - - - - - - -', 2, 8),
    ],
  },

  // Jail and basement: slow, murky A minor with breathy flute and drips
  bog: {
    step: 60 / 66 / 2,
    tracks: [
      pads('pad', 0.07, 'Am Am F E Am Dm E Am', 3, 8),
      melody('flute', 0.16, `
        A4 - - - C5 - B4 - | A4 - - - . . E4 - | F4 - - - A4 - C5 - | B4 - - - G#4 - - - |
        A4 - C5 - E5 - D5 - | F5 - - - E5 D5 C5 - | B4 - - - G#4 - B4 - | A4 - - - - - - - `),
      bassline('bass', 0.22, 'Am Am F E Am Dm E Am', 'R - - - - - - -', 2, 8),
      melody('bell', 0.07, `
        E6 . . . . . . . | . . . . . . B5 . | . . . . . . . . | . . . G#6 . . . . |
        . . . . . . . . | A6 . . . . . . . | . . . . . E6 . . | . . . . . . . . `),
    ],
  },

  // The Splintered Stair (and the Portal between sets): lilting 6/8 shanty on a squeezebox
  harbor: {
    step: 0.25,
    tracks: [
      melody('reed', 0.13, `
        A4 . D5 D5 . E5 | F#5 . E5 D5 . A4 | B4 . D5 G5 . F#5 | E5 - - A4 . . |
        A4 . D5 D5 . E5 | F#5 . A5 B5 . A5 | G5 . E5 C#5 . E5 | D5 - - . . . `),
      bassline('bass', 0.26, 'D D G A D Bm G,A D', 'R . . 5 . .', 2, 6),
      arp('pluck', 0.1, 'D D G A D Bm G,A D', ['.', '.', '.', 'c', '.', 'c'], 4, 6),
      drums({ k: 0.2, h: 0.05 }, 'k . . h . .', 8),
    ],
  },

  // Boss fights: driving E minor chiptune
  battle: {
    step: 60 / 150 / 2,
    tracks: [
      melody('lead', 0.09, `
        E5 . B4 E5 G5 . F#5 E5 | E5 . C5 E5 G5 . A5 G5 | F#5 . D5 F#5 A5 . G5 F#5 | D#5 - - - B4 - - - |
        E5 . G5 B5 A5 G5 F#5 E5 | G5 . E5 C5 E5 . G5 . | A5 . C6 . B5 . D#5 . | E5 - - - . . . . `),
      bassline('bass', 0.24, 'Em C D B Em C Am,B Em', 'R R O R R R O R', 2, 8),
      arp('pluck', 0.06, 'Em C D B Em C Am,B Em', [0, 1, 2, 1, 0, 1, 2, 1], 4, 8),
      drums({ k: 0.3, s: 0.16, h: 0.04 }, 'k+h h s+h h k+h k+h s+h h', 8),
    ],
  },
};

export const BOARD_SONG = {
  prison: 'bog',
  stair: 'harbor',
  streets: 'winter',
  road: 'winter',
  portal: 'concert',
  basement: 'bog',
  alley: 'winter',
};
