import type { RoomDO } from './room-do';
export { RoomDO } from './room-do';

export interface Env {
  ROOMS: DurableObjectNamespace<RoomDO>;
  ASSETS: Fetcher;
  CREATE_LIMIT?: RateLimit;
  JOIN_LIMIT?: RateLimit;
}

// Só consoantes fáceis de distinguir: evita formar palavras e confundir letras.
const LETTERS = 'BCDFGHJKLMNPRSTVXZ';

function newCode(): string {
  const out: string[] = [];
  while (out.length < 4) {
    for (const b of crypto.getRandomValues(new Uint8Array(8))) {
      if (b < 252 && out.length < 4) out.push(LETTERS[b % LETTERS.length]);
    }
  }
  return out.join('');
}

const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { 'cache-control': 'no-store' } });

export default {
  async fetch(req, env): Promise<Response> {
    const url = new URL(req.url);
    const ip = req.headers.get('cf-connecting-ip') ?? 'local';
    const origin = req.headers.get('origin');
    // Impede que outro site abra salas ou conexões em nome do visitante.
    if (origin && new URL(origin).host !== url.host) return json({ error: 'origem recusada' }, 403);

    if (url.pathname === '/api/rooms' && req.method === 'POST') {
      if (env.CREATE_LIMIT && !(await env.CREATE_LIMIT.limit({ key: ip })).success) return json({ error: 'Muitas salas em pouco tempo. Espere um minuto.' }, 429);
      for (let i = 0; i < 8; i++) {
        const code = newCode();
        if (await env.ROOMS.getByName(code).create(code)) return json({ code });
      }
      return json({ error: 'Não consegui abrir a sala. Tente de novo.' }, 503);
    }

    const m = /^\/api\/rooms\/([A-Z]{4})(\/ws)?$/.exec(url.pathname);
    if (m) {
      if (env.JOIN_LIMIT && !(await env.JOIN_LIMIT.limit({ key: ip })).success) return json({ error: 'Muitas tentativas. Espere um minuto.' }, 429);
      const room = env.ROOMS.getByName(m[1]);
      if (!m[2]) return json({ exists: await room.exists() });
      if (req.headers.get('upgrade') !== 'websocket') return json({ error: 'esperava websocket' }, 426);
      return room.fetch(req);
    }
    return json({ error: 'não encontrado' }, 404);
  },
} satisfies ExportedHandler<Env>;
