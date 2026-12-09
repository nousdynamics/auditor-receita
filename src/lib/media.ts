import { media, type MediaEntry } from "./data.ts";
import { html, attr, raw, type Raw } from "./html.ts";

export const entry = (key: string): MediaEntry => {
  const m = media[key];
  if (!m) throw new Error(`Mídia não encontrada no manifesto: ${key}`);
  return m;
};

const srcset = (m: MediaEntry, ext: "avif" | "webp") => m.widths.map((w) => `${m.base}-${w}.${ext} ${w}w`).join(", ");

/** URL de uma variante WebP próxima à largura pedida. */
export function imgUrl(key: string, width = 1200, ext: "webp" | "avif" = "webp") {
  const m = entry(key);
  const w = m.widths.find((x) => x >= width) ?? m.widths[m.widths.length - 1];
  return `${m.base}-${w}.${ext}`;
}

export const ogUrl = (key: string | null | undefined) => (key && media[key]?.og) || null;

type PicOpts = {
  alt: string;
  sizes?: string;
  class?: string;
  imgClass?: string;
  priority?: boolean;
  ratio?: string; // ex.: "4/3" — recorta via CSS (object-fit)
  width?: number; // largura de referência da tag <img>
};

/** <picture> com AVIF + WebP responsivos, dimensões explícitas (sem CLS) e cor dominante como placeholder. */
export function picture(key: string, o: PicOpts): Raw {
  const m = entry(key);
  const fallbackW = m.widths.find((w) => w >= (o.width ?? 800)) ?? m.widths[m.widths.length - 1];
  const sizes = o.sizes ?? "100vw";
  const style = `${m.alpha ? "" : `background-color:${m.color};`}${o.ratio ? `aspect-ratio:${o.ratio};` : ""}`;
  return html`<picture${attr("class", o.class)}><source type="image/avif" srcset="${srcset(m, "avif")}" sizes="${sizes}"><source type="image/webp" srcset="${srcset(m, "webp")}" sizes="${sizes}"><img src="${m.base}-${fallbackW}.webp" width="${m.w}" height="${m.h}" alt="${o.alt}"${attr("class", o.imgClass)}${attr("style", style || undefined)} decoding="async"${o.priority ? raw(' fetchpriority="high"') : raw(' loading="lazy"')}></picture>`;
}

/** Logo pequeno: uma única variante WebP, sem srcset (HTML mais enxuto). */
export function logoImg(key: string, alt: string, width = 320): Raw {
  const m = entry(key);
  const w = m.widths.find((x) => x >= width) ?? m.widths[m.widths.length - 1];
  const h = Math.round((m.h / m.w) * w);
  return html`<img class="logo-img" src="${m.base}-${w}.webp" width="${w}" height="${h}" alt="${alt}" loading="lazy" decoding="async">`;
}

/** Logotipo original do site (arquivo enviado pelo cliente, sem recriação). */
export const LOGO_KEY = "2018/04/logo-auditoriosrecife-1.png";
export function siteLogo(cls = "brand-logo", eager = true): Raw {
  const m = entry(LOGO_KEY);
  const w = m.widths[m.widths.length - 1];
  return html`<picture class="${cls}"><source type="image/avif" srcset="${m.base}-${w}.avif"><img src="${m.base}-${w}.webp" width="${m.w}" height="${m.h}" alt="${"Auditórios Recife"}" decoding="async"${eager ? raw("") : raw(' loading="lazy"')}></picture>`;
}

/** Link de preload para a imagem LCP (mesmo srcset do <picture>). */
export function preloadImage(key: string, sizes: string): Raw {
  const m = entry(key);
  return html`<link rel="preload" as="image" type="image/avif" imagesrcset="${srcset(m, "avif")}" imagesizes="${sizes}" fetchpriority="high">`;
}

export function video(key: string, o: { title: string; class?: string }): Raw {
  const m = entry(key);
  const poster = m.poster ? imgUrl(m.poster, 800) : undefined;
  return html`<div class="video${o.class ? " " + o.class : ""}" style="aspect-ratio:${m.w}/${m.h}">
    <video controls playsinline preload="none"${attr("poster", poster)} width="${m.w}" height="${m.h}" title="${o.title}">
      ${(m.sources ?? []).map((s) => html`<source src="${s.src}" type="${s.type}">`)}
    </video>
    <button class="video__play" type="button" aria-label="Reproduzir vídeo: ${o.title}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg></button>
  </div>`;
}

/** Troca os marcadores <img data-media> do conteúdo importado por <picture> otimizado. */
export function hydrateContentImages(contentHtml: string, sizes = "(min-width: 60rem) 44rem, 100vw"): string {
  return contentHtml.replace(/<img data-media="([^"]+)" alt="([^"]*)">/g, (_m, key: string, alt: string) =>
    media[key] ? picture(key, { alt: alt.replace(/&quot;/g, '"'), sizes, width: 800 }).value : "",
  );
}
