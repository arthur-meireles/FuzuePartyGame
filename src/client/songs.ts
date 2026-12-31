/**
 * Trilha original, escrita em texto. Cada compasso tem 8 colcheias:
 * nota (C5, F#4, Bb4) ou `.` (pausa). `chords` traz um acorde por compasso.
 */
export type Lead = 'piano' | 'clarinet' | 'banjo' | 'vibes' | 'marimba' | 'brass';
export interface Song {
  /** Duração da colcheia em segundos e quanto a segunda atrasa (balanço). */
  eighth: number; swing: number; vol: number;
  bass: 'stride' | 'walk' | 'sneak';
  /** k bumbo, s caixa, h chimbal, w bloco de madeira, W bloco grave. */
  drums: string[];
  parts: { lead: Lead; chords: string; tune: string }[];
}

export const SONGS = {
  sala: {
    eighth: 0.178, swing: 0.28, vol: 1, bass: 'stride', drums: ['k.h.s.h.', '..h...hh'],
    parts: [
      { lead: 'piano', chords: 'C C Am D7 G7 G C G7', tune: `
        E5 . G5 E5 A5 G5 . E5 | D5 E5 . C5 G4 . A4 C5 | E5 D#5 E5 . C5 A4 . C5 | D5 . F#5 D5 A4 . F#4 .
        B4 . D5 B4 F5 D5 . B4 | D5 C#5 D5 . G5 . B5 G5 | C6 . G5 E5 C5 . E5 G5 | F5 D5 B4 G4 B4 D5 . .` },
      { lead: 'clarinet', chords: 'F F#dim C A7 D7 G7 C C', tune: `
        A4 . C5 F5 . C5 A4 . | A4 . C5 F#5 . C5 A4 . | G4 . C5 E5 . G5 E5 . | G5 . E5 C#5 . E5 C#5 .
        F#5 . D5 A4 . D5 F#5 A5 | G5 F5 D5 B4 . D5 F5 . | E5 . G5 C6 . G5 E5 . | C5 . G4 . C5 . . .` },
    ],
  },
  forca: {
    eighth: 0.205, swing: 0.2, vol: 0.55, bass: 'stride', drums: ['W.wwW.ww'],
    parts: [
      { lead: 'banjo', chords: 'G G C G G Em D7 G', tune: `
        G4 B4 D5 G5 D5 B4 D5 . | G4 B4 D5 B4 A4 G4 E4 . | E5 . G5 E5 D5 C5 E5 . | D5 . B4 G4 B4 . D5 .
        G4 B4 D5 G5 D5 B4 D5 . | E5 . G5 E5 B4 . G4 . | A4 C5 D5 F#5 . D5 C5 A4 | G4 . B4 . G4 . . .` },
      { lead: 'clarinet', chords: 'C G D7 G C G D7 G', tune: `
        C5 . . E5 G5 . . . | D5 . . B4 G4 . . . | A4 . . C5 F#5 . . . | G5 . D5 . B4 . . .
        E5 . . G5 C5 . . . | B4 . . D5 G5 . . . | F#5 . D5 . A4 . C5 . | B4 . . . G4 . . .` },
    ],
  },
  stop: {
    eighth: 0.158, swing: 0.3, vol: 0.55, bass: 'walk', drums: ['k.h.s.hh', 'k.h.s.h.'],
    parts: [
      { lead: 'vibes', chords: 'Cm Cm Fm Cm Ab G7 Cm G7', tune: `
        C5 . . Eb5 . . G5 . | . . F5 Eb5 . C5 . . | F5 . . Ab5 . . C6 . | . . G5 Eb5 . C5 . .
        Eb5 . C5 . Ab4 . C5 . | D5 . B4 . G4 . F5 . | Eb5 . D5 C5 . G4 . . | . . B4 D5 F5 . . .` },
      { lead: 'piano', chords: 'Fm Cm G7 Cm Fm Cm G7 Cm', tune: `
        Ab4 C5 F5 . C5 . Ab4 . | G4 C5 Eb5 . C5 . G4 . | B4 D5 F5 . D5 . B4 . | C5 . Eb5 . G5 . . .
        F5 . Ab5 F5 C5 . . . | Eb5 . G5 Eb5 C5 . . . | D5 F5 D5 B4 G4 . B4 . | C5 . G4 . C5 . . .` },
    ],
  },
  rabisco: {
    eighth: 0.215, swing: 0.22, vol: 0.5, bass: 'stride', drums: ['k...h...', 'k...h..h'],
    parts: [
      { lead: 'marimba', chords: 'F Dm Gm C7 F Dm C7 F', tune: `
        C5 . A4 . F4 . A4 . | D5 . A4 . F4 . A4 . | Bb4 . D5 . G5 . D5 . | E5 . C5 . Bb4 . G4 .
        A4 C5 F5 . C5 . A4 . | F5 . D5 . A4 . . . | G4 Bb4 C5 E5 . C5 Bb4 . | A4 . F4 . . . . .` },
      { lead: 'clarinet', chords: 'Bb F C7 F Bb F C7 F', tune: `
        D5 . . F5 . . D5 . | C5 . . A4 . . . . | E5 . . G5 . . E5 . | F5 . . C5 . . . .
        D5 . F5 . Bb5 . F5 . | A5 . F5 . C5 . . . | Bb4 . C5 . E5 . G5 . | F5 . . . . . . .` },
    ],
  },
  impostor: {
    eighth: 0.225, swing: 0.24, vol: 0.55, bass: 'sneak', drums: ['w.h...h.', '..h.w.h.'],
    parts: [
      { lead: 'clarinet', chords: 'Am Am Dm Am F E7 Am E7', tune: `
        . . A4 . C5 B4 A4 . | . . E4 . C5 . A4 . | . . D5 . F5 E5 D5 . | . . C5 . B4 . A4 .
        A4 . C5 . F5 . . . | E5 . D5 . B4 . G#4 . | A4 . E4 . A4 . C5 . | B4 . . . . . . .` },
      { lead: 'vibes', chords: 'Dm Am E7 Am Dm Am E7 Am', tune: `
        F5 . . . D5 . . . | E5 . . . C5 . . . | D5 . . B4 . . G#4 . | A4 . . . . . E5 .
        A5 . . F5 . . D5 . | E5 . . C5 . . A4 . | G#4 . B4 . D5 . E5 . | A4 . . . . . . .` },
    ],
  },
  telefone: {
    eighth: 0.19, swing: 0.12, vol: 0.5, bass: 'stride', drums: ['k.s.k.s.', 'k.s.k.ss'],
    parts: [
      { lead: 'clarinet', chords: 'D A7 A7 D G D A7 D', tune: `
        F#5 . D5 F#5 A5 . F#5 . | G5 . E5 G5 . E5 C#5 . | E5 . C#5 E5 G5 . E5 . | F#5 . A5 F#5 D5 . . .
        G5 . B5 . G5 D5 B4 . | F#5 . A5 . F#5 D5 A4 . | C#5 E5 G5 E5 C#5 . A4 . | D5 . F#5 . D5 . . .` },
      { lead: 'marimba', chords: 'G D A7 D G D A7 D', tune: `
        B4 D5 G5 D5 B4 . D5 . | A4 D5 F#5 D5 A4 . D5 . | C#5 E5 A5 E5 C#5 . E5 . | D5 F#5 A5 . F#5 . . .
        B4 D5 G5 B5 G5 . D5 . | A4 D5 F#5 A5 F#5 . D5 . | G5 E5 C#5 A4 C#5 . E5 . | D5 . A4 . D5 . . .` },
    ],
  },
  dedo: {
    eighth: 0.182, swing: 0.3, vol: 0.55, bass: 'walk', drums: ['k.h.s.h.', 'k.hks.hh'],
    parts: [
      { lead: 'brass', chords: 'C7 C7 F7 C7 F7 C7 G7 C7', tune: `
        C5 . E5 G5 . E5 C5 . | . . E5 . D#5 E5 C5 . | F5 . A5 . . Eb5 C5 . | . . G4 Bb4 C5 . E5 .
        A4 . C5 Eb5 . F5 . . | E5 . G5 . E5 C5 . . | D5 . F5 . B4 . G4 . | C5 . G4 . C5 . . .` },
      { lead: 'piano', chords: 'F7 C7 F7 G7 F7 C7 G7 C7', tune: `
        C5 Eb5 F5 . A5 . F5 . | Bb4 C5 E5 . G5 . E5 . | A4 C5 Eb5 . F5 . C5 . | B4 D5 F5 . G5 . . .
        F5 . Eb5 C5 A4 . C5 . | E5 . C5 Bb4 G4 . Bb4 . | B4 . D5 . F5 D5 B4 . | C5 . E5 . C5 . . .` },
    ],
  },
  podio: {
    eighth: 0.175, swing: 0.24, vol: 0.9, bass: 'stride', drums: ['k.s.k.s.', 'k.s.ksss'],
    parts: [
      { lead: 'brass', chords: 'C F C G7 C F G7 C', tune: `
        G4 . C5 . E5 . G5 . | A5 . F5 . C5 . A4 . | G5 . E5 C5 . E5 G5 . | F5 . D5 . B4 . G4 .
        C5 . E5 . G5 . C6 . | A5 . C6 A5 F5 . . . | G5 . F5 . D5 . B4 . | C5 . G4 . C5 . . .` },
      { lead: 'piano', chords: 'F C G7 C F C G7 C', tune: `
        A5 G#5 A5 . F5 . C5 . | G5 F#5 G5 . E5 . C5 . | F5 E5 F5 . D5 . B4 . | E5 . G5 . C6 . . .
        A5 . F5 A5 C6 . A5 . | G5 . E5 G5 C6 . G5 . | B4 D5 F5 G5 F5 . D5 . | C5 . E5 . C5 . . .` },
    ],
  },
} satisfies Record<string, Song>;
export type SongId = keyof typeof SONGS;

const SEMI: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const pitch = (s: string) => SEMI[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0);

/** 'F#5' → número MIDI; '.' → 0. */
export function note(s: string): number {
  if (s === '.') return 0;
  const n = pitch(s) + 12 * (Number(s[s.length - 1]) + 1);
  if (!Number.isInteger(n)) throw new Error(`nota inválida: ${s}`);
  return n;
}
/** Classes de altura do acorde, a partir da fundamental. */
export function chord(s: string): number[] {
  const m = /^([A-G][#b]?)(m|7|dim)?$/.exec(s);
  if (!m) throw new Error(`acorde inválido: ${s}`);
  const r = (pitch(m[1]) + 12) % 12;
  return ({ '': [0, 4, 7], m: [0, 3, 7], '7': [0, 4, 7, 10], dim: [0, 3, 6, 9] } as Record<string, number[]>)[m[2] ?? ''].map((x) => r + x);
}

export interface Bar { lead: Lead; chord: number[]; tune: number[] }
export function bars(song: Song): Bar[] {
  return song.parts.flatMap((p) => {
    const chords = p.chords.split(/\s+/).map(chord), tune = p.tune.trim().split(/\s*[|\n]\s*/).map((b) => b.trim().split(/\s+/).map(note));
    if (tune.length !== chords.length || tune.some((b) => b.length !== 8)) throw new Error('compasso incompleto');
    return tune.map((t, i) => ({ lead: p.lead, chord: chords[i], tune: t }));
  });
}
