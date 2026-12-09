/**
 * Importa o snapshot da REST API do WordPress antigo (capturado via navegador,
 * pois o site original fica atrás do captcha da SiteGround) e gera o conteúdo
 * limpo em /content/*.json.
 *
 * Uso: npx tsx scripts/import-wp.ts [caminho/wp-snapshot.json] [pasta-de-midia-original]
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync } from "node:fs";
import { dirname, join } from "node:path";

const SRC = process.argv[2] ?? ".cache/wp-snapshot.json";
const RAW_MEDIA = process.argv[3] ?? ".cache/raw";
const OUT = "content";
const ORIGIN = "https://www.auditoriosrecife.com.br";
const UPLOADS = `${ORIGIN}/wp-content/uploads/`;

type Any = Record<string, any>;
const wp: Any = JSON.parse(readFileSync(SRC, "utf8"));

/* ---------------------------------------------------------------- helpers */
const ENTITIES: Record<string, string> = {
  "&nbsp;": " ", "&amp;": "&", "&quot;": '"', "&#039;": "'", "&#8217;": "’", "&#8216;": "‘",
  "&#8220;": "“", "&#8221;": "”", "&#8211;": "–", "&#8212;": "—", "&#8230;": "…", "&hellip;": "…",
  "&#215;": "×", "&#8243;": "″", "&lt;": "<", "&gt;": ">", "&ndash;": "–", "&mdash;": "—",
};
export const decode = (s: string) =>
  s
    .replace(/&#(\d+);/g, (m, n) => (ENTITIES[m] ?? String.fromCodePoint(Number(n))))
    .replace(/&[a-z]+;/g, (m) => ENTITIES[m] ?? m);

const text = (html: string) => decode(html.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

const usedMedia = new Set<string>();
/** Converte URL de upload (inclusive variantes -300x200) em chave de mídia: "2019/10/arquivo.jpg" */
function mediaKey(url: string | undefined | null): string | undefined {
  if (!url) return undefined;
  const clean = decodeURIComponent(url.split("?")[0]).replace(/^http:/, "https:");
  const i = clean.indexOf("/wp-content/uploads/");
  if (i < 0) return undefined;
  let key = clean.slice(i + "/wp-content/uploads/".length).replace(/-\d+x\d+(?=\.\w+$)/, "");
  if (!existsSync(join(RAW_MEDIA, key))) {
    // tenta variante -scaled / sem -scaled
    const alt = key.replace(/(\.\w+)$/, "-scaled$1");
    if (existsSync(join(RAW_MEDIA, alt))) key = alt;
    else {
      console.warn("  ! mídia ausente:", key);
      return undefined;
    }
  }
  usedMedia.add(key);
  return key;
}

/** Remove resíduos do WordPress/ChatGPT e mantém apenas HTML semântico. */
function sanitize(html: string): string {
  let h = html;
  h = h.replace(/<!--[\s\S]*?-->/g, "");
  h = h.replace(/<(script|style|form|iframe|noscript|button|svg)[\s\S]*?<\/\1>/gi, "");
  // legenda de imagem do WP -> figure
  h = h.replace(
    /<div[^>]*class="[^"]*wp-caption[^"]*"[^>]*>\s*([\s\S]*?)<p[^>]*class="wp-caption-text"[^>]*>([\s\S]*?)<\/p>\s*<\/div>/gi,
    (_m, inner, cap) => `<figure>${inner}<figcaption>${cap}</figcaption></figure>`,
  );
  // imagens -> marcador de mídia
  h = h.replace(/<img\b[^>]*>/gi, (tag) => {
    const src = /src="([^"]+)"/i.exec(tag)?.[1];
    const alt = decode(/alt="([^"]*)"/i.exec(tag)?.[1] ?? "");
    const key = mediaKey(src);
    return key ? `<img data-media="${key}" alt="${alt.replace(/"/g, "&quot;")}">` : "";
  });
  // links: mantém href, internaliza domínio antigo
  h = h.replace(/<a\b[^>]*>/gi, (tag) => {
    let href = /href="([^"]+)"/i.exec(tag)?.[1] ?? "";
    href = href.replace(/^https?:\/\/(www\.)?auditoriosrecife\.com\.br/i, "") || "/";
    if (/\/wp-content\/uploads\//.test(href)) return "<a>";
    const ext = /^https?:/i.test(href);
    return ext ? `<a href="${href}" rel="noopener" target="_blank">` : `<a href="${href}">`;
  });
  // b/i -> strong/em
  h = h.replace(/<(\/?)b>/gi, "<$1strong>").replace(/<(\/?)i>/gi, "<$1em>");
  h = h.replace(/<b\s[^>]*>/gi, "<strong>").replace(/<i\s[^>]*>/gi, "<em>");
  // h1 -> h2
  h = h.replace(/<(\/?)h1\b[^>]*>/gi, "<$1h2>");
  // tira atributos de tags permitidas (exceto a/img já tratadas)
  h = h.replace(/<(p|h2|h3|h4|h5|h6|ul|ol|li|strong|em|blockquote|figure|figcaption|table|thead|tbody|tr|td|th)\b[^>]*>/gi, "<$1>");
  h = h.replace(/<h[56]>/gi, "<h4>").replace(/<\/h[56]>/gi, "</h4>");
  // desembrulha containers
  h = h.replace(/<\/?(span|div|article|section|header|footer|font|center|u|ins|del|label|abbr|time)\b[^>]*>/gi, "");
  h = h.replace(/<br\b[^>]*>/gi, "<br>");
  // <li><p>x</p></li> -> <li>x</li>
  h = h.replace(/<li>\s*<p>([\s\S]*?)<\/p>\s*<\/li>/gi, "<li>$1</li>");
  // parágrafos vazios
  h = h.replace(/<p>(\s|&nbsp;|<br>)*<\/p>/gi, "");
  h = h.replace(/<(strong|em)>\s*<\/\1>/gi, "");
  h = h.replace(/<a>([\s\S]*?)<\/a>/gi, "$1");
  h = h.replace(/\n{2,}/g, "\n").trim();
  return decodeKeep(h);
}
/** decodifica entidades de texto sem quebrar marcação */
function decodeKeep(h: string) {
  return h.replace(/&#(\d+);/g, (m, n) => {
    const c = String.fromCodePoint(Number(n));
    return c === "<" || c === ">" || c === "&" ? m : c;
  }).replace(/&nbsp;/g, " ");
}

const writeJson = (name: string, data: unknown) => {
  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, name), JSON.stringify(data, null, 2) + "\n");
  console.log(`✓ ${name}`);
};

/* ------------------------------------------------------------------ media */
const mediaById = new Map<number, string>();
for (const m of wp.media ?? []) mediaById.set(m.id, m.source_url);

/* ------------------------------------------------------------- taxonomies */
const featureNames = new Map<number, string>((wp["tax_property-feature"] ?? []).map((t: Any) => [t.id, decode(t.name)]));
const typeNames = new Map<number, string>((wp["tax_property-type"] ?? []).map((t: Any) => [t.id, decode(t.name)]));

/* ------------------------------------------------------------------ rooms */
function parseMoney(s: string): number | undefined {
  const m = /([\d.]+,\d{2}|\d+)/.exec(s);
  if (!m) return undefined;
  return Number(m[1].replace(/\./g, "").replace(",", "."));
}
function parsePrices(price: string, postfix: string) {
  const out: { unit: string; value: number }[] = [];
  const first = parseMoney(price);
  const units = [...postfix.matchAll(/\(([^)]+)\)/g)].map((m) => m[1].trim());
  if (first !== undefined) out.push({ unit: units[0] ?? "turno", value: first });
  const rest = postfix.split("/").slice(1);
  rest.forEach((chunk, i) => {
    const v = parseMoney(chunk.replace(/R\$\s*/, ""));
    if (v !== undefined) out.push({ unit: units[i + 1] ?? "diária", value: v });
  });
  return out;
}

const rooms = (wp.auditorio as Any[]).map((p) => {
  const meta = p.property_meta ?? {};
  const html = sanitize(p.content.rendered);
  const title = decode(p.title.rendered).trim();
  const plain = text(p.content.rendered);
  const capMatch = /(\d+)\s*pessoas/i.exec(title) ?? /(\d+)/.exec(meta.REAL_HOMES_property_bedrooms ?? "");
  const capacity = Number(capMatch?.[1] ?? 0);
  const types = (p["tipo-auditorio"] as number[]).map((id) => typeNames.get(id)).filter(Boolean) as string[];
  let kind: "auditorio" | "bancadas" | "mesas" | "reuniao" = "auditorio";
  if (/reuni/i.test(title)) kind = "reuniao";
  else if (/bancada/i.test(title) || /mesas com capacidade para duas/i.test(plain)) kind = "bancadas";
  else if (/mesas redondas/i.test(plain)) kind = "mesas";
  const seating =
    kind === "reuniao" ? "Mesa de reunião" :
    kind === "bancadas" ? "Mesas para duas pessoas (bancadas)" :
    kind === "mesas" ? "Mesas redondas (metodologias ativas)" :
    /universit/i.test(plain) ? "Cadeiras universitárias" : "Cadeiras com braço";
  const images: string[] = [];
  const featured = mediaKey(mediaById.get(p.featured_media));
  if (featured) images.push(featured);
  for (const im of meta.REAL_HOMES_property_images ?? []) {
    const k = mediaKey(UPLOADS + im.file);
    if (k && !images.includes(k)) images.push(k);
  }
  const area = parseMoney(String(meta.REAL_HOMES_property_size ?? "").replace(".", ","));
  return {
    slug: p.slug as string,
    title: title.replace("Sala de Reunião 9 Pessoas", "Sala de Reunião 9 pessoas"),
    kind,
    types,
    capacity,
    seating,
    area: area ?? null,
    restrooms: Number(meta.REAL_HOMES_property_bathrooms) || null,
    prices: parsePrices(String(meta.REAL_HOMES_property_price ?? ""), String(meta.REAL_HOMES_property_price_postfix ?? "")),
    featured: meta.REAL_HOMES_featured === "1",
    features: (p["caracteristicas-auditorio"] as number[]).map((id) => featureNames.get(id)).filter(Boolean),
    details: ((meta.REAL_HOMES_additional_details_list ?? []) as string[][])
      .filter((d) => d?.[0] && d?.[1])
      .map(([label, value]) => ({ label: decode(label).trim(), value: decode(value).trim() })),
    videos: ((meta.inspiry_video_group ?? []) as Any[])
      .map((v) => {
        const id = /(?:youtu\.be\/|v=|embed\/)([\w-]{11})/.exec(String(v.inspiry_video_group_url ?? ""))?.[1];
        return id ? { title: decode(String(v.inspiry_video_group_title ?? "")).trim() || "Vídeo da sala", youtube: id } : null;
      })
      .filter(Boolean),
    images,
    excerpt: plain.replace(/\s+([.,;:!?])/g, "$1").split(/(?<=\.)\s/)[0].slice(0, 220),
    html,
    published: p.date_gmt + "Z",
    modified: p.modified_gmt + "Z",
  };
}).sort((a, b) => b.capacity - a.capacity);
writeJson("rooms.json", rooms);

/* ------------------------------------------------------------- categories */
const HIDDEN_CATS = new Set(["comfort", "luxury", "market-trends", "uncategorized", "blog"]);
const CAT_NAMES: Record<string, string> = { "economia-eventos": "Economia em eventos" };
const categories = (wp.categories as Any[])
  .filter((c) => !HIDDEN_CATS.has(c.slug))
  .map((c) => ({ id: c.id, slug: c.slug as string, name: CAT_NAMES[c.slug] ?? decode(c.name) }));
const catById = new Map(categories.map((c) => [c.id, c.slug]));

/* ------------------------------------------------------------------ posts */
const tagNames = new Map<number, string>((wp.tags ?? []).map((t: Any) => [t.id, decode(t.name)]));
const posts = (wp.posts as Any[]).map((p) => {
  const cover = mediaKey(p.jetpack_featured_media_url || mediaById.get(p.featured_media));
  const html = sanitize(p.content.rendered);
  const words = text(html).split(" ").length;
  return {
    slug: p.slug as string,
    title: decode(p.title.rendered).replace(/\s+/g, " ").trim(),
    excerpt: text(p.excerpt.rendered).replace(/\s*\[…\]$|\s*\[\.\.\.\]$/, "…"),
    cover: cover ?? null,
    categories: (p.categories as number[]).map((id) => catById.get(id)).filter(Boolean),
    tags: (p.tags as number[]).map((id) => tagNames.get(id)).filter(Boolean),
    published: p.date_gmt + "Z",
    modified: p.modified_gmt + "Z",
    readingMinutes: Math.max(1, Math.round(words / 200)),
    html,
  };
}).sort((a, b) => b.published.localeCompare(a.published));
writeJson("posts.json", posts);
writeJson("categories.json", categories.map(({ slug, name }) => ({
  slug, name, count: posts.filter((p) => p.categories.includes(slug)).length,
})).filter((c) => c.count > 0));

/* ------------------------------------------------------------------- faqs */
const faqs = (wp.faqs as Any[]).map((f) => ({
  slug: f.slug as string,
  question: decode(f.title.rendered).trim(),
  answerHtml: sanitize(f.content.rendered),
}));
writeJson("faqs.json", faqs);

/* --------------------------------------------------------------- partners */
const partners = (wp.parceiros as Any[]).map((p) => ({
  name: decode(p.title.rendered).trim(),
  logo: mediaKey(mediaById.get(p.featured_media)) ?? null,
})).filter((p) => p.logo);
writeJson("partners.json", partners);

/* ------------------------------------------------------------------ pages */
const page = (slug: string) => (wp.pages as Any[]).find((p) => p.slug === slug);
const sobre = page("sobre-a-empresa")!;
writeJson("pages.json", {
  sobre: { title: decode(sobre.title.rendered), html: sanitize(sobre.content.rendered), modified: sobre.modified_gmt + "Z" },
});

/* ------------------------------------------------------- mídia adicional */
for (const k of [
  "2018/04/logo-auditoriosrecife-1.png",
  "2025/01/Banner-Estacionamento-para-clientesok.jpg",
  "2024/10/banner-por-que-realizar-o-seu-evento-no-auditorios-recife.jpg",
  "2020/07/Banner-Um-espaco-inspirador2.png",
  "2018/06/Banner_proposta_Recife_Antigo_auditoriosrecife.jpg",
  "2019/10/depoimento-danilo-marata.mp4",
  "2026/06/auditorio-30pessoas_fachada.jpg",
  "2026/06/auditorio-30pessoas_convivencia.jpg",
  "2019/01/Estacionamento-35-carros-scaled.jpg",
  "2019/01/Area-de-convivencia-Lateral.jpg",
  // ícone original (favicon) e banners das páginas internas
  "2018/06/cropped-icone-site-auditoriosrecife.jpg",
  "2018/06/banner-blog-auditorios-recife_ok.jpg",
  "2018/06/banner-pesquisar-auditorio_ok.jpg",
  "2018/06/banner-contato-auditoriosrecife.jpg",
  "2018/06/depoimentos_auditoriosrecife.jpg",
  "2018/06/banner-faq.jpg",
  "2018/06/banner-auditorio.jpg",
  "2018/06/banner-solicitar-orcamento.jpg",
  "2019/01/topo-imagem-auditoriosrecife.jpg",
  // widget "Eventos Realizados"
  "2018/05/foto_evento.jpg",
  "2018/05/Curso-auxiliar-veterinário.jpg",
  "2018/05/lancamento-livro-anderson_1.jpg",
  "2018/05/IMG_3773.jpg",
]) if (existsSync(join(RAW_MEDIA, k))) usedMedia.add(k);

// banners do hero recriados sem texto (gerados no Codex) — não vêm do WordPress, já vivem em /media-src
for (const k of [
  "2026/12/hero-estacionamento-auditorios-recife.jpg",
  "2026/12/hero-palestrante-auditorio-recife.jpg",
  "2026/12/hero-treinamento-espaco-inspirador.jpg",
]) if (existsSync(join("media-src", k))) usedMedia.add(k);

// copia só a mídia usada para /media-src (fonte versionada do pipeline)
let copied = 0;
for (const key of usedMedia) {
  const from = join(RAW_MEDIA, key);
  const to = join("media-src", key);
  if (!existsSync(to)) {
    mkdirSync(dirname(to), { recursive: true });
    copyFileSync(from, to);
    copied++;
  }
}
writeJson("media-used.json", [...usedMedia].sort());
console.log(`✓ ${usedMedia.size} mídias referenciadas (${copied} copiadas para media-src/)`);
