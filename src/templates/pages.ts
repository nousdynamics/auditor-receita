import { html, raw, json } from "../lib/html.ts";
import {
  site, rooms, posts, faqs, partners, pages, roomUrl, postUrl, categoryUrl, abs, money, unitLabel,
  fmtDate, whatsappUrl, categoryName, plain, type Room, type Post,
} from "../lib/data.ts";
import { picture, imgUrl, ogUrl, preloadImage, hydrateContentImages, logoImg } from "../lib/media.ts";
import { graph, businessNode, websiteNode, webPageNode, roomNodes, postNode, faqNode, videoNode, defaultOg, type Crumb } from "../lib/seo.ts";
import { page } from "./layout.ts";
import { icon } from "./icons.ts";
import {
  banner, searchBar, shell, roomGrid, roomCard, roomMeta, priceText, listControls, featuredWidget, recentPostsWidget,
  blogSearchWidget, eventsWidget, quoteWidget, postCard, postTagsLinks, shareLinks, faqList, reviewCard, testimonialVideo,
  BENEFITS, logoMarquee, youtube, mapEmbed, contactList, quoteForm, contactForm, breadcrumbs, lightbox, BANNER_SIZES,
} from "./components.ts";
import { seatSvg } from "../shared/seats.ts";

const maxCap = Math.max(...rooms.map((r) => r.capacity));
const minCap = Math.min(...rooms.map((r) => r.capacity));

/** Imagens de topo do site original, por página. */
const BANNERS = {
  rooms: "2018/06/banner-auditorio.jpg",
  room: "2019/01/topo-imagem-auditoriosrecife.jpg",
  blog: "2018/06/banner-blog-auditorios-recife_ok.jpg",
  contact: "2018/06/banner-contato-auditoriosrecife.jpg",
  testimonials: "2018/06/depoimentos_auditoriosrecife.jpg",
  faq: "2018/06/banner-faq.jpg",
  quote: "2018/06/banner-solicitar-orcamento.jpg",
  search: "2018/06/banner-pesquisar-auditorio_ok.jpg",
  about: "2019/01/Fachada-Auditorios-Recife-1.jpg",
};
const bannerPreload = (key: string) => preloadImage(key, BANNER_SIZES);

/** Ordem da vitrine: salas em destaque primeiro, depois por capacidade. */
const showcase = [...rooms].sort((a, b) => Number(b.featured) - Number(a.featured) || b.capacity - a.capacity);

/* =================================================================== HOME */
/**
 * Banners do hero: as artes originais tinham o texto "queimado" na imagem.
 * Foram recriadas sem texto (Codex) e o texto virou HTML real — lido por Google e IAs.
 * side: lado em que o texto fica no desktop (o lado "limpo" da arte).
 * focus: recorte da imagem no celular, onde a arte fica em cima e o texto embaixo.
 */
type Slide = {
  key: string; alt: string; side: "start" | "end"; focus: string; mod?: string;
  title: ReturnType<typeof html>; text: string; note?: string;
  cta: { label: string; href: string; external?: boolean };
};
const SLIDES: Slide[] = [
  {
    key: "2026/12/hero-estacionamento-auditorios-recife.jpg",
    alt: "Cliente sorrindo e fazendo sinal de positivo no estacionamento do Auditórios Recife, no Espinheiro",
    side: "start", focus: "78% 50%", mod: "park",
    title: html`Estacionamento <span class="slide__sub">disponível para clientes</span>`,
    text: "São 35 vagas no próprio local, no Espinheiro, para quem vem ao seu curso, treinamento ou evento.",
    note: "*Consulte a tabela de preço.",
    cta: { label: "Consultar valores", href: whatsappUrl("Olá! Gostaria de saber os valores do estacionamento do Auditórios Recife."), external: true },
  },
  {
    key: "2026/12/hero-palestrante-auditorio-recife.jpg",
    alt: "Palestrante com microfone em auditório com cadeiras universitárias no Auditórios Recife",
    side: "end", focus: "30% 50%",
    title: html`Por que realizar seu evento no <span class="slide__hl">Auditórios Recife?</span>`,
    text: `Auditórios e salas de ${minCap} a ${maxCap} pessoas no Espinheiro, com projetor, som, Wi-Fi, café e água inclusos. Proposta em até 1 hora.`,
    cta: { label: "Conhecer os motivos", href: "/por-que-realizar-seu-evento-no-auditorios-recife-e-a-melhor-escolha/" },
  },
  {
    key: "2026/12/hero-treinamento-espaco-inspirador.jpg",
    alt: "Instrutora apresentando treinamento em sala com quadro branco",
    side: "end", focus: "22% 50%",
    title: html`Faça seu evento em um espaço <span class="slide__hl">inspirador</span>`,
    text: "Salas de treinamento, reunião e auditórios climatizados para cursos, palestras e workshops em Recife.",
    cta: { label: "Ver auditórios e salas", href: "/locacao-auditorios/" },
  },
];
const SLIDE_SIZES = "100vw";

const secHead = (o: { pre: string; title: string; lead?: string; id: string; light?: boolean }) => html`<header class="shead${o.light ? " shead--light" : ""}">
  <h2 class="shead__title" id="${o.id}"><span class="shead__pre">${o.pre}</span> <span class="shead__main">${o.title}</span></h2>
  ${o.lead ? html`<p class="shead__lead">${o.lead}</p>` : ""}
</header>`;

export function home(): string {
  const description = `Aluguel de auditórios e salas de treinamento e reunião em Recife (Espinheiro), de ${minCap} a ${maxCap} pessoas. Projetor, som, Wi-Fi, café e água inclusos. Orçamento em até 1 hora.`;
  const latest = posts.slice(0, 3);
  return page(
    {
      path: "/",
      title: "Auditórios Recife — Locação de auditórios e salas para cursos, treinamentos e eventos em Recife-PE",
      fullTitle: true,
      description,
      image: defaultOg(),
      bodyClass: "is-home",
      preload: preloadImage(SLIDES[0].key, SLIDE_SIZES),
      jsonld: graph(
        businessNode(), websiteNode(),
        webPageNode({ path: "/", title: "Locação de auditórios e salas em Recife", description }),
        { "@type": "ItemList", name: "Alguns dos nossos auditórios", itemListElement: showcase.map((r, i) => ({ "@type": "ListItem", position: i + 1, url: abs(roomUrl(r)), name: r.title })) },
        videoNode(),
      ),
    },
    [
      // 1. slider de banners (artes do site original recriadas sem texto + texto em HTML)
      html`<section class="slider" aria-roledescription="carrossel" aria-label="Destaques" data-slider>
  <div class="slider__track" data-slider-track>
    ${SLIDES.map((s, i) => html`<div class="slide slide--${s.side}${s.mod ? ` slide--${s.mod}` : ""}" role="group" aria-roledescription="slide" aria-label="${i + 1} de ${SLIDES.length}" style="--focus: ${s.focus}" data-slide>
      ${picture(s.key, { alt: s.alt, sizes: SLIDE_SIZES, priority: i === 0, width: 1600, class: "slide__media" })}
      <div class="slide__in">
        <div class="slide__copy">
          <h2 class="slide__title">${s.title}</h2>
          <p class="slide__text">${s.text}</p>
          ${s.note ? html`<p class="slide__note">${s.note}</p>` : ""}
          <a class="btn btn--accent slide__cta" href="${s.cta.href}"${s.cta.external ? raw(' target="_blank" rel="noopener"') : ""}>${s.cta.label} ${icon("arrow")}</a>
        </div>
      </div>
    </div>`)}
  </div>
  <button class="slider__btn slider__btn--prev" type="button" aria-label="Banner anterior" data-slider-prev>${icon("chevron-left")}</button>
  <button class="slider__btn slider__btn--next" type="button" aria-label="Próximo banner" data-slider-next>${icon("chevron")}</button>
  <div class="slider__dots" role="tablist" aria-label="Escolher banner">${SLIDES.map((_, i) => html`<button type="button" role="tab" aria-label="Banner ${i + 1}" aria-selected="${i === 0 ? "true" : "false"}" data-slider-dot="${i}"><span></span></button>`)}</div>
</section>`,
      // 2. busca
      searchBar({ overlap: true }),
      // 3. alguns dos nossos auditórios
      html`<section class="sec sec--navy" aria-labelledby="aud-t">
  <div class="wrap">
    ${secHead({ pre: "Alguns dos nossos", title: "Auditórios", lead: "Encontre o melhor auditório para realização do seu curso, treinamento ou evento.", id: "aud-t", light: true })}
    ${roomGrid(showcase.slice(0, 9))}
    <p class="sec__more"><a class="btn btn--accent" href="/locacao-auditorios/">Ver todos os auditórios e salas ${icon("arrow")}</a></p>
  </div>
</section>`,
      // 4. depoimento
      html`<section class="sec testi" aria-labelledby="testi-t">
  <div class="wrap testi__in">
    <figure class="testi__quote" data-reveal>
      <span class="testi__mark" aria-hidden="true">${icon("quote")}</span>
      <h2 class="sr" id="testi-t">Depoimento</h2>
      <blockquote><p>A melhor estrutura para realização de treinamentos em Recife. Estrutura totalmente diferenciada.</p></blockquote>
      <figcaption><strong>Danilo</strong><span>Maratá</span></figcaption>
      <a class="link-more" href="/depoimentos/">Ver todos os depoimentos ${icon("arrow")}</a>
    </figure>
    <div class="testi__video" data-reveal style="--i:1">${testimonialVideo(false)}</div>
  </div>
</section>`,
      // 5. nossos benefícios
      html`<section class="sec sec--paper" aria-labelledby="ben-t">
  <div class="wrap">
    ${secHead({ pre: "Nossos", title: "Benefícios", lead: "Confira as vantagens de utilizar as estruturas do Auditórios Recife.", id: "ben-t" })}
    <ul class="benefits">
      ${BENEFITS.map((b, i) => html`<li class="benefit" data-reveal style="--i:${i % 4}">
        <span class="benefit__icon">${icon(b.icon)}</span>
        <h3>${b.title}</h3>
        <p>${b.text}</p>
      </li>`)}
      <li class="benefit benefit--photo" data-reveal style="--i:3" aria-hidden="true">${picture("2019/01/Area-de-convivencia-Lateral.jpg", { alt: "", sizes: "(min-width: 60rem) 25vw, 50vw", ratio: "1/1", width: 800 })}</li>
    </ul>
  </div>
</section>`,
      // 6. alguns dos nossos clientes
      html`<section class="sec clients" aria-labelledby="cli-t">
  <div class="wrap">
    ${secHead({ pre: "Alguns dos nossos", title: "Clientes", lead: "Confira alguns dos nossos clientes que utilizaram nossos espaços.", id: "cli-t" })}
  </div>
  ${logoMarquee()}
</section>`,
      // 7. fique por dentro — novidades
      html`<section class="sec sec--paper" aria-labelledby="news-t">
  <div class="wrap">
    ${secHead({ pre: "Fique por dentro", title: "Novidades", id: "news-t" })}
    <div class="posts posts--3">${latest.map((p, i) => postCard(p, i))}</div>
    <p class="sec__more"><a class="btn btn--navy" href="/blog/">Ver todos os artigos ${icon("arrow")}</a></p>
  </div>
</section>`,
      // 8. solicite um orçamento
      ctaQuote(),
    ],
  );
}

/** Chamada "Solicite um orçamento" sobre a foto do Recife Antigo (mesmo fundo do original). */
const ctaQuote = () => html`<section class="cta" aria-labelledby="cta-t">
  ${picture("2018/06/Banner_proposta_Recife_Antigo_auditoriosrecife.jpg", { alt: "", sizes: "100vw", width: 1600, class: "cta__bg" })}
  <div class="wrap cta__in" data-reveal>
    <h2 id="cta-t" class="cta__title">Solicite um orçamento</h2>
    <p>Receba a sua proposta em no máximo 1 hora.</p>
    <div class="cta__actions">
      <a class="btn btn--accent btn--lg" href="/solicite-um-orcamento/">Clique aqui e solicite o seu orçamento</a>
      <a class="btn btn--wa btn--lg" href="${whatsappUrl("Olá! Gostaria de solicitar um orçamento.")}" target="_blank" rel="noopener">${icon("whatsapp")} Clique aqui e solicite pelo WhatsApp</a>
    </div>
  </div>
</section>`;

/* ========================================================== AUDITÓRIOS */
export function roomsIndex(): string {
  const path = "/locacao-auditorios/";
  const description = `Conheça os ${rooms.length} auditórios e salas para locação no Espinheiro, Recife: de ${minCap} a ${maxCap} pessoas, com capacidade, área e preço por turno, diária ou hora.`;
  const crumbs = [{ name: "Auditórios", path }];
  return page(
    {
      path, title: "Conheça nossos auditórios para locação em Recife", description,
      image: ogUrl(rooms[0].images[0]),
      preload: bannerPreload(BANNERS.rooms),
      jsonld: graph(
        businessNode(),
        webPageNode({ path, title: "Auditórios e salas para locação em Recife", description, type: "CollectionPage", crumbs }),
        { "@type": "ItemList", name: "Auditórios e salas", numberOfItems: rooms.length, itemListElement: showcase.map((r, i) => ({ "@type": "ListItem", position: i + 1, url: abs(roomUrl(r)), name: r.title })) },
      ),
    },
    shell({
      banner: banner({ image: BANNERS.rooms, title: "Conheça nossos Auditórios", crumbs }),
      live: true,
      main: [listControls(rooms.length), roomGrid(showcase, 2, "rooms rooms--2")],
      aside: featuredWidget(undefined, 3),
    }),
  );
}

/* ================================================================ SALA */
export function roomPage(r: Room): string {
  const path = roomUrl(r);
  const crumbs = [{ name: "Auditórios", path: "/locacao-auditorios/" }, { name: r.title, path }];
  const priceTxt = r.prices.map((p) => `${money(p.value)} por ${unitLabel(p.unit)}`).join(" ou ");
  const description = `${r.title} para locação em Recife: até ${r.capacity} pessoas, ${priceTxt.replace(" por ", "/").replace(" por ", "/")}. Projetor, som, Wi-Fi e café inclusos.`;
  const similar = [...rooms].filter((o) => o.slug !== r.slug).sort((a, b) => Math.abs(a.capacity - r.capacity) - Math.abs(b.capacity - r.capacity)).slice(0, 2);
  const gallery = r.images;
  const address = `${site.address.street} - ${site.address.district}, ${site.address.city} - ${site.address.state}, ${site.address.postalCode}`;
  return page(
    {
      path, title: `${r.title} — locação em Recife`, description,
      image: ogUrl(r.images[0]),
      preload: preloadImage(r.images[0], "(min-width: 75rem) 46rem, 100vw"),
      modified: r.modified,
      jsonld: graph(businessNode(), webPageNode({ path, title: r.title, description, crumbs, modified: r.modified, image: abs(imgUrl(r.images[0], 1200)) }), roomNodes(r)),
    },
    [
      shell({
        banner: html`<section class="banner banner--plain" aria-label="Topo da página">
  ${picture(BANNERS.room, { alt: "", sizes: BANNER_SIZES, width: 1600, class: "banner__img" })}
  <div class="wrap banner__in"><p class="banner__title">${r.kind === "reuniao" ? "Salas de reunião" : "Auditórios"} para locação</p>${breadcrumbs(crumbs)}</div>
</section>`,
        main: html`<article class="prop">
  <header class="prop__head">
    <div>
      <h1 class="prop__title" data-split>${r.title}</h1>
      <p class="prop__addr">${icon("pin")} ${address}</p>
    </div>
    <p class="prop__price"><span>Locação</span><strong>${priceText(r)}</strong></p>
  </header>
  <div class="gallery" data-gallery>
    ${gallery.slice(0, 5).map((k, i) => html`<a class="gallery__item${i === 0 ? " gallery__item--main" : ""}" href="${imgUrl(k, 1600)}" data-gallery-item data-index="${i}">${picture(k, { alt: `${r.title} — foto ${i + 1}`, sizes: i === 0 ? "(min-width: 75rem) 46rem, 100vw" : "(min-width: 75rem) 15rem, 50vw", priority: i === 0, width: i === 0 ? 1200 : 480 })}</a>`)}
    ${gallery.length > 5 ? html`<button class="gallery__all btn btn--light btn--sm" type="button" data-gallery-open>${icon("expand")} Ver as ${gallery.length} fotos</button>` : ""}
    <template data-gallery-list>${json(gallery.map((k, i) => ({ src: imgUrl(k, 1600), avif: imgUrl(k, 1600, "avif"), alt: `${r.title} — foto ${i + 1}` })))}</template>
  </div>
  ${roomMeta(r, "rmeta rmeta--lg")}
  <section class="prop__sec" aria-labelledby="desc-t">
    <h2 id="desc-t" class="prop__h">Descrição</h2>
    <div class="prose">${raw(hydrateContentImages(r.html.replace(/<(\/?)h4>/g, "<$1h3>"), "(min-width: 75rem) 46rem, 100vw"))}</div>
  </section>
  ${r.details.length ? html`<section class="prop__sec" aria-labelledby="det-t">
    <h2 id="det-t" class="prop__h">Detalhes Adicionais</h2>
    <dl class="details">${r.details.map((d) => html`<div><dt>${d.label}</dt><dd>${d.value}</dd></div>`)}</dl>
  </section>` : ""}
  ${r.features.length ? html`<section class="prop__sec" aria-labelledby="feat-t">
    <h2 id="feat-t" class="prop__h">Itens Inclusos</h2>
    <ul class="checks">${r.features.map((f) => html`<li>${icon("check")} ${f}</li>`)}</ul>
  </section>` : ""}
  ${r.videos.length ? html`<section class="prop__sec" aria-labelledby="vid-t">
    <h2 id="vid-t" class="prop__h">Vídeo</h2>
    ${r.videos.map((v) => youtube(v, r.images[0]))}
  </section>` : ""}
  <section class="prop__sec" aria-labelledby="loc-t">
    <h2 id="loc-t" class="prop__h">Localização</h2>
    <p class="muted prop__note">${site.address.street}, ${site.address.district}. ${site.address.reference}.</p>
    ${mapEmbed()}
  </section>
  <section class="prop__sec" aria-labelledby="sim-t">
    <h2 id="sim-t" class="prop__h">Outros Auditórios</h2>
    <div class="rooms rooms--2">${similar.map((o, i) => roomCard(o, i, 3))}</div>
  </section>
</article>`,
        aside: [quoteWidget(r), featuredWidget(r.slug, 2), eventsWidget()],
      }),
      lightbox(),
    ],
  );
}

/* ================================================================ BLOG */
const blogAside = (exclude?: string) => [blogSearchWidget(), recentPostsWidget(exclude), featuredWidget(undefined, 2, "Auditórios em Destaques")];
const PAGE_SIZE = 10;

function blogList(o: { path: string; title: string; heading: string; list: Post[]; crumbs: Crumb[]; description: string }) {
  return page(
    {
      path: o.path, title: o.title, description: o.description,
      image: o.list[0]?.cover ? ogUrl(o.list[0].cover) : null,
      preload: bannerPreload(BANNERS.blog),
      jsonld: graph(
        webPageNode({ path: o.path, title: o.title, description: o.description, type: "CollectionPage", crumbs: o.crumbs }),
        { "@type": "Blog", "@id": abs("/blog/") + "#blog", name: `Blog do ${site.name}`, url: abs("/blog/"), inLanguage: "pt-BR", blogPost: o.list.slice(0, 20).map((p) => ({ "@type": "BlogPosting", headline: p.title, url: abs(postUrl(p)), datePublished: p.published })) },
      ),
    },
    shell({
      banner: banner({ image: BANNERS.blog, title: o.heading, crumbs: o.crumbs }),
      main: html`<p class="blog__status" aria-live="polite" data-post-status></p>
<div class="posts posts--list" data-posts data-page-size="${PAGE_SIZE}">${o.list.map((p, i) => postCard(p, i, 2))}</div>
${o.list.length > PAGE_SIZE ? html`<p class="sec__more"><button class="btn btn--navy" type="button" data-more hidden>Carregar mais artigos</button></p>` : ""}`,
      aside: blogAside(),
    }),
  );
}

export const blogIndex = () =>
  blogList({
    path: "/blog/", title: "Blog — eventos, treinamentos e reuniões", heading: "Blog",
    description: "Artigos sobre organização de eventos corporativos, treinamentos, oratória, networking e locação de auditórios em Recife.",
    list: posts, crumbs: [{ name: "Blog", path: "/blog/" }],
  });

export const categoryPage = (slug: string) => {
  const name = categoryName(slug);
  const list = posts.filter((p) => p.categories.includes(slug));
  return blogList({
    path: categoryUrl(slug), title: `${name} — artigos do blog`, heading: name,
    description: `Artigos do blog do Auditórios Recife sobre ${name.toLowerCase()}: dicas práticas para eventos, treinamentos e reuniões em Recife.`,
    list, crumbs: [{ name: "Blog", path: "/blog/" }, { name, path: categoryUrl(slug) }],
  });
};

export function postPage(p: Post): string {
  const path = postUrl(p);
  const crumbs = [{ name: "Blog", path: "/blog/" }, { name: p.title, path }];
  const description = p.excerpt.length > 60 ? p.excerpt.slice(0, 158).replace(/\s+\S*$/, "") + (p.excerpt.length > 158 ? "…" : "") : plain(p.html).slice(0, 155) + "…";
  return page(
    {
      path, title: p.title, description, type: "article",
      image: p.cover ? ogUrl(p.cover) : null,
      preload: p.cover ? preloadImage(p.cover, "(min-width: 75rem) 46rem, 100vw") : bannerPreload(BANNERS.blog),
      published: p.published, modified: p.modified,
      jsonld: graph(webPageNode({ path, title: p.title, description, crumbs }), postNode(p)),
      bodyClass: "is-post",
    },
    [
      html`<div class="progress" aria-hidden="true" data-progress></div>`,
      shell({
        banner: html`<section class="banner banner--slim" aria-label="Topo da página">
  ${picture(BANNERS.blog, { alt: "", sizes: BANNER_SIZES, width: 1600, class: "banner__img" })}
  <div class="wrap banner__in"><p class="banner__title">Blog</p>${breadcrumbs(crumbs)}</div>
</section>`,
        main: html`<article class="article">
  <header class="article__head">
    <p class="article__meta"><time datetime="${p.published}">${fmtDate(p.published)}</time>${p.categories.length ? html`<span>Em ${p.categories.slice(0, 3).map((c, j) => html`${j ? ", " : ""}<a href="${categoryUrl(c)}">${categoryName(c)}</a>`)}</span>` : ""}<span>${p.readingMinutes} min de leitura</span></p>
    <h1 class="article__title" data-split>${p.title}</h1>
    <p class="article__by">${icon("user")} Por <strong>${site.name}</strong></p>
  </header>
  ${p.cover ? html`<div class="article__cover">${picture(p.cover, { alt: "", sizes: "(min-width: 75rem) 46rem, 100vw", priority: true, width: 1200 })}</div>` : ""}
  <div class="prose" data-prose>${raw(hydrateContentImages(p.html, "(min-width: 75rem) 46rem, 100vw"))}</div>
  <footer class="article__foot">
    <div class="tags">${postTagsLinks(p)}</div>
    ${shareLinks(abs(path), p.title)}
  </footer>
</article>`,
        aside: blogAside(p.slug),
      }),
    ],
  );
}

/* ========================================================= DEPOIMENTOS */
export function testimonialsPage(): string {
  const path = "/depoimentos/";
  const description = "Depoimentos de clientes do Auditórios Recife: vídeo do Danilo, da Maratá, e comentários no Google sobre estrutura, atendimento e localização.";
  const crumbs = [{ name: "Depoimentos", path }];
  return page(
    { path, title: "Depoimentos de clientes", description, preload: bannerPreload(BANNERS.testimonials), jsonld: graph(businessNode(), webPageNode({ path, title: "Depoimentos", description, crumbs }), videoNode()) },
    shell({
      banner: banner({ image: BANNERS.testimonials, title: "Depoimentos", crumbs }),
      main: html`<section class="dep" aria-labelledby="dep-v">
  <h2 id="dep-v" class="page__h">Depoimento Danilo – Empresa Maratá</h2>
  <div class="dep__video">
    ${testimonialVideo(false)}
    <p>Se liga no que o nosso amigo da <strong>@marataoficial</strong>, empresa que, há mais de vinte anos consecutivos, se mantém entre as cinco melhores do ranking nacional das “100 maiores Indústrias de Café” associadas à ABIC, fala sobre o Auditórios Recife.</p>
  </div>
</section>
<section aria-labelledby="dep-g">
  <h2 id="dep-g" class="page__h">Comentários dos clientes no Google</h2>
  <div class="reviews">${site.reviews.map((r, i) => reviewCard(r, i))}</div>
</section>`,
      aside: featuredWidget(undefined, 3),
    }),
  );
}

/* ================================================================ FAQ */
export function faqPage(): string {
  const path = "/faqs/";
  const description = "Perguntas frequentes sobre locação de auditórios no Auditórios Recife: equipamentos, coffee break, pagamento, cancelamento, reserva e localização.";
  const crumbs = [{ name: "FAQs", path }];
  return page(
    { path, title: "FAQs — dúvidas sobre locação de auditórios", description, preload: bannerPreload(BANNERS.faq), jsonld: graph(webPageNode({ path, title: "Perguntas frequentes", description, crumbs }), faqNode(faqs)) },
    shell({
      banner: banner({ image: BANNERS.faq, title: "FAQs", crumbs }),
      main: faqList(faqs, 0),
      aside: featuredWidget(undefined, 3),
    }),
  );
}

/* ============================================================ CONTATO */
export function contactPage(): string {
  const path = "/contato/";
  const description = `Fale com o Auditórios Recife: ${site.phones.landline.display}, WhatsApp ${site.phones.mobile.display}, ${site.email}. ${site.address.street}, ${site.address.district}, Recife-PE.`;
  const crumbs = [{ name: "Contato", path }];
  return page(
    { path, title: "Contato e localização", description, preload: bannerPreload(BANNERS.contact), jsonld: graph(businessNode(), webPageNode({ path, title: "Contato", description, crumbs, type: "ContactPage" })) },
    shell({
      banner: banner({ image: BANNERS.contact, title: "Contato", crumbs }),
      main: html`<div class="contact">
  <div class="card-form"><h2 class="page__h">Envie uma mensagem</h2>${contactForm()}</div>
  <div class="contact__info">${contactList()}</div>
</div>
<div class="contact__map">${mapEmbed()}</div>`,
    }),
  );
}

/* =============================================================== SOBRE */
export function aboutPage(): string {
  const path = "/sobre-a-empresa/";
  const description = "Conheça o Auditórios Recife: locação de auditórios e salas de treinamento no Espinheiro, com estrutura completa e liberdade para escolher o coffee break.";
  const crumbs = [{ name: "Sobre a empresa", path }];
  return page(
    { path, title: "Sobre a empresa", description, modified: pages.sobre.modified, preload: bannerPreload(BANNERS.about), jsonld: graph(businessNode(), webPageNode({ path, title: "Sobre o Auditórios Recife", description, crumbs, type: "AboutPage" })) },
    shell({
      banner: banner({ image: BANNERS.about, title: "Sobre a empresa", crumbs }),
      main: html`<div class="prose">${raw(pages.sobre.html.replace(/^<p>Sobre a empresa<\/p>/, ""))}</div>`,
      aside: featuredWidget(undefined, 3),
    }),
  );
}

/* ============================================================ CLIENTES */
export function clientsPage(): string {
  const path = "/clientes/";
  const description = `Parceiros e clientes que já realizaram eventos e treinamentos no Auditórios Recife, como ${partners.slice(0, 5).map((p) => p.name).join(", ")} e outros.`;
  const crumbs = [{ name: "Parceiros", path }];
  return page(
    { path, title: "Parceiros e clientes", description, preload: bannerPreload(BANNERS.search), jsonld: graph(webPageNode({ path, title: "Parceiros e clientes do Auditórios Recife", description, crumbs })) },
    shell({
      banner: banner({ image: BANNERS.search, title: "Parceiros", crumbs }),
      main: html`<p class="page__lead">Empresas que já utilizaram nossos espaços para treinamentos, convenções, cursos e reuniões.</p>
<ul class="logos">${partners.map((p, i) => html`<li data-reveal style="--i:${i % 4}">${logoImg(p.logo, p.name)}</li>`)}</ul>`,
      aside: featuredWidget(undefined, 3),
    }),
  );
}

/* =========================================================== ORÇAMENTO */
export function quotePage(): string {
  const path = "/solicite-um-orcamento/";
  const description = "Peça o orçamento de locação de auditório ou sala em Recife. Informe data, horário e quantidade de pessoas e receba a proposta em até 1 hora.";
  const crumbs = [{ name: "Solicite um orçamento", path }];
  return page(
    { path, title: "Solicite um orçamento", description, preload: bannerPreload(BANNERS.quote), jsonld: graph(businessNode(), webPageNode({ path, title: "Solicite um orçamento", description, crumbs })) },
    shell({
      banner: banner({ image: BANNERS.quote, title: "Solicite um orçamento", crumbs }),
      main: html`<p class="page__lead">Preencha o formulário e receba a sua proposta em no máximo 1 hora.</p><div class="card-form">${quoteForm()}</div>`,
      aside: featuredWidget(undefined, 2),
    }),
  );
}

/* ================================================================ 404 */
export function notFoundPage(): string {
  return page(
    { path: "/404/", title: "Página não encontrada", description: "A página que você procura não existe ou mudou de endereço.", noindex: true },
    html`<section class="nf">
  <div class="wrap nf__in">
    <div class="nf__map" aria-hidden="true">${raw(seatSvg("auditorio", 24, 23, ""))}</div>
    <div>
      <h1 class="nf__title">Esta cadeira está vazia</h1>
      <p class="nf__lead">A página que você procura não existe ou mudou de endereço. Veja os auditórios disponíveis ou volte ao início.</p>
      <div class="nf__ctas"><a class="btn btn--accent btn--lg" href="/locacao-auditorios/">Ver auditórios</a><a class="btn btn--ghost-light btn--lg" href="/">Ir para o início</a></div>
    </div>
  </div>
</section>`,
  );
}

