import { html, raw, json, attr, type Raw } from "../lib/html.ts";
import { site, abs, whatsappUrl } from "../lib/data.ts";
import { defaultOg } from "../lib/seo.ts";
import { icon } from "./icons.ts";
import { siteLogo } from "../lib/media.ts";
import { miniContactForm } from "./components.ts";

export type Assets = { css: string; js: string };
let ASSETS: Assets = { css: "/assets/app.css", js: "/assets/app.js" };
export const setAssets = (a: Assets) => (ASSETS = a);

export type PageMeta = {
  path: string;
  title: string; // sem o sufixo da marca
  description: string;
  image?: string | null; // URL absoluta ou relativa
  type?: "website" | "article";
  noindex?: boolean;
  jsonld?: unknown;
  preload?: Raw;
  published?: string;
  modified?: string;
  bodyClass?: string;
  fullTitle?: boolean; // usa o título exatamente como veio
};

// Mesmo menu do site original
const NAV = [
  { href: "/locacao-auditorios/", label: "Auditórios" },
  { href: "/solicite-um-orcamento/", label: "Solicite um orçamento", cta: true },
  { href: "/blog/", label: "Blog" },
  { href: "/depoimentos/", label: "Depoimentos" },
  { href: "/faqs/", label: "FAQs" },
  { href: "/contato/", label: "Contato" },
];

const SPECULATION = {
  prerender: [{ source: "document", where: { and: [{ href_matches: "/*" }, { not: { href_matches: "/api/*" } }, { not: { selector_matches: "[rel~=nofollow], [download]" } }] }, eagerness: "moderate" }],
  prefetch: [{ source: "list", urls: ["/locacao-auditorios/", "/solicite-um-orcamento/"], eagerness: "eager" }],
};

function head(m: PageMeta): Raw {
  const suffix = ` | ${site.name}`;
  const title = m.fullTitle || m.title.length + suffix.length > 65 ? m.title : m.title + suffix;
  const url = abs(m.path);
  const image = m.image ? (m.image.startsWith("http") ? m.image : abs(m.image)) : defaultOg();
  return html`<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<meta name="description" content="${m.description}">
<link rel="canonical" href="${url}">
<meta name="robots" content="${m.noindex ? "noindex, follow" : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"}">
<meta name="theme-color" content="#1B244F">
<meta name="color-scheme" content="light">
<meta name="format-detection" content="telephone=no">
<link rel="preload" href="/fonts/bricolage-grotesque.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/instrument-sans.woff2" as="font" type="font/woff2" crossorigin>
${m.preload ?? ""}
<link rel="stylesheet" href="${ASSETS.css}">
<script type="module" src="${ASSETS.js}"></script>
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/icon-192.png" sizes="192x192" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="alternate" type="application/rss+xml" title="Blog do ${site.name}" href="/feed.xml">
<link rel="alternate" type="text/plain" title="Resumo para IAs" href="/llms.txt">
<meta property="og:locale" content="pt_BR">
<meta property="og:site_name" content="${site.name}">
<meta property="og:type" content="${m.type ?? "website"}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${m.description}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
${m.published ? html`<meta property="article:published_time" content="${m.published}">` : ""}
${m.modified ? html`<meta property="article:modified_time" content="${m.modified}">` : ""}
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${m.description}">
<meta name="twitter:image" content="${image}">
<meta name="geo.region" content="BR-PE">
<meta name="geo.placename" content="Recife">
<meta name="geo.position" content="${site.geo.lat};${site.geo.lng}">
<meta name="ICBM" content="${site.geo.lat}, ${site.geo.lng}">
${m.jsonld ? html`<script type="application/ld+json">${json(m.jsonld)}</script>` : ""}
<script type="speculationrules">${json(SPECULATION)}</script>
</head>`;
}

function header(path: string): Raw {
  const current = (href: string) => (path.startsWith(href) || (href === "/locacao-auditorios/" && path.startsWith("/auditorio/")) ? raw(' aria-current="page"') : raw(""));
  const tagline = "Locação de auditórios e salas para cursos, treinamentos e eventos em Recife-PE";
  return html`<a class="skip" href="#conteudo">Pular para o conteúdo</a>
<div class="topbar">
  <div class="wrap topbar__in">
    ${path === "/" ? html`<h1 class="topbar__tag">${tagline}</h1>` : html`<p class="topbar__tag">${tagline}</p>`}
    <p class="topbar__fone">Fone: <a href="tel:${site.phones.landline.tel}">${site.phones.landline.display}</a></p>
  </div>
</div>
<header class="hdr" data-header>
  <div class="hdr__in wrap">
    <a class="hdr__brand" href="/" title="Página inicial">${siteLogo("brand-logo")}</a>
    <nav class="hdr__nav" id="menu" aria-label="Principal" data-menu>
      <ul>${NAV.map((n) => html`<li><a href="${n.href}"${n.cta ? raw(' class="hdr__cta"') : ""}${current(n.href)}>${n.label}</a></li>`)}</ul>
      <div class="hdr__menu-extra">
        <a class="hdr__tel" href="tel:${site.phones.landline.tel}">${icon("phone")} ${site.phones.landline.display}</a>
        <a class="hdr__tel" href="${whatsappUrl()}" target="_blank" rel="noopener">${icon("whatsapp")} ${site.phones.mobile.display}</a>
      </div>
    </nav>
    <div class="hdr__actions">
      <p class="hdr__phones">${icon("phone")}<span><a href="tel:${site.phones.landline.tel}">(81) 3221.2867</a> <span aria-hidden="true">|</span> <a href="${whatsappUrl()}" target="_blank" rel="noopener" aria-label="WhatsApp (81) 99223-1412">9223.1412</a></span></p>
      <button class="hdr__toggle" type="button" aria-controls="menu" aria-expanded="false" data-menu-toggle><span class="sr">Abrir menu</span>${icon("menu", "i i--open")}${icon("close", "i i--close")}</button>
    </div>
  </div>
</header>`;
}

function footer(): Raw {
  const year = new Date().getFullYear();
  return html`<footer class="ftr">
  <div class="wrap ftr__grid">
    <div class="ftr__brand">
      <a href="/" title="Página inicial">${siteLogo("brand-logo brand-logo--ftr", false)}</a>
      <ul class="ftr__social">
        <li><a href="${site.social.instagram}" target="_blank" rel="noopener" aria-label="Instagram do ${site.name}">${icon("instagram")}</a></li>
        <li><a href="${site.social.facebook}" target="_blank" rel="noopener" aria-label="Facebook do ${site.name}">${icon("facebook")}</a></li>
        <li><a href="${whatsappUrl()}" target="_blank" rel="noopener" aria-label="WhatsApp do ${site.name}">${icon("whatsapp")}</a></li>
      </ul>
    </div>
    <nav class="ftr__col" aria-label="Auditórios Recife">
      <h2 class="ftr__title">Auditórios Recife</h2>
      <ul>
        <li><a href="/sobre-a-empresa/">Sobre a Empresa</a></li>
        <li><a href="/locacao-auditorios/">Auditórios para Locação</a></li>
        <li><a href="/clientes/">Parceiros</a></li>
        <li><a href="/blog/">Blog</a></li>
        <li><a href="/depoimentos/">Depoimentos</a></li>
        <li><a href="/faqs/">FAQ</a></li>
        <li><a href="/contato/">Contato</a></li>
      </ul>
    </nav>
    <div class="ftr__col">
      <h2 class="ftr__title">Canais de Atendimento</h2>
      <address>
        <p>${icon("pin")} <a href="https://www.google.com/maps/dir/?api=1&destination=${site.geo.lat},${site.geo.lng}" target="_blank" rel="noopener">${site.address.street}, ${site.address.district}, ${site.address.city}, ${site.address.state}</a></p>
        <p>${icon("whatsapp")} <a href="${whatsappUrl()}" target="_blank" rel="noopener">${site.phones.mobile.display}</a></p>
        <p>${icon("phone")} <a href="tel:${site.phones.landline.tel}">${site.phones.landline.display}</a></p>
        <p>${icon("mail")} <a href="mailto:${site.email}">${site.email}</a></p>
      </address>
    </div>
    <div class="ftr__col ftr__form">
      <h2 class="ftr__title">Entre em contato</h2>
      ${miniContactForm("ftr")}
    </div>
  </div>
  <div class="wrap ftr__bottom">
    <p>© ${year}. Todos os direitos reservados. <span aria-hidden="true">|</span> ${site.legalNote}</p>
    <p class="ftr__credit">Desenvolvido por <a href="https://www.nousdynamics.com.br/" target="_blank" rel="noopener">Nous Dynamics</a></p>
  </div>
</footer>
<div class="wa" data-wa>
  <div class="wa__bubble" role="dialog" aria-label="Mensagem do atendimento" data-wa-bubble hidden>
    <button class="wa__close" type="button" aria-label="Fechar mensagem" data-wa-close>${icon("close")}</button>
    <p><strong>Olá!</strong> Seja bem-vindo(a). Se tiver alguma dúvida, me procure. Estou à disposição para te ajudar na escolha do auditório ideal.</p>
    <a class="btn btn--wa btn--sm" href="${whatsappUrl("Olá! Vim pelo site e gostaria de ajuda para escolher o auditório.")}" target="_blank" rel="noopener">${icon("whatsapp")} Conversar agora</a>
  </div>
  <a class="wa-float" href="${whatsappUrl()}" target="_blank" rel="noopener" aria-label="Conversar no WhatsApp" data-wa-float>${icon("whatsapp")}<span>WhatsApp</span></a>
</div>`;
}

export function page(m: PageMeta, body: Raw | Raw[]): string {
  return (
    "<!doctype html>" +
    html`<html lang="pt-BR">
${head(m)}
<body${attr("class", m.bodyClass)}>
${header(m.path)}
<main id="conteudo" tabindex="-1">
${body}
</main>
${footer()}
</body>
</html>`.value
  );
}
