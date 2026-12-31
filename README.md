# Fuzuê: hub de jogos de sala

A TV mostra a sala; cada pessoa joga pelo próprio celular. Até 8 jogadores, sem instalar nada e sem cadastro.

| Jogo | Mínimo | Como é |
|---|---|---|
| Forca | 2 | Uma letra por vez; cada erro monta a pessoa e, completa, os balões a levam embora |
| Stop | 2 | Seis categorias, botão STOP e julgamento pela turma |
| Rabisco | 2 | Um desenha no celular (na horizontal), com lápis, borracha, balde, formas e conta-gotas; os outros adivinham olhando a TV. Tem temas: animais, objetos, frutas… |
| Impostor | 3 | Todos sabem a palavra, menos um |
| Sem Fio | 3 | Telefone sem fio desenhado: frase, desenho, palpite… e a TV revela tudo |
| Dedo Duro | 3 | “Quem é mais provável de…”: a turma vota em alguém |

## Publicar na Cloudflare pelo Git

1. No painel da Cloudflare: **Workers & Pages → Create → Import a repository** e escolha este repositório.
2. Preencha:
   - **Project name:** `fuzuepartygame` (precisa ser igual ao `name` do `wrangler.jsonc`)
   - **Production branch:** a branch com este código
   - **Root directory:** vazio
   - **Build command:** `npm run build`
   - **Deploy command:** `npx wrangler deploy`
3. Cada push nessa branch publica uma nova versão. Não há segredo nem variável para configurar.

Um deploy derruba as conexões por instantes; TV e celulares reconectam e a partida continua.

## Jogar

1. Abra o endereço do site no navegador da TV e aperte **OK**. A TV é reconhecida sozinha; se não for, use `/tv`.
2. Cada um aponta a câmera para o QR Code.
3. O jogo é escolhido no celular do anfitrião (quem entrou primeiro) ou com as setas ◀ ▶ do controle da TV.
4. Todos tocam em **Estou pronto!** e a partida começa sozinha. No fim, é só dar o pronto de novo ou trocar de jogo.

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
| Mudar palavras, temas de desenho, categorias do Stop ou perguntas | `src/server/content.ts` |
| Mudar tempos e pontos | constantes no topo de `src/server/games/*.ts` |
| Mudar nomes, textos e nº de rodadas | `GAMES` em `src/shared/types.ts` |
| Mudar músicas (escritas como texto) | `src/client/songs.ts` |
| Mudar efeitos e instrumentos | `src/client/sound.ts` |
| Mudar personagens e cenários | `src/client/ui/Mascot.tsx` e `Scene.tsx` |

**Novo jogo:** implemente `Game` (`src/server/game.ts`), registre em `REGISTRY` (`src/server/room.ts`) e em `GAMES`, e crie as telas da TV e do celular. Os testes de caos passam a cobri-lo sozinhos.

## Como funciona

- Cada sala é um Durable Object que guarda o estado e fala por WebSocket. O servidor decide tudo; segredos (palavra, papel, respostas) só vão para quem pode vê-los.
- Toda fase tem prazo, controlado por alarme: a partida anda mesmo se alguém sumir.
- Nada fica guardado: a sala é um ponto de encontro temporário, isolado das outras, e se apaga 10 minutos depois que a TV e os celulares saem (ou após 3 horas parada). Enquanto existe, tem só apelido, personagem, pontos e o jogo em andamento. Não há banco de dados, conta nem histórico.
- A sala não roda dentro da TV porque navegadores de TV não aceitam conexões de outros aparelhos; por isso é preciso internet.
- Limites: 8 jogadores por sala, criação de salas e conexões limitadas por IP, tamanho e ritmo de mensagens controlados.

Fontes Chango, Grandstander e Oleo Script (licença OFL). Personagens, cenários, música e sons são originais.
