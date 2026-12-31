// Contrato entre servidor, TV e celulares.

export const AVATARS = ['tomate', 'abacaxi', 'cacto', 'nuvem', 'cogumelo', 'radio', 'estrela', 'flor',
  'controle', 'cartucho', 'dado', 'fantasma', 'robo', 'cavaleiro', 'mago', 'monstrinho'] as const;
export type AvatarId = (typeof AVATARS)[number];

export const GAME_IDS = ['forca', 'stop', 'rabisco', 'impostor', 'telefone', 'dedo'] as const;
export type GameId = (typeof GAME_IDS)[number];

export const MAX_PLAYERS = 8;
export const NAME_MAX = 12;

/** Temas do Rabisco; o primeiro sorteia um tema por desenho. */
export const THEMES = ['Misturado', 'Animais', 'Objetos', 'Frutas e comidas', 'Natureza', 'Lugares e transportes', 'Brinquedos e esportes', 'Fantasia', 'Corpo e roupas'];

export interface GameMeta {
  id: GameId;
  name: string;
  tagline: string;
  how: string[];
  min: number;
  rounds: { options: number[]; default: number; label: string };
}

export const GAMES: Record<GameId, GameMeta> = {
  forca: {
    id: 'forca', name: 'Forca', tagline: 'Uma letra de cada vez', min: 2,
    how: ['Na sua vez, escolha uma letra.', 'Cada erro monta um pedaço da pessoa.', 'Completou? Os balões levam ela embora!'],
    rounds: { options: [3, 5, 8], default: 5, label: 'palavras' },
  },
  stop: {
    id: 'stop', name: 'Stop', tagline: 'Escreva antes que gritem', min: 2,
    how: ['Sai uma letra: preencha as categorias.', 'Completou tudo? Aperte STOP!', 'Depois a turma julga as respostas.'],
    rounds: { options: [2, 3, 5], default: 3, label: 'letras' },
  },
  rabisco: {
    id: 'rabisco', name: 'Rabisco', tagline: 'Desenhe mal, adivinhe bem', min: 2,
    how: ['Um desenha no celular e aparece na TV.', 'Os outros chutam o que é.', 'Quem acerta antes ganha mais.'],
    rounds: { options: [1, 2, 3], default: 1, label: 'voltas' },
  },
  impostor: {
    id: 'impostor', name: 'Impostor', tagline: 'Alguém aqui não sabe de nada', min: 3,
    how: ['Todos recebem a palavra, menos o impostor.', 'Cada um dá uma pista, sem entregar demais.', 'Debatam e votem em quem está fingindo.'],
    rounds: { options: [2, 3, 5], default: 3, label: 'rodadas' },
  },
  telefone: {
    id: 'telefone', name: 'Sem Fio', tagline: 'O telefone sem fio desenhado', min: 3,
    how: ['Escreva uma frase maluca.', 'O próximo desenha, o outro adivinha…', 'No fim, a TV mostra a confusão toda.'],
    rounds: { options: [1, 2, 3], default: 1, label: 'rodadas' },
  },
  dedo: {
    id: 'dedo', name: 'Dedo Duro', tagline: 'Quem aqui faria isso?', min: 3,
    how: ['Aparece uma situação na TV.', 'Aponte quem é mais provável.', 'Votou com a maioria? Pontos!'],
    rounds: { options: [5, 8, 12], default: 8, label: 'perguntas' },
  },
};

export interface PublicPlayer {
  id: string;
  name: string;
  avatar: AvatarId;
  score: number;
  stars: number;
  online: boolean;
  ready: boolean;
}

export interface ForcaView {
  id: 'forca';
  phase: 'turn' | 'end';
  round: number; rounds: number;
  category: string;
  /** null = letra ainda escondida */
  cells: { ch: string | null; missed?: boolean }[];
  used: { l: string; ok: boolean }[];
  errors: number; maxErrors: number;
  turn: string | null;
  endsAt: number;
  solved: boolean;
  canSolve: boolean;
  last: { seq: number; pid: string; kind: 'letter' | 'solve' | 'timeout'; text: string; ok: boolean; gain: number } | null;
}

export interface StopView {
  id: 'stop';
  phase: 'draw' | 'write' | 'review' | 'end';
  round: number; rounds: number;
  letter: string;
  cats: string[];
  endsAt: number;
  stoppedBy: string | null;
  /** Quantas categorias cada um já preencheu. */
  filled: Record<string, number>;
  /** Só as próprias respostas durante a escrita. */
  mine: string[] | null;
  review: {
    cat: number;
    ready: string[];
    answers: { pid: string; text: string; auto: boolean; votes: number; votedByMe: boolean; points: number }[];
  } | null;
  gains: Record<string, number>;
}

/** Tipo do traço; ausente = traço livre. Formas têm dois pontos (cantos) e o balde, um. */
export const SHAPE = { line: 1, rect: 2, rectFill: 3, oval: 4, ovalFill: 5, fill: 6 } as const;
export interface Stroke { c: number; w: number; p: number[]; k?: number }
export type DrawOp =
  | { op: 'start'; c: number; w: number; p: number[]; k?: number }
  | { op: 'pts'; p: number[] }
  | { op: 'undo' }
  | { op: 'clear' };

export interface RabiscoView {
  id: 'rabisco';
  phase: 'choose' | 'draw' | 'end';
  round: number; rounds: number;
  drawer: string;
  drawId: number;
  theme: string;
  options: string[] | null;
  word: string | null;
  mask: (string | null)[];
  endsAt: number;
  correct: { pid: string; gain: number }[];
  feed: { seq: number; pid: string; text: string; ok: boolean }[];
  drawerGain: number;
}

export interface ImpostorView {
  id: 'impostor';
  phase: 'reveal' | 'clues' | 'debate' | 'vote' | 'guess' | 'end';
  round: number; rounds: number;
  category: string;
  endsAt: number;
  playing: string[];
  role: 'impostor' | 'crew' | null;
  word: string | null;
  ready: string[];
  turn: string | null;
  clues: { pid: string; text: string }[];
  voted: string[];
  myVote: string | null;
  options: string[] | null;
  result: {
    impostor: string; word: string; caught: boolean; guess: string | null; stole: boolean;
    votes: { from: string; to: string }[]; gains: Record<string, number>;
  } | null;
}

export interface TelefoneView {
  id: 'telefone';
  phase: 'write' | 'draw' | 'guess' | 'show';
  round: number; rounds: number;
  endsAt: number;
  step: number; steps: number;
  ready: string[];
  plays: boolean;
  task: { prompt: string | null; drawId: number } | null;
  show: {
    id: number; book: number; books: number; owner: string;
    /** Páginas já reveladas; `text` null é desenho. */
    pages: { pid: string; text: string | null; likes: number }[];
    drawId: number | null;
    liked: boolean;
  } | null;
}

export interface DedoView {
  id: 'dedo';
  phase: 'vote' | 'end';
  round: number; rounds: number;
  endsAt: number;
  question: string;
  voted: string[];
  myVote: string | null;
  result: { votes: { from: string; to: string }[]; winners: string[]; gains: Record<string, number> } | null;
}

export type GameView = ForcaView | StopView | RabiscoView | ImpostorView | TelefoneView | DedoView;

export interface RoomView {
  code: string;
  phase: 'lobby' | 'playing' | 'podium';
  players: PublicPlayer[];
  hostId: string | null;
  gameId: GameId;
  rounds: number;
  theme: string;
  me: string | null;
  now: number;
  /** Todos prontos: instante em que a partida começa sozinha. */
  startsAt: number | null;
  game: GameView | null;
  podium: { pid: string; score: number; place: number; stars: number }[] | null;
}

/** Ações de jogo; cada módulo valida as suas. */
export type GameAction =
  | { a: 'letter'; l: string }
  | { a: 'solve'; text: string }
  | { a: 'draft'; answers: string[] }
  | { a: 'stop'; answers: string[] }
  | { a: 'challenge'; pid: string; cat: number }
  | { a: 'ready' }
  | { a: 'choose'; i: number }
  | { a: 'draw'; op: DrawOp }
  | { a: 'guess'; text: string }
  | { a: 'clue'; text: string }
  | { a: 'vote'; pid: string }
  | { a: 'write'; text: string }
  | { a: 'like'; id: number }
  | { a: 'next' };

export type ClientMsg =
  | { t: 'hello'; role: 'tv' }
  | { t: 'hello'; role: 'player'; token?: string }
  | { t: 'join'; name: string; avatar: AvatarId }
  | { t: 'leave' }
  | { t: 'kick'; pid: string }
  | { t: 'pick'; gameId: GameId; rounds: number; theme?: string }
  | { t: 'ready'; on: boolean }
  | { t: 'start' }
  | { t: 'quit' }
  | { t: 'lobby' }
  | { t: 'act'; act: GameAction };

export type ServerMsg =
  | { t: 'state'; room: RoomView }
  | { t: 'need-join'; taken: AvatarId[]; full: boolean }
  | { t: 'welcome'; id: string; token: string }
  | { t: 'toast'; text: string; good?: boolean }
  | { t: 'drawing'; drawId: number; strokes: Stroke[] }
  | { t: 'draw'; drawId: number; op: DrawOp }
  | { t: 'gone'; reason: string };

/** Códigos de fechamento em que o cliente não deve reconectar. */
export const CLOSE = { replaced: 4001, noRoom: 4004, kicked: 4005, abuse: 4008 } as const;

export const DRAW_COLORS = [
  '#1d1512', '#7b746c', '#fffdf4', '#d8352a', '#8e1f1a', '#ec8fa0', '#ee7b30', '#f0b429', '#f9e08a',
  '#7aa63c', '#2f6b3a', '#2a9d8f', '#8fcbe0', '#3f7fbf', '#28407e', '#7d5ba6', '#8a5a3b', '#f3c79b',
];
/** Cor do papel em DRAW_COLORS: é também o que a borracha pinta. */
export const PAPER = 2;
export const DRAW_WIDTHS = [5, 12, 26, 56];
/** O balde é a operação mais cara de redesenhar numa TV antiga. */
export const MAX_FILLS = 40;
/** Coordenadas do desenho: inteiros de 0 a DRAW_W x DRAW_H. */
export const DRAW_W = 1000;
export const DRAW_H = 600;
