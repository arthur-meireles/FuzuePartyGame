import { AVATARS, type AvatarId } from '../shared/types';
import { store } from './net';
import { bars, SONGS, type Bar, type Lead, type Song, type SongId } from './songs';

// Bandinha de desenho animado, toda sintetizada: nenhum arquivo de áudio para baixar.
export type SoundMode = 'tudo' | 'efeitos' | 'mudo';
let mode: SoundMode = (store.get('fuzue:som') as SoundMode) ?? (store.get('fuzue:mudo') === '1' ? 'mudo' : 'tudo');
let ac: BaseAudioContext | null = null;
let live: AudioContext | null = null;
let master: GainNode, sfx: GainNode, band: GainNode, duck: GainNode;
let hiss: AudioBuffer;

export const soundMode = () => mode;
export function setSoundMode(m: SoundMode) {
  mode = m;
  store.set('fuzue:som', m);
  if (!ac) return;
  master.gain.setTargetAtTime(m === 'mudo' ? 0 : LOUD, ac.currentTime, 0.03);
  band.gain.setTargetAtTime(m === 'tudo' ? 1 : 0, ac.currentTime, 0.1);
}
const LOUD = 1;

/** Monta a mesa de som. Exportada para renderizar a trilha fora do tempo real, nos testes. */
export function wire(c: BaseAudioContext) {
  ac = c;
  const gain = (v: number, to: AudioNode) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; };
  // O compressor segura os picos quando vários efeitos caem juntos.
  const limit = c.createDynamicsCompressor();
  limit.threshold.value = -12; limit.ratio.value = 8; limit.attack.value = 0.003; limit.release.value = 0.15;
  limit.connect(c.destination);
  master = gain(mode === 'mudo' ? 0 : LOUD, limit);
  sfx = gain(1, master);
  duck = gain(1, master);
  band = gain(mode === 'tudo' ? 1 : 0, duck);
  hiss = c.createBuffer(1, c.sampleRate, c.sampleRate);
  const d = hiss.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}

/** Navegadores só liberam áudio depois de um clique ou tecla. */
export function unlock() {
  try {
    if (!live) { live = new AudioContext(); wire(live); }
    if (live.state === 'suspended') void live.resume();
  } catch { live = null; ac = null; /* TV sem Web Audio: segue sem som */ }
}

// ---------- instrumentos ----------

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

interface Voice { type?: OscillatorType; vol?: number; to?: number; attack?: number; /** Filtro passa-baixa: de onde para onde. */ cut?: number; cutTo?: number; q?: number; vib?: number; hold?: boolean }
function tone(out: AudioNode, at: number, f: number, dur: number, o: Voice = {}) {
  const c = ac!, osc = c.createOscillator(), g = c.createGain(), v = o.vol ?? 0.3, a = o.attack ?? 0.008;
  osc.type = o.type ?? 'triangle';
  osc.frequency.setValueAtTime(f, at);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, at + dur);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(v, at + a);
  if (o.hold) g.gain.setValueAtTime(v, at + Math.max(a, dur * 0.75));
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  if (o.vib) {
    const lfo = c.createOscillator(), depth = c.createGain();
    lfo.frequency.value = 6; depth.gain.value = f * o.vib;
    lfo.connect(depth).connect(osc.frequency);
    lfo.start(at); lfo.stop(at + dur + 0.02);
  }
  if (o.cut) {
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass'; lp.Q.value = o.q ?? 1;
    lp.frequency.setValueAtTime(o.cut, at);
    if (o.cutTo) lp.frequency.exponentialRampToValueAtTime(o.cutTo, at + dur);
    osc.connect(lp).connect(g);
  } else osc.connect(g);
  g.connect(out);
  osc.start(at); osc.stop(at + dur + 0.02);
}

function noise(out: AudioNode, at: number, dur: number, f: number, vol: number, o: { type?: BiquadFilterType; to?: number; q?: number; attack?: number } = {}) {
  const c = ac!, src = c.createBufferSource(), flt = c.createBiquadFilter(), g = c.createGain();
  src.buffer = hiss; src.loop = true;
  flt.type = o.type ?? 'highpass'; flt.Q.value = o.q ?? 0.7;
  flt.frequency.setValueAtTime(f, at);
  if (o.to) flt.frequency.exponentialRampToValueAtTime(o.to, at + dur);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(vol, at + (o.attack ?? 0.003));
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  src.connect(flt).connect(g).connect(out);
  src.start(at, Math.random() * 0.5); src.stop(at + dur + 0.02);
}

const PLAY: Record<Lead, (out: AudioNode, t: number, n: number, d: number, v: number) => void> = {
  // Duas cordas levemente desafinadas: piano de taverna.
  piano: (o, t, n, _d, v) => { tone(o, t, hz(n), 0.42, { type: 'sawtooth', cut: 3200, cutTo: 500, vol: v * 0.6 }); tone(o, t, hz(n) * 1.006, 0.34, { vol: v * 0.8 }); },
  clarinet: (o, t, n, d, v) => tone(o, t, hz(n), d + 0.05, { type: 'square', cut: 1500, vol: v * 0.62, attack: 0.025, vib: 0.006, hold: true }),
  banjo: (o, t, n, _d, v) => { tone(o, t, hz(n), 0.22, { type: 'sawtooth', cut: 5200, cutTo: 700, q: 3, vol: v * 0.75, attack: 0.002 }); noise(o, t, 0.02, 3000, v * 0.3); },
  vibes: (o, t, n, _d, v) => { tone(o, t, hz(n), 0.7, { type: 'sine', vol: v * 1.1 }); tone(o, t, hz(n) * 4, 0.16, { type: 'sine', vol: v * 0.3 }); },
  marimba: (o, t, n, _d, v) => { tone(o, t, hz(n), 0.28, { type: 'sine', vol: v * 1.25, attack: 0.002 }); tone(o, t, hz(n) * 3.9, 0.06, { type: 'sine', vol: v * 0.45, attack: 0.001 }); },
  brass: (o, t, n, d, v) => tone(o, t, hz(n), d + 0.06, { type: 'sawtooth', cut: 700, cutTo: 2600, q: 1.5, vol: v * 0.65, attack: 0.03, hold: true }),
};
const kick = (o: AudioNode, t: number, v = 0.5) => tone(o, t, 150, 0.14, { type: 'sine', to: 48, vol: v, attack: 0.002 });
const snare = (o: AudioNode, t: number, v = 0.12) => { noise(o, t, 0.11, 1800, v, { type: 'bandpass' }); tone(o, t, 210, 0.05, { vol: v * 0.7 }); };
const hat = (o: AudioNode, t: number, v = 0.05) => noise(o, t, 0.045, 7000, v);
const wood = (o: AudioNode, t: number, f = 900, v = 0.18) => tone(o, t, f, 0.06, { type: 'sine', to: f * 0.8, vol: v, attack: 0.001 });
const crash = (o: AudioNode, t: number, v = 0.2) => noise(o, t, 1.3, 4500, v);
/** Apito de êmbolo. */
const slide = (o: AudioNode, t: number, a: number, b: number, d: number, v = 0.26) => tone(o, t, a, d, { type: 'sine', to: b, vol: v, vib: 0.02, attack: 0.03, hold: true });
/** Trombone com surdina, o "uá-uá" da derrota. */
const wah = (o: AudioNode, t: number, n: number, d: number, down = 1) => tone(o, t, hz(n), d, { type: 'sawtooth', to: hz(n) * down, cut: 380, cutTo: 1500, q: 5, vol: 0.2, attack: 0.05, vib: d > 0.5 ? 0.02 : 0, hold: true });
const claps = (o: AudioNode, t: number, d: number, v = 0.1) => { for (let x = 0; x < d; x += 0.035) noise(o, t + x + Math.random() * 0.03, 0.03, 900 + Math.random() * 1300, v * Math.sin((Math.PI * (x + 0.1)) / (d + 0.2)) * (0.5 + Math.random() * 0.5), { type: 'bandpass', q: 1.5 }); };
const roll = (o: AudioNode, t: number, d: number) => { for (let x = 0; x < d; x += 0.045) snare(o, t + x, 0.03 + (0.09 * x) / d); };

// ---------- efeitos ----------

const SFX = {
  pop: (t: number) => tone(sfx, t, 320, 0.1, { to: 980, type: 'sine', vol: 0.5, attack: 0.002 }),
  ready: (t: number) => { PLAY.marimba(sfx, t, 72, 0, 0.3); PLAY.marimba(sfx, t + 0.08, 79, 0, 0.3); wood(sfx, t + 0.16, 1300, 0.2); },
  flip: (t: number) => { noise(sfx, t, 0.16, 900, 0.16, { type: 'bandpass', to: 3800, attack: 0.05 }); PLAY.piano(sfx, t + 0.12, 72, 0, 0.16); PLAY.piano(sfx, t + 0.12, 79, 0, 0.16); },
  good: (t: number) => { [76, 79, 84].forEach((n, i) => PLAY.marimba(sfx, t + i * 0.07, n, 0, 0.32)); hat(sfx, t + 0.21, 0.08); },
  bad: (t: number) => { wah(sfx, t, 55, 0.2); wah(sfx, t + 0.22, 51, 0.42, 0.9); },
  tick: (t: number) => wood(sfx, t, 1250, 0.4),
  tock: (t: number) => wood(sfx, t, 900, 0.4),
  count: (t: number) => { kick(sfx, t, 0.6); snare(sfx, t, 0.1); PLAY.brass(sfx, t, 67, 0.12, 0.16); },
  go: (t: number) => { crash(sfx, t, 0.22); [60, 64, 67, 72].forEach((n) => PLAY.brass(sfx, t, n, 0.4, 0.15)); kick(sfx, t); },
  boing: (t: number) => { for (let i = 0; i < 5; i++) tone(sfx, t + i * 0.075, 190 + i * 45, 0.1, { to: 340 + i * 30, type: 'triangle', vol: 0.3 / (1 + i * 0.5) }); },
  whoosh: (t: number) => noise(sfx, t, 0.35, 400, 0.6, { type: 'bandpass', to: 3000, attack: 0.15 }),
  bell: (t: number) => { for (let i = 0; i < 9; i++) { tone(sfx, t + i * 0.075, 1760, 0.16, { vol: 0.17 }); tone(sfx, t + i * 0.075, 2793, 0.1, { type: 'sine', vol: 0.12 }); } crash(sfx, t + 0.65, 0.12); },
  reel: (t: number) => { for (let i = 0; i < 26; i++) { const at = t + i * 0.06 + i * i * 0.0026; wood(sfx, at, i % 2 ? 1100 : 900, 0.14); PLAY.marimba(sfx, at, 60 + ((i * 7) % 12), 0, 0.08); } },
  drum: (t: number) => { roll(sfx, t, 0.75); crash(sfx, t + 0.8, 0.2); kick(sfx, t + 0.8); },
  sting: (t: number) => { [45, 51, 54, 57].forEach((n) => PLAY.brass(sfx, t, n, 0.75, 0.15)); PLAY.brass(sfx, t + 0.02, 69, 0.7, 0.07); kick(sfx, t, 0.7); crash(sfx, t, 0.12); },
  fanfare: (t: number) => {
    ([[67, 0, 0.1], [67, 0.13, 0.1], [67, 0.26, 0.1], [72, 0.39, 0.3], [67, 0.72, 0.12], [72, 0.87, 0.6]] as const).forEach(([n, d, l]) => [0, 4, n === 72 ? 7 : 5].forEach((x) => PLAY.brass(sfx, t + d, n + (x === 4 && n === 67 ? 5 : x), l, 0.13)));
    roll(sfx, t + 0.5, 0.35); crash(sfx, t + 0.87, 0.2); kick(sfx, t + 0.87);
  },
  cheer: (t: number) => { SFX.fanfare(t); claps(sfx, t + 0.9, 2.6, 0.2); slide(sfx, t + 1.2, 600, 1900, 0.35, 0.1); },
  /** Pedaço novo do boneco: corda esticando e "toc". */
  piece: (t: number) => { SFX.bad(t); slide(sfx, t + 0.05, 260, 420, 0.22, 0.1); wood(sfx, t + 0.66, 520, 0.3); },
  flyaway: (t: number) => { tone(sfx, t, 180, 0.12, { to: 70, vol: 0.4 }); slide(sfx, t + 0.35, 330, 1300, 1.9, 0.17); [0, 0.22, 0.44, 0.9].forEach((d, i) => wah(sfx, t + 2.35 + d - (i === 3 ? 0.24 : 0), 58 - i, i === 3 ? 0.9 : 0.2, i === 3 ? 0.86 : 1)); },
  stamp: (t: number) => { kick(sfx, t, 0.45); noise(sfx, t, 0.05, 700, 0.2, { type: 'bandpass' }); },
  scratch: (t: number) => noise(sfx, t, 0.09, 2300 + Math.random() * 1500, 0.22, { type: 'bandpass', q: 2, attack: 0.02 }),
  splash: (t: number) => { noise(sfx, t, 0.35, 2600, 0.45, { type: 'bandpass', to: 350 }); [0.06, 0.15, 0.23].forEach((d, i) => tone(sfx, t + d, 420 + i * 160, 0.09, { to: 900 + i * 200, type: 'sine', vol: 0.2 })); },
  zip: (t: number) => slide(sfx, t, 1300, 380, 0.16, 0.16),
  heart: (t: number) => { PLAY.vibes(sfx, t, 84, 0, 0.18); PLAY.vibes(sfx, t + 0.1, 91, 0, 0.18); },
  page: (t: number) => { noise(sfx, t, 0.22, 1500, 0.5, { type: 'bandpass', to: 5000, attack: 0.08 }); wood(sfx, t + 0.22, 700, 0.16); },
};
export type Sfx = keyof typeof SFX;
/** Quanto tempo a banda abaixa para o efeito aparecer. */
const LONG: Partial<Record<Sfx, number>> = { fanfare: 1.6, cheer: 3.4, flyaway: 3.8, sting: 1.1, bell: 1, drum: 1.1, reel: 3.2, piece: 0.7, go: 0.6 };
const last: Partial<Record<Sfx, number>> = {};

export function play(name: Sfx) {
  if (!live || mode === 'mudo' || live.state !== 'running') return;
  const t = live.currentTime + 0.01;
  // Oito celulares tocando ao mesmo tempo não podem virar uma metralhadora.
  if (t - (last[name] ?? -1) < 0.07) return;
  last[name] = t;
  cue(name, t);
}
export function cue(name: Sfx, t: number) {
  SFX[name](t);
  const d = LONG[name];
  if (!d) return;
  duck.gain.cancelScheduledValues(t);
  duck.gain.setTargetAtTime(0.25, t, 0.04);
  duck.gain.setTargetAtTime(1, t + d, 0.25);
}

/** Cada personagem chega com sua própria vinheta de três notas. */
export function hello(kind: AvatarId) {
  if (!live || mode === 'mudo' || live.state !== 'running') return;
  greet(kind, live.currentTime + 0.01);
}
export function greet(kind: AvatarId, t: number) {
  const i = AVATARS.indexOf(kind), lead = (['marimba', 'clarinet', 'brass', 'banjo', 'vibes', 'piano'] as Lead[])[i % 6];
  const base = 60 + [0, 5, 7, 2, 9, 4][(i * 5 + Math.floor(i / 6)) % 6], shape = [[0, 4, 7], [7, 4, 12], [0, 7, 12], [12, 7, 4]][i % 4];
  slide(sfx, t, 900, 260, 0.2, 0.12);
  kick(sfx, t + 0.22, 0.4);
  shape.forEach((x, k) => PLAY[lead](sfx, t + 0.3 + k * 0.1, base + x, 0.09, 0.26));
}

// ---------- banda ----------

/** Toca a colcheia `i` da música no instante `t`. */
export function beat(song: Song, all: Bar[], i: number, t: number, eighth: number) {
  const n = Math.floor(i / 8), bar = all[n % all.length], next = all[(n + 1) % all.length], s = i % 8, v = song.vol, c = bar.chord;
  const at = t + (s % 2 ? eighth * song.swing : 0), low = (x: number) => 36 + ((x % 12) + 12) % 12 + (x % 12 < 4 ? 12 : 0);
  const bass = (x: number, d = 0.26) => tone(band, at, hz(low(x)), d, { type: 'triangle', cut: 900, cutTo: 300, vol: 0.42 * v });
  if (song.bass === 'stride') { if (s === 0) bass(c[0]); if (s === 4) bass(c[2]); }
  else if (song.bass === 'walk') { if (s % 2 === 0) bass(s === 0 ? c[0] : s === 2 ? c[1] : s === 4 ? c[2] : next.chord[0] - 1, 0.2); }
  else if (s === 0 || s === 3) bass(c[0], 0.18); else if (s === 6) bass(c[2] + (n % 2), 0.18);
  // Acompanhamento nos contratempos, com as notas na região do meio.
  if (s === 2 || s === 6) for (const x of c.slice(0, 3)) tone(band, at, hz(55 + ((x - 55) % 12 + 12) % 12), 0.1, { type: 'sawtooth', cut: 1500, cutTo: 500, vol: 0.055 * v });
  const m = bar.tune[s];
  if (m) {
    let len = 1;
    while (len < 3 && s + len < 8 && !bar.tune[s + len]) len++;
    PLAY[bar.lead](band, at, m, len * eighth * 0.8, 0.2 * v);
  }
  const d = song.drums[n % song.drums.length][s];
  if (d === 'k') kick(band, at, 0.34 * v); else if (d === 's') snare(band, at, 0.11 * v); else if (d === 'h') hat(band, at, 0.05 * v);
  else if (d === 'w') wood(band, at, 1050, 0.14 * v); else if (d === 'W') wood(band, at, 640, 0.2 * v);
}

let timer: ReturnType<typeof setInterval> | undefined;
let now: SongId | null = null;
let rush = 1;

/** Reta final: a banda acelera. */
export function hurry(on: boolean) { rush = on ? 0.8 : 1; }

export function music(id: SongId | null) {
  if (id === now && (timer || !id)) return;
  clearInterval(timer);
  timer = undefined;
  now = id;
  rush = 1;
  if (!id || !live) return;
  const song: Song = SONGS[id], all = bars(song);
  let i = 0, next = live.currentTime + 0.25;
  timer = setInterval(() => {
    if (!live) return;
    // Aba em segundo plano atrasa o relógio: não toca as notas acumuladas.
    if (next < live.currentTime - 0.2) next = live.currentTime + 0.05;
    while (next < live.currentTime + 0.35) {
      const e = song.eighth * rush;
      if (mode === 'tudo') beat(song, all, i, next, e);
      next += e;
      i++;
    }
  }, 120);
}
