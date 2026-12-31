# Fuzuê: hub de jogos de sala

A TV mostra a sala; cada pessoa joga pelo próprio celular. Até 8 jogadores, sem instalar nada e sem cadastro.

| Jogo | Mínimo | Como é |
|---|---|---|
| Forca | 2 | Uma letra por vez, e um chute da palavra inteira por rodada |
| Stop | 2 | Seis categorias, botão STOP e julgamento pela turma |
| Rabisco | 2 | Um desenha no celular, os outros adivinham olhando a TV |
| Impostor | 3 | Todos sabem a palavra, menos um |

## Publicar na Cloudflare pelo Git

1. No painel da Cloudflare: **Workers & Pages → Create → Import a repository** e escolha este repositório.
2. Preencha:
   - **Project name:** `hub-de-jogos` (precisa ser igual ao `name` do `wrangler.jsonc`)
   - **Production branch:** a branch que contém esta pasta
   - **Root directory:** `hub-de-jogos` (deixe vazio se a pasta virar um repositório próprio)
   - **Build command:** `npm run build`
   - **Deploy command:** `npx wrangler deploy`
3. Cada push nessa branch publica uma nova versão. Não há segredo nem variável para configurar.

Um deploy derruba as conexões por instantes; TV e celulares reconectam e a partida continua.

## Jogar

1. Abra `https://<seu-endereço>/tv` na TV e clique em **Abrir a sala**.
2. Cada um aponta a câmera para o QR Code.
3. Quem entrou primeiro é o anfitrião e escolhe o jogo no celular.

TV lenta? Use **Efeitos: leves** na tela da sala. Se o navegador da TV for antigo demais, ligue um notebook por HDMI ou espelhe a tela.

## Desenvolver

```bash
npm install
npm run dev        # http://localhost:8787 (e o IP da máquina, para testar com o celular)
npm test           # regras dos jogos
npm run test:e2e   # 1 TV + 8 celulares; exige `npm run dev` rodando e Playwright
npm run check      # tipos + testes + build + simulação de deploy
```

## Onde mexer

| Quero… | Arquivo |
|---|---|
| Mudar palavras, desenhos ou categorias do Stop | `src/server/content.ts` |
| Mudar tempos e pontos | constantes no topo de `src/server/games/*.ts` |
| Mudar nomes, textos e nº de rodadas | `GAMES` em `src/shared/types.ts` |
| Mudar personagens e cenários | `src/client/ui/Mascot.tsx` e `Scene.tsx` |

**Novo jogo:** implemente `Game` (`src/server/game.ts`), registre em `REGISTRY` (`src/server/room.ts`) e em `GAMES`, e crie as telas da TV e do celular. Os testes de caos passam a cobri-lo sozinhos.

## Como funciona

- Cada sala é um Durable Object que guarda o estado e fala por WebSocket. O servidor decide tudo; segredos (palavra, papel, respostas) só vão para quem pode vê-los.
- Toda fase tem prazo, controlado por alarme: a partida anda mesmo se alguém sumir.
- Salas paradas por 3 horas são apagadas. São guardados só apelido, personagem e pontos.
- Limites: 8 jogadores por sala, criação de salas e conexões limitadas por IP, tamanho e ritmo de mensagens controlados.

Fontes Chango, Grandstander e Oleo Script (licença OFL). Personagens, cenários, música e sons são originais.
