# SoBipar — Plano do MVP

Scanner de etiquetas de preço (atacarejo) com calculadora de compra.

## Objetivo
Fotografar a etiqueta de preço, extrair os valores automaticamente, informar quantas unidades foram pegas e obter o total correto, aplicando preço de atacado ou varejo conforme a quantidade.

## Decisões já tomadas
- Plataforma: **Android** (uso próprio inicialmente).
- As etiquetas trazem a **quantidade mínima do atacado** escrita (ex.: "a partir de 6 un"), então o app lê esse valor; campo manual só como fallback.
- Formato: **PWA** (instalável pela tela inicial do Chrome, sem loja de apps).
- Dados guardados **localmente** no aparelho (IndexedDB) no MVP.

## Fluxo principal
1. Foto da etiqueta (câmera do navegador).
2. Extração via modelo com visão → JSON:
   `{ produto, preco_varejo, preco_atacado, qtd_minima_atacado }`
3. Tela de confirmação com campos editáveis.
4. Informar quantidade (botões + / −).
5. Item entra na lista com subtotal; total geral atualizado.

## Regra de preço
- `quantidade >= qtd_minima_atacado` → preço de atacado.
- Caso contrário → preço de varejo.
- Aviso de oportunidade: "Leve mais N e o preço cai para R$ X".

## Escopo do MVP
**Entra:** scan, confirmação editável, quantidade, lista com total, salvar lista, histórico.
**Fica de fora:** login, nuvem/sincronização, banco de produtos compartilhado, código de barras, comparação entre mercados, orçamento mensal.

## Arquitetura
- Front-end: PWA (HTML/TS), câmera via `<input capture>` / `getUserMedia`.
- Backend mínimo: função serverless (Cloudflare Workers ou Vercel) que repassa a imagem ao modelo de visão. A chave da API **nunca** fica no navegador.
- Imagem reduzida/comprimida no cliente antes do envio (custo e velocidade).
- Armazenamento: IndexedDB.

## Riscos e mitigação
| Risco | Mitigação |
|---|---|
| Leitura errada de preço | Confirmação editável obrigatória antes de somar |
| Layouts diferentes entre redes | Testar com etiquetas de 3–5 mercados na fase 1 |
| Custo de API ao escalar | Compressão de imagem, modelo menor, cache |
| Comercialização futura | Avaliar LGPD e termos de uso antes de abrir ao público |

## Fases
1. **Dias 1–2:** protótipo foto → JSON → confirmação. Validar a leitura com etiquetas reais.
2. **Dias 3–4:** lista de compras, regra de preço por quantidade, total.
3. **Dia 5:** histórico, instalação como PWA, teste no mercado.
4. **Depois:** ajustes pelo uso; decidir sobre comercialização.

## Critérios de sucesso do MVP
- Leitura correta (sem edição) em pelo menos 80% das etiquetas testadas.
- Fotografar, confirmar e adicionar um item em menos de 10 segundos.
- Total da lista confere com o do caixa.

## Próximo passo
Reunir 5–10 fotos de etiquetas reais para calibrar o formato de extração e iniciar a fase 1.
