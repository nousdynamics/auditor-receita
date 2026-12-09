# Auditórios Recife — site v2

Site do [Auditórios Recife](https://www.auditoriosrecife.com.br), refeito como site estático em HTML, CSS e TypeScript e publicado no **Cloudflare Workers** (Static Assets + um Worker só para `/api/*`).

Mantém a mesma estrutura de páginas, menu e seções do site WordPress original, além do logotipo e das imagens originais. Mudam o layout, o desempenho, as animações e o SEO.

## Requisitos

- Node.js 22 ou superior (testado no 24)
- `ffmpeg` no PATH, só se for preciso reprocessar o vídeo de depoimento (`npm run media`)

```bash
npm install
```

## Comandos

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Sobe o `wrangler dev` (`http://localhost:8787`); o wrangler gera `dist/` antes e refaz ao editar `src/` ou `content/` |
| `npm run build` | Gera o site em `dist/` (páginas, CSS/JS com hash, sitemap, robots, llms.txt, feed, `_headers`, `_redirects`) |
| `npm run check` | Typecheck, build e validação (links quebrados, `alt`, títulos, H1 único, JSON-LD) |
| `npm run media` | Converte `media-src/` em AVIF/WebP responsivos, imagens OG, MP4/WebM e ícones (incremental) |
| `npm run import:wp` | Reimporta o conteúdo de um snapshot da API do WordPress (`content/*.json`) |
| `npm run deploy` | Build e publicação na Cloudflare com as credenciais do `.env` |

## Estrutura

```text
content/        conteúdo (salas, posts, FAQs, parceiros, dados da empresa em site.json)
media-src/      originais das imagens e do vídeo (fonte do pipeline de mídia)
public/         arquivos servidos como estão: fontes, ícones e mídia otimizada (public/media)
scripts/        build, pipeline de mídia, importação do WordPress, checagem e deploy
src/templates/  páginas e componentes (template literals com escape automático)
src/styles/     CSS do site
src/client/     JS do navegador (slider, filtros, formulários, galeria, blog)
src/worker/     Worker da Cloudflare: /api/lead (formulários) e /api/health
```

`public/media` é versionado de propósito: assim o deploy não depende de `sharp` nem de `ffmpeg` na máquina ou no CI. Ao trocar ou incluir uma imagem, coloque o original em `media-src/`, adicione a chave em `content/media-used.json` e rode `npm run media`.

## Deploy na Cloudflare

O `wrangler.jsonc` tem `build.command`, então todo `wrangler deploy` gera `dist/` antes de publicar. Não é preciso comando de build separado.

**Pelo GitHub (Workers Builds):** no painel, Workers & Pages → Create → Import a repository. Nome do Worker: `auditorios-recife` (igual ao `name` do `wrangler.jsonc`). Build command: vazio. Deploy command: `npx wrangler deploy`. Cada push na branch de produção publica o site.

**Pela máquina:**

1. Copie `.env.example` para `.env` e preencha `CLOUDFLARE_API_TOKEN` (permissão **Workers Scripts: Edit**) e `CLOUDFLARE_ACCOUNT_ID`. O `.env` está no `.gitignore` e nunca deve ser commitado.
2. `npm run deploy`. O primeiro deploy publica em `auditorios-recife.<conta>.workers.dev`.

**Variáveis e segredos:** os segredos (abaixo) e as variáveis cadastradas no painel (Settings → Variables and Secrets) são mantidos a cada deploy (`keep_vars`). As `vars` do `wrangler.jsonc` são reaplicadas em todo deploy; para mudar uma delas, altere o arquivo.

**Domínio próprio:** com a zona `auditoriosrecife.com.br` na Cloudflare, descomente `routes` em `wrangler.jsonc` e rode o deploy de novo. A URL canônica é `https://www.auditoriosrecife.com.br`. Crie uma regra de redirecionamento (Rules → Redirect Rules) de `https://auditoriosrecife.com.br/*` para `https://www.auditoriosrecife.com.br/${1}` com status 301.

### Formulários (orçamento e contato)

Os formulários enviam para `/api/lead`. Configure pelo menos um destino como segredo do Worker:

```bash
npx wrangler secret put RESEND_API_KEY      # envia e-mail via Resend para LEAD_TO_EMAIL
npx wrangler secret put LEAD_WEBHOOK_URL    # opcional: n8n, Make, planilha etc. (POST JSON)
npx wrangler secret put TURNSTILE_SECRET_KEY # opcional: Cloudflare Turnstile antispam
```

Sem nenhum destino configurado, a API responde 503 e o site oferece o envio pelo WhatsApp com os dados já preenchidos. Para o Resend, o domínio de `LEAD_FROM_EMAIL` precisa estar verificado. Para testar localmente, coloque os segredos em `.dev.vars`.

## SEO, GEO e AEO

- Dados estruturados (JSON-LD) em todas as páginas: LocalBusiness/EventVenue, cada sala como Place com capacidade, comodidades e preços, BlogPosting, FAQPage, VideoObject, BreadcrumbList.
- `sitemap.xml` com imagens, `robots.txt` liberando buscadores e assistentes de IA, `llms.txt` e `llms-full.txt` (resumo e conteúdo completo para IAs), `feed.xml` (RSS).
- URLs do site antigo preservadas; endereços extintos (tags, autores, paginação, `/wp-content/uploads/*` e outros) redirecionam com 301 via `_redirects`.
- Imagens AVIF/WebP com `srcset`, dimensões explícitas e cor de fundo provisória; fontes self-hosted com fallback métrico; pré-carregamento das páginas internas (Speculation Rules).

## Observações

- O logotipo original disponível tem só 129×82 px e fica levemente borrado em telas retina. Se o cliente enviar o arquivo vetorial (SVG/PDF/AI), basta trocar `media-src/2018/04/logo-auditoriosrecife-1.png` e rodar `npm run media`.
- O cabeçalho do site antigo também exibia o telefone (81) 3314.8490. Ele não aparece em nenhum outro canal (contato, rodapé), por isso ficou de fora. Confirme com o cliente se ainda está ativo.
- Para medir acessos, adicione o Cloudflare Web Analytics no painel (não precisa de código) ou insira a tag do GA4/GTM em `src/templates/layout.ts` (o CSP em `scripts/build.ts` precisa liberar o domínio).

Desenvolvido por [Nous Dynamics](https://www.nousdynamics.com.br/).
