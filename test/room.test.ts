import { describe, expect, it } from 'vitest';
import { DRAW_THEMES, WORDS } from '../src/server/content';
import { Room } from '../src/server/room';
import { isClose, norm, sameWord } from '../src/shared/text';
import { AVATARS, GAME_IDS, GAMES, THEMES, type GameAction, type GameId, type RoomView } from '../src/shared/types';

function rand(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function setup(n: number, seed = 1) {
  const clock = { now: 1_000_000 };
  let uid = 0;
  const room = new Room(Room.fresh('BCDF', clock.now), () => clock.now, rand(seed), () => `id${String(uid++).padStart(6, '0')}`);
  const ids = Array.from({ length: n }, (_, i) => {
    const p = room.join(`J${i}`, AVATARS[i]);
    if (typeof p === 'string') throw new Error(p);
    return p.id;
  });
  const act = (pid: string, a: GameAction) => room.handle(pid, { t: 'act', act: a });
  const start = (gameId: GameId, rounds = GAMES[gameId].rounds.default) => {
    room.handle(ids[0], { t: 'pick', gameId, rounds });
    return room.handle(ids[0], { t: 'start' });
  };
  const expire = () => { clock.now = room.s.wakeAt!; expect(room.tick()).toBe(true); };
  const score = (pid: string) => room.s.players.find((p) => p.id === pid)!.score;
  const g = () => room.s.game as any;
  return { room, ids, clock, act, start, expire, score, g };
}

const view = <T extends GameId>(r: Room, id: T, who: string | null) => r.view(who).game as Extract<NonNullable<RoomView['game']>, { id: T }>;

describe('texto', () => {
  it('ignora acento, artigo, hífen e caixa', () => {
    expect(norm('  Pão-de  QUEIJO ')).toBe('pao de queijo');
    expect(sameWord('o Guarda chuva', 'guarda-chuva')).toBe(true);
    expect(sameWord('', '')).toBe(false);
    expect(isClose('girafs', 'girafa')).toBe(true);
    expect(isClose('gato', 'girafa')).toBe(false);
  });
});

describe('sala', () => {
  it('aceita 8, recusa o 9º, nomes e personagens repetidos', () => {
    const { room } = setup(7);
    expect(room.join('J0', AVATARS[7])).toMatch(/já está/);
    expect(room.join('novo', AVATARS[0])).toMatch(/personagem/);
    expect(room.join('   ', AVATARS[7])).toMatch(/apelido/);
    expect(typeof room.join('J7', AVATARS[7])).toBe('object');
    expect(room.join('J8', AVATARS[8])).toMatch(/cheia/);
  });

  it('todos prontos: conta e começa sozinho; quem chega ou desiste cancela', () => {
    const { room, ids: [a, b], clock } = setup(2);
    const ready = (id: string, on = true) => room.handle(id, { t: 'ready', on });
    ready(a);
    expect(room.view(null).startsAt).toBeNull();
    ready(b);
    expect(room.view(null).startsAt).toBe(clock.now + 4000);
    ready(b, false);
    expect(room.view(null).startsAt).toBeNull();
    ready(b);
    const c = room.join('Novo', AVATARS[9]);
    expect(room.view(null).startsAt).toBeNull();
    ready((c as { id: string }).id);
    clock.now += 4000;
    expect(room.tick()).toBe(true);
    expect(room.s.phase).toBe('playing');
    expect(room.s.players.every((p) => !p.ready)).toBe(true);
  });

  it('trocar de jogo desfaz os prontos', () => {
    const { room, ids: [a, b] } = setup(2);
    room.handle(b, { t: 'ready', on: true });
    room.command({ t: 'pick', gameId: 'stop', rounds: 3 });
    expect(room.s.players[1].ready).toBe(false);
    room.handle(a, { t: 'ready', on: true });
    expect(room.view(null).startsAt).toBeNull();
  });

  it('anfitrião passa adiante ao cair e retoma ao voltar', () => {
    const { room, ids } = setup(3);
    room.setOnline(ids[0], false);
    expect(room.hostId).toBe(ids[1]);
    room.setOnline(ids[0], true);
    expect(room.hostId).toBe(ids[0]);
  });

  it('só o anfitrião manda, e cada jogo exige seu mínimo', () => {
    const { room, ids, start } = setup(2);
    room.handle(ids[1], { t: 'start' });
    expect(room.s.phase).toBe('lobby');
    expect(start('impostor').toast?.text).toMatch(/pelo menos 3/);
    expect(room.s.phase).toBe('lobby');
  });

  it('nunca expõe o token de ninguém', () => {
    const { room, ids } = setup(3);
    for (const p of room.s.players) for (const v of [null, ...ids]) expect(JSON.stringify(room.view(v))).not.toContain(p.token);
  });
});

describe('forca', () => {
  it('pontua letras, bloqueia fora da vez e fecha com chute', () => {
    const { room, start, act, g, score, ids } = setup(2);
    start('forca');
    Object.assign(g(), { word: 'Pão de mel' });
    const a = g().turn, b = ids.find((i) => i !== a)!;
    expect(act(b, { a: 'letter', l: 'E' })).toEqual({});
    act(a, { a: 'letter', l: 'e' });
    expect(score(a)).toBe(20);
    expect(view(room, 'forca', null).cells.map((c) => c.ch ?? '_').join('')).toBe('___ _E _E_');
    act(b, { a: 'letter', l: 'Z' });
    expect(g().errors).toBe(1);
    act(b, { a: 'solve', text: 'pao de mel' });
    expect(g().phase).toBe('end');
    expect(score(b)).toBe(40 + 6 * 10); // P A O D M L
  });

  it('um chute errado gasta a única chance', () => {
    const { room, start, act, g, ids } = setup(2);
    start('forca');
    act(ids[0], { a: 'solve', text: 'nada a ver' });
    expect(view(room, 'forca', ids[0]).canSolve).toBe(false);
    expect(act(ids[0], { a: 'solve', text: g().word })).toEqual({});
  });

  it('todos parados: sete tempos esgotados encerram a rodada', () => {
    const { start, expire, g } = setup(3);
    start('forca');
    for (let i = 0; i < 7; i++) expire();
    expect(g().phase).toBe('end');
    expect(g().solved).toBe(false);
  });
});

describe('stop', () => {
  const fill = (l: string, x: string) => Array.from({ length: 6 }, (_, i) => `${l}${x}${i}`);

  it('só aceita STOP completo e dá pontos por única, repetida e contestada', () => {
    const { room, ids: [a, b, c], start, act, expire, g, score } = setup(3);
    start('stop', 2);
    expire();
    const l = g().letter;
    expect(act(a, { a: 'stop', answers: [l + 'x'] }).toast).toBeTruthy();
    expect(g().stoppedBy).toBeNull();
    const base = fill(l, 'a');
    act(b, { a: 'draft', answers: [base[0], '', '', '', '', ''] });
    act(c, { a: 'draft', answers: [l + 'outra', '', '', '', '', ''] });
    act(a, { a: 'stop', answers: base });
    expect(g().stoppedBy).toBe(a);
    expire();
    const pts = () => Object.fromEntries(view(room, 'stop', null).review!.answers.map((r) => [r.pid, r.points]));
    expect(pts()).toEqual({ [a]: 5, [b]: 5, [c]: 10 });
    act(a, { a: 'challenge', pid: c, cat: 0 });
    expect(pts()[c]).toBe(10); // um de dois não basta
    act(b, { a: 'challenge', pid: c, cat: 0 });
    expect(pts()[c]).toBe(0);
    act(a, { a: 'challenge', pid: c, cat: 3 }); // toque atrasado de outra categoria
    expect(pts()[c]).toBe(0);
    for (const p of [a, b, c]) act(p, { a: 'ready' });
    expect(score(a)).toBe(5);
    expect(g().cat).toBe(1);
    expect(pts()[a]).toBe(15); // só ela respondeu
  });

  it('não mostra respostas alheias durante a escrita', () => {
    const { room, ids: [a, b], start, act, expire, g } = setup(2);
    start('stop');
    expire();
    act(a, { a: 'draft', answers: [g().letter + 'segredo'] });
    for (const v of [null, b]) expect(JSON.stringify(room.view(v))).not.toContain('segredo');
    expect(JSON.stringify(room.view(a))).toContain('segredo');
  });
});

describe('rabisco', () => {
  it('esconde a palavra, pontua quem acerta e valida traços', () => {
    const { room, ids, start, act, g, score } = setup(3);
    start('rabisco');
    const d = g().drawer, [x, y] = ids.filter((i) => i !== d);
    expect(act(d, { a: 'choose', i: 'length' as never })).toEqual({});
    act(d, { a: 'choose', i: 0 });
    const word = g().word;
    for (const v of [null, x, y]) expect(view(room, 'rabisco', v).word).toBeNull();
    expect(act(x, { a: 'draw', op: { op: 'start', c: 0, w: 0, p: [1, 1] } })).toEqual({});
    expect(act(d, { a: 'draw', op: { op: 'start', c: 99, w: 0, p: [1, 1] } })).toEqual({});
    expect(act(d, { a: 'draw', op: { op: 'start', c: 1, w: 1, p: [-5, 9999] } }).draw?.op).toEqual({ op: 'start', c: 1, w: 1, p: [0, 600] });
    act(d, { a: 'draw', op: { op: 'pts', p: [10, 10, 20, 20] } });
    const shape = (k: number, p: number[]) => act(d, { a: 'draw', op: { op: 'start', c: 1, w: 1, k, p } }).draw?.op;
    expect(shape(2, [1, 1, 50, 50])).toEqual({ op: 'start', c: 1, w: 1, k: 2, p: [1, 1, 50, 50] });
    expect(act(d, { a: 'draw', op: { op: 'pts', p: [9, 9] } })).toEqual({});
    for (const [k, p] of [[2, [1, 1]], [6, [1, 1, 2, 2]], [7, [1, 1]], [-1, [1, 1]], [1.5, [1, 1]]] as const) expect(shape(k, [...p])).toBeUndefined();
    for (let i = 0; i < 40; i++) expect(shape(6, [i, i])).toBeDefined();
    expect(shape(6, [1, 1])).toBeUndefined();
    expect(room.drawing(null)!.strokes[0].p).toHaveLength(6);
    act(x, { a: 'guess', text: word });
    expect(score(x)).toBe(100);
    expect(view(room, 'rabisco', x).word).toBe(word);
    expect(view(room, 'rabisco', y).word).toBeNull();
    act(y, { a: 'guess', text: word });
    expect(g().phase).toBe('end');
    expect(score(d)).toBe(100);
  });

  it('cada um desenha uma vez por volta', () => {
    const { room, start, g, expire, ids } = setup(4);
    start('rabisco', 1);
    const seen = new Set<string>();
    for (let i = 0; i < 100 && room.s.phase === 'playing'; i++) { seen.add(g().drawer); expire(); }
    expect(room.s.phase).toBe('podium');
    expect([...seen].sort()).toEqual([...ids].sort());
  });
});

describe('impostor', () => {
  it('só o impostor fica sem a palavra, e a TV nunca sabe', () => {
    const { room, ids, start, g, act } = setup(5);
    start('impostor');
    const { word, impostor } = g();
    for (const id of ids) {
      const v = view(room, 'impostor', id);
      expect(v.word).toBe(id === impostor ? null : word);
      expect(v.role).toBe(id === impostor ? 'impostor' : 'crew');
    }
    const tv = JSON.stringify(room.view(null).game);
    expect(tv).not.toContain(word);
    expect(tv).not.toContain(impostor + '","role');
    expect(view(room, 'impostor', null).result).toBeNull();
    for (const id of ids) act(id, { a: 'ready' });
    const v = view(room, 'impostor', null);
    expect(v.phase).toBe('clues');
    expect(v.turn).not.toBe(impostor);
    expect(act(v.turn!, { a: 'clue', text: `é ${word}` }).toast).toBeTruthy();
  });

  it('pego e errou: turma pontua; pego e acertou: impostor rouba', () => {
    for (const steal of [false, true]) {
      const { ids, start, g, act, expire, score } = setup(4);
      start('impostor');
      while (g().phase !== 'vote') expire();
      const imp = g().impostor, crew = ids.filter((i) => i !== imp);
      for (const c of crew) act(c, { a: 'vote', pid: imp });
      act(imp, { a: 'vote', pid: crew[0] });
      expect(g().phase).toBe('guess');
      const right = g().options.indexOf(g().word);
      act(imp, { a: 'choose', i: steal ? right : (right + 1) % 8 });
      expect(score(imp)).toBe(steal ? 60 : 0);
      expect(score(crew[0])).toBe(steal ? 50 : 80);
    }
  });

  it('empate salva o impostor', () => {
    const { ids, start, g, act, expire, score } = setup(4);
    start('impostor');
    while (g().phase !== 'vote') expire();
    const imp = g().impostor, [a, b, c] = ids.filter((i) => i !== imp);
    act(a, { a: 'vote', pid: imp }); act(b, { a: 'vote', pid: imp });
    act(c, { a: 'vote', pid: a }); act(imp, { a: 'vote', pid: a });
    expect(g().phase).toBe('end');
    expect(score(imp)).toBe(100);
  });
});

describe('sem fio', () => {
  it('cada caderno passa por pessoas diferentes e a TV só vê no fim', () => {
    for (const n of [3, 5, 8]) {
      const { room, ids, start, act, g, expire, score } = setup(n);
      start('telefone');
      ids.forEach((id, i) => act(id, { a: 'write', text: `segredo${i}` }));
      expect(g().phase).toBe('draw');
      expect(JSON.stringify(room.view(null))).not.toContain('segredo');
      expect(room.drawing(null)).toBeNull();
      const prompts = ids.map((id, i) => {
        const p = view(room, 'telefone', id).task!.prompt!;
        expect(p).not.toBe(`segredo${i}`);
        act(id, { a: 'draw', op: { op: 'start', c: i, w: 0, p: [i, i] } });
        return p;
      });
      expect(new Set(prompts).size).toBe(n);
      ids.forEach((id) => act(id, { a: 'ready' }));
      expect(g().phase).toBe('guess');
      // Recebe o desenho de outra pessoa, nunca o próprio.
      ids.forEach((id, i) => expect(room.drawing(id)!.strokes[0].c).not.toBe(i));
      while (g().phase !== 'show') expire();
      for (const b of g().books) expect(new Set(b.map((e: any) => e.pid)).size).toBe(b.length);
      const sh = view(room, 'telefone', null).show!, author = sh.pages[0].pid, fan = ids.find((i) => i !== author)!;
      act(author, { a: 'like', id: sh.id });
      act(fan, { a: 'like', id: sh.id });
      act(fan, { a: 'like', id: sh.id });
      expect(score(author)).toBe(10);
    }
  });
});

it('dedo duro premia quem votou com a maioria', () => {
  const { ids: [a, b, c], start, act, score, g } = setup(3);
  start('dedo');
  act(a, { a: 'vote', pid: c }); act(b, { a: 'vote', pid: c }); act(c, { a: 'vote', pid: a });
  expect(g().phase).toBe('end');
  expect([a, b, c].map(score)).toEqual([20, 20, 10]);
});

it('o tema escolhido vale para todos os desenhos', () => {
  const { room, ids, expire, g } = setup(4);
  room.command({ t: 'pick', gameId: 'rabisco', rounds: 2, theme: 'Animais' });
  room.handle(ids[0], { t: 'start' });
  while (room.s.phase === 'playing') {
    expect(view(room, 'rabisco', null).theme).toBe('Animais');
    for (const o of g().options) expect(DRAW_THEMES.Animais).toContain(o);
    expire();
  }
  expect(Object.keys(DRAW_THEMES).sort()).toEqual(THEMES.slice(1).sort());
});

it('toda categoria tem palavras suficientes e sem repetição', () => {
  const all = Object.values(WORDS).flat().map(norm);
  expect(new Set(all).size).toBe(all.length);
  for (const list of Object.values(WORDS)) expect(list.length).toBeGreaterThanOrEqual(8);
});

describe.each(GAME_IDS)('caos em %s', (gameId) => {
  it('termina sempre, com quedas, saídas e mensagens absurdas', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const n = 3 + (seed % 6), t = setup(n, seed), r = rand(seed * 77);
      const { room } = t;
      t.start(gameId);
      const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
      const junk = [undefined, null, -1, 'length', '__proto__', {}, [], NaN, 'Ç', 'x'.repeat(500), 0, 1, 2];
      let steps = 0;
      while (room.s.phase === 'playing') {
        if (++steps > 20_000) throw new Error(`não terminou: seed ${seed}`);
        const pid = pick(room.s.players).id, k = r();
        if (k < 0.02 && room.s.players.length > 1) room.remove(pid);
        else if (k < 0.08) room.setOnline(pid, false);
        else if (k < 0.16) room.setOnline(pid, true);
        else if (k < 0.2) t.expire();
        else {
          const a = pick(['letter', 'solve', 'draft', 'stop', 'challenge', 'ready', 'choose', 'draw', 'guess', 'clue', 'vote', 'write', 'like', 'next', 'zzz']);
          const j = () => pick([...junk, pid, pick(room.s.players).id, 'ABCDEFGHIJ'[Math.floor(r() * 10)]] as unknown[]);
          room.handle(pid, { t: 'act', act: { a, l: j(), text: j(), answers: j(), pid: j(), cat: j(), i: j(), op: pick([j(), { op: 'start', c: j(), w: j(), p: [1, 2] }, { op: 'pts', p: j() }]) } as never });
        }
        // O estado precisa sobreviver à gravação, e toda fase precisa de prazo.
        if (room.s.phase === 'playing') expect(room.s.wakeAt).not.toBeNull();
        for (const v of [null, ...room.s.players.map((p) => p.id)]) { JSON.stringify(room.view(v)); room.drawing(v); }
      }
      expect(['podium', 'lobby']).toContain(room.s.phase);
      for (const p of room.s.players) expect(Number.isFinite(p.score)).toBe(true);
    }
  }, 60_000);
});
