/**
 * Gerador estático: renderiza todas as páginas em /dist e os arquivos de SEO/GEO.
 * Execute `npm run build`.
 */
import { build as esbuild } from "esbuild";
import { rmSync, mkdirSync, cpSync, writeFileSync, readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";

const DIST = "dist";
const t0 = Date.now();

// Garante a mídia otimizada (incremental: só processa o que falta)
if (!existsSync("public/media") || !existsSync("content/media-manifest.json")) {
  console.log("→ gerando mídia otimizada (primeira execução)…");
  execFileSync(process.execPath, ["--import", "tsx", "scripts/media.ts"], { stdio: "inherit" });
}

const { site, rooms, posts, categories, faqs, abs, roomUrl, postUrl, categoryUrl, money, unitLabel, KIND_LABEL, plain, pages: pageData } =
  await import("../src/lib/data.ts");
const { setAssets } = await import("../src/templates/layout.ts");
const P = await import("../src/templates/pages.ts");
const { sprite } = await import("../src/templates/icons.ts");
const { imgUrl, ogUrl } = await import("../src/lib/media.ts");

rmSync(DIST, { recursive: true, force: true });
mkdirSync(DIST, { recursive: true });
cpSync("public", DIST, { recursive: true });

/* ---------------------------------------------------------------- assets */
const hash = (s: string | Buffer) => createHash("sha256").update(s).digest("hex").slice(0, 10);
mkdirSync(join(DIST, "assets"), { recursive: true });

const cssOut = await esbuild({
  entryPoints: ["src/styles/main.css"], bundle: true, minify: true, write: false,
  target: ["chrome111", "safari16.4", "firefox115"], external: ["/fonts/*", "/assets/*"], logLevel: "warning",
});
const css = cssOut.outputFiles[0].text;
const cssName = `/assets/app.${hash(css)}.css`;
writeFileSync(join(DIST, cssName), css);

const jsOut = await esbuild({
  entryPoints: ["src/client/main.ts"], bundle: true, minify: true, write: false, format: "esm",
  target: ["chrome111", "safari16.4", "firefox115"], logLevel: "warning", legalComments: "none",
});
const js = jsOut.outputFiles[0].text;
const jsName = `/assets/app.${hash(js)}.js`;
writeFileSync(join(DIST, jsName), js);
writeFileSync(join(DIST, "assets/icons.svg"), sprite());
setAssets({ css: cssName, js: jsName });

/* ----------------------------------------------------------------- pages */
const minify = (h: string) =>
  h
    .replace(/>\s+</g, (m) => (m.includes("\n") ? ">\n<" : m))
    .replace(/\n\s+/g, "\n")
    .replace(/\n{2,}/g, "\n");

let count = 0;
const out = (path: string, html: string) => {
  const file = path.endsWith(".html") ? join(DIST, path) : join(DIST, path, "index.html");
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, minify(html));
  count++;
};

out("/", P.home());
out("/locacao-auditorios/", P.roomsIndex());
for (const r of rooms) out(roomUrl(r), P.roomPage(r));
out("/blog/", P.blogIndex());
for (const c of categories) out(categoryUrl(c.slug), P.categoryPage(c.slug));
for (const p of posts) out(postUrl(p), P.postPage(p));
out("/depoimentos/", P.testimonialsPage());
out("/faqs/", P.faqPage());
out("/contato/", P.contactPage());
out("/sobre-a-empresa/", P.aboutPage());
out("/clientes/", P.clientsPage());
out("/solicite-um-orcamento/", P.quotePage());
out("/404.html", P.notFoundPage());

/* --------------------------------------------------------------- sitemap */
const today = new Date().toISOString();
type U = { loc: string; lastmod: string; priority: string; changefreq: string; images?: { loc: string; title: string }[] };
const latestPost = posts[0]?.modified ?? today;
const latestRoom = rooms.map((r) => r.modified).sort().at(-1) ?? today;
const urls: U[] = [
  { loc: "/", lastmod: latestRoom > latestPost ? latestRoom : latestPost, priority: "1.0", changefreq: "weekly" },
  { loc: "/locacao-auditorios/", lastmod: latestRoom, priority: "0.9", changefreq: "weekly", images: rooms.map((r) => ({ loc: imgUrl(r.images[0], 1200), title: r.title })) },
  ...rooms.map((r) => ({ loc: roomUrl(r), lastmod: r.modified, priority: "0.9", changefreq: "monthly", images: r.images.slice(0, 8).map((k, i) => ({ loc: imgUrl(k, 1200), title: `${r.title} — foto ${i + 1}` })) })),
  { loc: "/solicite-um-orcamento/", lastmod: today, priority: "0.8", changefreq: "yearly" },
  { loc: "/contato/", lastmod: today, priority: "0.7", changefreq: "yearly" },
  { loc: "/faqs/", lastmod: today, priority: "0.7", changefreq: "monthly" },
  { loc: "/depoimentos/", lastmod: today, priority: "0.6", changefreq: "monthly" },
  { loc: "/sobre-a-empresa/", lastmod: pageData.sobre.modified, priority: "0.6", changefreq: "yearly" },
  { loc: "/clientes/", lastmod: today, priority: "0.5", changefreq: "yearly" },
  { loc: "/blog/", lastmod: latestPost, priority: "0.7", changefreq: "weekly" },
  ...categories.map((c) => ({ loc: categoryUrl(c.slug), lastmod: posts.find((p) => p.categories.includes(c.slug))?.modified ?? today, priority: "0.4", changefreq: "monthly" })),
  ...posts.map((p) => ({ loc: postUrl(p), lastmod: p.modified, priority: "0.6", changefreq: "yearly", images: p.cover ? [{ loc: imgUrl(p.cover, 1200), title: p.title }] : [] })),
];
const xmlEsc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
writeFileSync(
  join(DIST, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n` +
    urls.map((u) => `<url><loc>${abs(u.loc)}</loc><lastmod>${u.lastmod.slice(0, 10)}</lastmod><changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority>${(u.images ?? []).map((i) => `<image:image><image:loc>${abs(i.loc)}</image:loc><image:title>${xmlEsc(i.title)}</image:title></image:image>`).join("")}</url>`).join("\n") +
    "\n</urlset>\n",
);

/* ---------------------------------------------------------------- robots */
writeFileSync(
  join(DIST, "robots.txt"),
  `# ${site.name} — ${site.url}
User-agent: *
Allow: /
Disallow: /api/

# Buscadores e assistentes de IA são bem-vindos (GEO/AEO)
User-agent: GPTBot
Allow: /
User-agent: OAI-SearchBot
Allow: /
User-agent: ChatGPT-User
Allow: /
User-agent: ClaudeBot
Allow: /
User-agent: Claude-SearchBot
Allow: /
User-agent: Claude-User
Allow: /
User-agent: PerplexityBot
Allow: /
User-agent: Perplexity-User
Allow: /
User-agent: Google-Extended
Allow: /
User-agent: Applebot-Extended
Allow: /
User-agent: Bingbot
Allow: /

Sitemap: ${site.url}/sitemap.xml
# Resumo para modelos de linguagem: ${site.url}/llms.txt
`,
);

/* ------------------------------------------------------------- llms.txt */
const addr = `${site.address.street}, ${site.address.district}, ${site.address.city}-${site.address.state}, CEP ${site.address.postalCode}`;
const roomLine = (r: (typeof rooms)[number]) =>
  `- [${r.title}](${abs(roomUrl(r))}): até ${r.capacity} pessoas, ${r.seating.toLowerCase()}${r.area ? `, ${String(r.area).replace(".", ",")} m²` : ""}; ${r.prices.map((p) => `${money(p.value)} por ${unitLabel(p.unit)}`).join(" ou ")}.`;
const llms = `# ${site.name}

> ${site.description} Endereço: ${addr}. Telefone ${site.phones.landline.display}, WhatsApp ${site.phones.mobile.display}, e-mail ${site.email}.

Fatos principais:
- ${rooms.length} espaços no mesmo endereço, de ${Math.min(...rooms.map((r) => r.capacity))} a ${Math.max(...rooms.map((r) => r.capacity))} pessoas: auditórios com cadeiras universitárias, auditórios com bancadas, sala com mesas redondas e salas de reunião.
- Inclusos na locação: ${site.included.map((i) => i.label.toLowerCase()).join("; ")}.
- Coffee break: o cliente pode trazer o próprio ou contratar qualquer fornecedor, sem taxa.
- Estacionamento com ${site.parkingSpots} vagas. Fica a poucos metros da Av. Agamenon Magalhães, perto de pontos de ônibus e restaurantes.
- Cobrança: auditórios por turno (manhã, tarde ou noite) ou diária; salas de reunião por hora. Pagamento por ${site.payment.join(", ").toLowerCase()}.
- Orçamento respondido em ${site.responseTime}.

## Salas e preços
${rooms.map(roomLine).join("\n")}

## Páginas principais
- [Comparar salas e preços](${abs("/locacao-auditorios/")}): tabela com capacidade, formato, área e valores.
- [Solicitar orçamento](${abs("/solicite-um-orcamento/")}): formulário com data, período e quantidade de pessoas.
- [Dúvidas frequentes](${abs("/faqs/")}): pagamento, reserva, cancelamento, equipamentos e coffee break.
- [Contato e localização](${abs("/contato/")})
- [Depoimentos](${abs("/depoimentos/")})
- [Sobre a empresa](${abs("/sobre-a-empresa/")})

## Blog
${posts.slice(0, 15).map((p) => `- [${p.title}](${abs(postUrl(p))})`).join("\n")}

## Opcional
- [Conteúdo completo em texto](${abs("/llms-full.txt")})
- [Sitemap](${abs("/sitemap.xml")})
`;
writeFileSync(join(DIST, "llms.txt"), llms);

const md = (h: string) =>
  h
    .replace(/<h2>(.*?)<\/h2>/g, "\n### $1\n").replace(/<h3>(.*?)<\/h3>/g, "\n#### $1\n").replace(/<h4>(.*?)<\/h4>/g, "\n#### $1\n")
    .replace(/<li>(.*?)<\/li>/gs, "- $1\n").replace(/<\/p>/g, "\n\n").replace(/<br>/g, "\n")
    .replace(/<strong>(.*?)<\/strong>/g, "**$1**").replace(/<a href="([^"]+)"[^>]*>(.*?)<\/a>/g, "[$2]($1)")
    .replace(/<[^>]+>/g, "").replace(/\n{3,}/g, "\n\n").trim();
const full = `# ${site.name} — conteúdo completo

${site.description}

- Endereço: ${addr} (${site.address.reference})
- Coordenadas: ${site.geo.lat}, ${site.geo.lng}
- Telefone: ${site.phones.landline.display} · WhatsApp: ${site.phones.mobile.display} · E-mail: ${site.email}
- Instagram: ${site.social.instagram} · Facebook: ${site.social.facebook}
- Pagamento: ${site.payment.join(", ")}
- ${site.legalNote}

## Como reservar
${site.bookingSteps.map((s, i) => `${i + 1}. **${s.title}** — ${s.text}`).join("\n")}

## Salas
${rooms.map((r) => `### ${r.title}
URL: ${abs(roomUrl(r))}
- Formato: ${KIND_LABEL[r.kind]} (${r.seating})
- Capacidade: ${r.capacity} pessoas${r.area ? `\n- Área: ${String(r.area).replace(".", ",")} m²` : ""}
- Preço: ${r.prices.map((p) => `${money(p.value)} por ${unitLabel(p.unit)}`).join("; ")}
- Itens: ${r.features.join(", ")}

${md(r.html)}
`).join("\n")}

## Perguntas frequentes
${faqs.map((f) => `### ${f.question}\n${md(f.answerHtml)}\n`).join("\n")}

## Sobre a empresa
${md(pageData.sobre.html)}

## Avaliações de clientes (Google)
${site.reviews.map((r) => `- ${r.author} (${r.rating}/5): "${r.text}"`).join("\n")}

## Artigos do blog
${posts.map((p) => `- [${p.title}](${abs(postUrl(p))}) — ${p.excerpt}`).join("\n")}
`;
writeFileSync(join(DIST, "llms-full.txt"), full);

/* ------------------------------------------------------------------ RSS */
writeFileSync(
  join(DIST, "feed.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>Blog do ${xmlEsc(site.name)}</title><link>${site.url}/blog/</link><description>Eventos, treinamentos e reuniões em Recife</description><language>pt-BR</language>
<atom:link href="${site.url}/feed.xml" rel="self" type="application/rss+xml"/>
${posts.slice(0, 30).map((p) => `<item><title>${xmlEsc(p.title)}</title><link>${abs(postUrl(p))}</link><guid>${abs(postUrl(p))}</guid><pubDate>${new Date(p.published).toUTCString()}</pubDate><description>${xmlEsc(p.excerpt || plain(p.html).slice(0, 200))}</description>${p.cover ? `<enclosure url="${abs(imgUrl(p.cover, 800))}" type="image/webp" length="0"/>` : ""}</item>`).join("\n")}
</channel></rss>
`,
);

/* ------------------------------------------------------------- manifest */
writeFileSync(
  join(DIST, "manifest.webmanifest"),
  JSON.stringify({
    name: site.name, short_name: "Auditórios", lang: "pt-BR", start_url: "/", display: "browser",
    background_color: "#F3F5FA", theme_color: "#1B244F",
    icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/icon-512.png", sizes: "512x512", type: "image/png" }],
  }),
);

/* ------------------------------------------------------------- _headers */
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'inline-speculation-rules' https://challenges.cloudflare.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "media-src 'self'",
  "connect-src 'self'",
  "frame-src https://www.google.com https://maps.google.com https://www.youtube-nocookie.com https://challenges.cloudflare.com",
  "form-action 'self'",
  "base-uri 'self'",
  "frame-ancestors 'self'",
  "object-src 'none'",
].join("; ");
writeFileSync(
  join(DIST, "_headers"),
  `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), interest-cohort=()
  X-Frame-Options: SAMEORIGIN
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  Content-Security-Policy: ${CSP}

/assets/*
  Cache-Control: public, max-age=31536000, immutable

/fonts/*
  Cache-Control: public, max-age=31536000, immutable
  Access-Control-Allow-Origin: *

/media/*
  Cache-Control: public, max-age=2592000, stale-while-revalidate=86400

/*.html
  Cache-Control: public, max-age=0, must-revalidate

/sitemap.xml
  Cache-Control: public, max-age=3600

/llms.txt
  Content-Type: text/plain; charset=utf-8
  Cache-Control: public, max-age=3600

/llms-full.txt
  Content-Type: text/plain; charset=utf-8
  Cache-Control: public, max-age=3600
`,
);

/* ----------------------------------------------------------- _redirects */
const legacyPages = ["sample-page", "our-agents", "grid-layout-full-width", "grid-layout", "submit-property", "edit-profile", "favorites", "my-properties", "gallery-2-columns", "gallery-3-columns", "gallery-4-columns", "compare-properties", "home"];
const hiddenCats = ["uncategorized", "comfort", "luxury", "market-trends", "blog"];
const redirects = [
  "# URLs do WordPress antigo -> novas páginas (301 preserva o SEO)",
  "/buscar-auditorios/ /locacao-auditorios/ 301",
  "/buscar-auditorios /locacao-auditorios/ 301",
  "/auditorio/ /locacao-auditorios/ 301",
  "/auditorio/auditorio-espinheiro-90-pessoas/ /auditorio/auditorio-espinheiro-85-pessoas/ 301",
  "/auditorio /locacao-auditorios/ 301",
  ...legacyPages.map((s) => `/${s}/ / 301`),
  ...hiddenCats.map((s) => `/category/${s}/ /blog/ 301`),
  "/category/ /blog/ 301",
  ...faqs.map((f) => `/faq/${f.slug}/ /faqs/#${f.slug} 301`),
  "/feed/ /feed.xml 301",
  "/feed /feed.xml 301",
  "/agente/* /sobre-a-empresa/ 301",
  "/author/* /blog/ 301",
  "/tag/* /blog/ 301",
  "/blog/page/* /blog/ 301",
  "/page/* /blog/ 301",
  "/parceiros/* /clientes/ 301",
  "/caracteristicas-auditorio/* /locacao-auditorios/ 301",
  "/tipo-auditorio/* /locacao-auditorios/ 301",
  "/cidade-auditorio/* /locacao-auditorios/ 301",
  "/status-auditorio/* /locacao-auditorios/ 301",
  "/faq/* /faqs/ 301",
  "/wp-sitemap.xml /sitemap.xml 301",
  "/sitemap_index.xml /sitemap.xml 301",
  "/wp-content/uploads/* /locacao-auditorios/ 301",
];
writeFileSync(join(DIST, "_redirects"), redirects.join("\n") + "\n");

/* ---------------------------------------------------------------- resumo */
let bytes = 0, files = 0;
for (const d of readdirSync(DIST, { withFileTypes: true, recursive: true })) {
  if (d.isFile()) { files++; bytes += statSync(join(d.parentPath, d.name)).size; }
}
const homeKb = (readFileSync(join(DIST, "index.html")).length / 1024).toFixed(1);
console.log(`✓ ${count} páginas · CSS ${(css.length / 1024).toFixed(1)} KB · JS ${(js.length / 1024).toFixed(1)} KB · home ${homeKb} KB · ${files} arquivos (${(bytes / 1048576).toFixed(1)} MB) em ${((Date.now() - t0) / 1000).toFixed(1)}s`);
void ogUrl;
