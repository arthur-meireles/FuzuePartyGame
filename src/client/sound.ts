import { store } from './net';

// Tudo sintetizado: nenhum arquivo de áudio para baixar.
let ac: AudioContext | null = null;
let master: GainNode | null = null;
let muted = store.get('fuzue:mudo') === '1';

export const isMuted = () => muted;
export function setMuted(m: boolean) {
  muted = m;
  store.set('fuzue:mudo', m ? '1' : '0');
  if (master && ac) master.gain.setTargetAtTime(m ? 0 : 0.5, ac.currentTime, 0.03);
}

/** Navegadores só liberam áudio depois de um clique ou tecla. */
export function unlock() {
  try {
    if (!ac) {
      ac = new AudioContext();
      master = ac.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(ac.destination);
    }
    if (ac.state === 'suspended') void ac.resume();
  } catch { /* TV sem Web Audio: segue sem som */ }
}

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

function tone(at: number, f: number, dur: number, o: { type?: OscillatorType; vol?: number; to?: number } = {}) {
  if (!ac || !master) return;
  const osc = ac.createOscillator(), g = ac.createGain();
  osc.type = o.type ?? 'triangle';
  osc.frequency.setValueAtTime(f, at);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, at + dur);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(o.vol ?? 0.3, at + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(g).connect(master);
  osc.start(at);
  osc.stop(at + dur + 0.05);
}

const SFX = {
  pop: (t: number) => tone(t, 300, 0.12, { to: 900, type: 'sine', vol: 0.4 }),
  good: (t: number) => [72, 76, 79].forEach((n, i) => tone(t + i * 0.07, hz(n), 0.22)),
  bad: (t: number) => { tone(t, 220, 0.22, { to: 150, type: 'sawtooth', vol: 0.16 }); tone(t + 0.2, 160, 0.4, { to: 80, type: 'sawtooth', vol: 0.16 }); },
  tick: (t: number) => tone(t, 1400, 0.04, { type: 'square', vol: 0.09 }),
  boing: (t: number) => { tone(t, 140, 0.18, { to: 520, type: 'sine', vol: 0.4 }); tone(t + 0.16, 480, 0.25, { to: 180, type: 'sine', vol: 0.3 }); },
  bell: (t: number) => [0, 0.16, 0.32].forEach((d) => { tone(t + d, 1760, 0.35, { vol: 0.25 }); tone(t + d, 2640, 0.25, { type: 'sine', vol: 0.12 }); }),
  roll: (t: number) => { for (let i = 0; i < 26; i++) tone(t + i * 0.11 + i * i * 0.0012, hz(60 + ((i * 7) % 12)), 0.06, { type: 'square', vol: 0.07 }); },
  sting: (t: number) => [48, 54, 57, 60].forEach((n, i) => tone(t + i * 0.13, hz(n), 0.9, { type: 'sawtooth', vol: 0.09 })),
  fanfare: (t: number) => [[67, 0], [67, 0.14], [67, 0.28], [72, 0.42], [76, 0.7], [74, 0.9], [79, 1.05]].forEach(([n, d]) => { tone(t + d, hz(n), 0.34, { type: 'square', vol: 0.12 }); tone(t + d, hz(n - 12), 0.34, { vol: 0.2 }); }),
};
export type Sfx = keyof typeof SFX;
export function play(name: Sfx) { if (ac && !muted) SFX[name](ac.currentTime + 0.01); }

// Ragtime original de 8 compassos: [baixo, acorde] + melodia em colcheias (0 = pausa).
const BASS: [number, number[]][] = [
  [48, [64, 67]], [43, [64, 67]], [45, [60, 64]], [50, [60, 66]], [43, [59, 65]], [47, [62, 67]], [48, [64, 67]], [43, [59, 65]],
];
const TUNE = [
  76, 0, 79, 76, 81, 79, 0, 76, 74, 76, 0, 72, 67, 0, 69, 72, 76, 75, 76, 0, 72, 69, 0, 72, 74, 0, 78, 74, 69, 0, 66, 0,
  71, 0, 74, 71, 77, 74, 0, 71, 74, 73, 74, 0, 79, 0, 83, 79, 84, 0, 79, 76, 72, 0, 76, 79, 77, 74, 71, 67, 71, 74, 0, 0,
];
let musicTimer: ReturnType<typeof setInterval> | undefined;

export function music(on: boolean) {
  clearInterval(musicTimer);
  musicTimer = undefined;
  if (!on || !ac) return;
  const eighth = 0.19;
  let i = 0, next = ac.currentTime + 0.1;
  musicTimer = setInterval(() => {
    if (!ac) return;
    // Aba em segundo plano atrasa o relógio: não toca as notas acumuladas.
    if (next < ac.currentTime - 0.2) next = ac.currentTime + 0.05;
    while (next < ac.currentTime + 0.35) {
      const bar = Math.floor(i / 8) % 8, step = i % 8, swing = i % 2 ? eighth * 0.28 : 0, [b, ch] = BASS[bar];
      if (!muted) {
        if (step % 4 === 0) tone(next, hz(step ? b - 5 : b), 0.22, { vol: 0.2 });
        if (step % 4 === 2) ch.forEach((n) => tone(next, hz(n), 0.1, { type: 'square', vol: 0.03 }));
        const m = TUNE[i % TUNE.length];
        if (m) tone(next + swing, hz(m), 0.16, { type: 'square', vol: 0.05 });
      }
      next += eighth;
      i++;
    }
  }, 120);
}
