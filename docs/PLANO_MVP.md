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

## Formato de extração (baseado em etiqueta real)
Exemplo: etiqueta amarela "REFRIG.FANTA UVA 2L FR" — Atacado a partir de 8 FR R$ 7,68; Varejo R$ 7,99; datada 21/10/2026.

```json
{
  "produto": "REFRIG.FANTA UVA 2L FR",
  "unidade": "FR",
  "preco_varejo": 7.99,
  "preco_atacado": 7.68,
  "qtd_minima_atacado": 8,
  "ean": "7894900051513",
  "codigo_interno": "10851",
  "data_etiqueta": "2026-10-21",
  "preco_ref_atacado": { "embalagem": "1 L", "valor": 3.84 },
  "preco_ref_varejo": { "embalagem": "1 L", "valor": 4.00 }
}
```

Notas:
- `unidade` é texto livre (FR, UN, CX, KG, PCT...).
- `ean` serve de chave do produto para histórico de preços entre compras.
- `data_etiqueta` permite avisar quando o preço pode estar desatualizado.
- Preço por litro/kg (`preco_ref_*`) é opcional.
- Validações: `preco_atacado < preco_varejo`; `qtd_minima_atacado` inteiro > 1; EAN com 13 dígitos. Qualquer falha destaca o campo na tela de confirmação.

## Regra de preço
- `quantidade >= qtd_minima_atacado` → preço de atacado **para todas as unidades**.
- Caso contrário → preço de varejo.
- Aviso de oportunidade deve comparar totais, não preços unitários. Exemplo real: 7 un no varejo = R$ 55,93; 8 un no atacado = R$ 61,44. Levar 8 custa mais que levar 7. O aviso só diz "vale a pena" quando o total do atacado na quantidade mínima é menor ou igual ao total do varejo na quantidade atual; senão mostra o custo extra de levar a quantidade mínima.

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
