# Cotações de Derivativos — B3

Aplicativo web (Next.js) para consultar **ajustes e cotações dos contratos futuros da B3**, direto dos arquivos oficiais da [Pesquisa por Pregão](https://www.b3.com.br/pt_br/market-data-e-indices/servicos-de-dados/market-data/historico/boletins-diarios/pesquisa-por-pregao/pesquisa-por-pregao/). Feito para rodar no **Vercel**.

## Como funciona

1. A API baixa o ZIP do dia na B3 (`https://www.b3.com.br/pesquisapregao/download?filelist=SPRD<AAMMDD>.zip`);
2. Trata ZIP aninhado (ZIP dentro de ZIP) e extrai o XML no padrão BVBG (`PricRpt`);
3. Parseia todos os instrumentos e devolve JSON ou CSV;
4. A interface exibe a tabela com busca, ordenação, filtro por prefixo de ticker e exportação para CSV (compatível com Excel em português).

Por padrão são retornadas **todas as cotações** do arquivo. Os filtros por prefixo (ex.: `DI1`, `DOL`) e por tickers de 6 caracteres (contratos padrão, excluindo estratégias/spreads) são opcionais.

## Rodando localmente

```bash
npm install
npm run dev        # http://localhost:3000
npm run testar     # testes do parser (sem rede)
npm run build      # build de produção
```

## Deploy no Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/dfg-dexterity/cotacao-derivativos-b3)

Ou via CLI:

```bash
npm i -g vercel
vercel
```

Não é necessária nenhuma variável de ambiente. A rota da API usa `maxDuration = 60` (o arquivo `SPRD` leva alguns segundos para baixar e parsear) e região preferencial `gru1` (São Paulo). Respostas de dias passados são cacheadas na CDN por 24 h.

## API

### `GET /api/cotacoes`

| Parâmetro  | Obrigatório | Descrição                                                                     |
| ---------- | ----------- | ----------------------------------------------------------------------------- |
| `data`     | sim         | Dia do pregão no formato `AAAA-MM-DD` (apenas dias úteis)                     |
| `tipo`     | não         | Tipo do arquivo da Pesquisa por Pregão (padrão `SPRD`; `PR` também aceito)    |
| `prefixos` | não         | Lista separada por vírgula (ex.: `DI1,DOL`). Vazio retorna todas as cotações  |
| `somente6` | não         | `1` mantém apenas tickers de 6 caracteres (contratos padrão)                  |
| `formato`  | não         | `csv` devolve CSV; padrão é JSON                                              |

Exemplos:

```
/api/cotacoes?data=2026-07-01
/api/cotacoes?data=2026-07-01&prefixos=DI1,DOL&somente6=1
/api/cotacoes?data=2026-07-01&formato=csv
```

Resposta JSON:

```json
{
  "arquivo": "SPRD260701.zip",
  "data": "2026-07-01",
  "tipo": "SPRD",
  "total": 1234,
  "total_no_arquivo": 5678,
  "cotacoes": [
    {
      "trade_date": "2026-07-01",
      "ticker": "DI1F27",
      "open_interest": 1500000,
      "first_price": 98000.0,
      "min_price": 97900.0,
      "max_price": 98100.0,
      "avg_price": 98010.55,
      "last_price": 98050.0,
      "trades_qty": 3200,
      "adjusted_quote": 98055.123,
      "adjusted_quote_status": "1",
      "prev_adjusted_quote": 97950.0,
      "prev_adjusted_status": "1",
      "adjusted_quote_change_pct": 0.1073,
      "currency": "BRL",
      "instrument_id": "200001234",
      "market": "BVMF"
    }
  ]
}
```

## Identidade visual

A interface segue o tema escuro do site da Dexterity (dexterityit.com.br): fundo
grafite, cerceta como cor de ação, Barlow Condensed nos títulos, Figtree no corpo
e IBM Plex Mono nos rótulos e nas colunas numéricas.

- `app/globals.css` — tokens, tipografia e componentes da interface.
- `app/DexterityLogo.tsx` — o lockup oficial em SVG, com as cores por variável.
- `brand/` — os ativos da marca em SVG, para uso fora do React.

O mesmo tema está empacotado como skill do Claude Code em
`.claude/skills/estilo-web-dexterity/`, com a folha CSS autocontida, os SVGs da
marca, as receitas de componente e a checagem final — para aplicar esta
identidade em outros projetos:

```bash
.claude/skills/estilo-web-dexterity/scripts/instalar.sh              # para o usuário
.claude/skills/estilo-web-dexterity/scripts/instalar.sh /outro/repo  # para outro projeto
```

## Limitações e observações

- A B3 publica os arquivos **apenas em dias úteis**, normalmente após o fechamento do pregão. Para datas sem arquivo a API responde `404` com mensagem explicativa.
- O arquivo `PR` (Price Report completo) é grande e pode se aproximar do tempo limite da função (60 s). O `SPRD` (derivativos) é rápido.
- Aplicativo **não oficial**, sem vínculo com a B3. Os dados são públicos; confira sempre as fontes oficiais antes de decisões de investimento.

## Versão em inglês (`?lang=en`)

A ferramenta é escrita e calcula em português. Com `?lang=en` no endereço (é assim que a página em
inglês do site a incorpora), a página carrega `public/i18n-en.js`, uma camada que só troca o que aparece na tela:
textos, números (1.234,56 → 1,234.56), datas (05/01/2027 → 05 Jan 2027) e links do site (→ `/en/…`).
Sem o parâmetro nada é carregado e nada muda.

- **Texto novo ou alterado na interface**: acrescentar o par no dicionário, no fim de `public/i18n-en.js`
  (`"texto em português": "text in English"`; `{}` aceita qualquer valor).
- **Conferir**: abrir com `?lang=en` e ver `DXT_I18N.faltam` no console (o que ficou sem tradução).
- **Fica em português**: arquivos exportados e dados colados, que seguem o formato brasileiro, e nomes
  oficiais de séries e títulos.
