import { html, raw, type Raw } from "../lib/html.ts";
import {
  site, rooms, posts, faqs, partners, KIND_LABEL, roomUrl, postUrl, money, unitLabel, fmtDate,
  categoryName, categoryUrl, whatsappUrl, type Room, type Post, type Faq, type Review, type RoomKind,
} from "../lib/data.ts";
import { picture, video, logoImg, imgUrl } from "../lib/media.ts";
import { icon } from "./icons.ts";
import type { Crumb } from "../lib/seo.ts";

/* =================================================================== base */
export const breadcrumbs = (crumbs: Crumb[]) => html`<nav class="crumbs" aria-label="Você está em">
  <ol><li><a href="/">Início</a></li>${crumbs.map((c, i) =>
    i === crumbs.length - 1 ? html`<li><span aria-current="page">${c.name}</span></li>` : html`<li><a href="${c.path}">${c.name}</a></li>`,
  )}</ol>
</nav>`;

export const BANNER_SIZES = "(min-width: 105rem) 105rem, 100vw";

/** Faixa com a imagem de topo de cada página interna (mesma imagem do site original). */
export const banner = (o: { image: string; title: string; heading?: boolean; crumbs?: Crumb[] }) => {
  const T = raw(o.heading === false ? "p" : "h1");
  return html`<section class="banner" aria-label="Topo da página">
  ${picture(o.image, { alt: "", sizes: BANNER_SIZES, priority: true, width: 1600, class: "banner__img" })}
  <div class="wrap banner__in">
    <${T} class="banner__title" data-split>${o.title}</${T}>
    ${o.crumbs ? breadcrumbs(o.crumbs) : ""}
  </div>
</section>`;
};

/* ------------------------------------------------------- busca de salas */
const KINDS_PRESENT = (["auditorio", "bancadas", "mesas", "reuniao"] as RoomKind[]).filter((k) => rooms.some((r) => r.kind === k));
const KIND_SEARCH: Record<RoomKind, string> = {
  auditorio: "Auditórios com cadeiras",
  bancadas: "Auditórios com bancadas",
  mesas: "Salas com mesas redondas",
  reuniao: "Salas de reunião",
};
const CAP_STEPS = [5, 10, 20, 30, 50, 85];

/** Barra de busca do site original (Localização · Tipo · Capacidade · Buscar).
 *  Na página de auditórios ela filtra a lista ao vivo; nas demais leva para lá. */
export const searchBar = (o: { live?: boolean; overlap?: boolean } = {}) => html`<div class="search${o.overlap ? " search--overlap" : ""}">
  <form class="wrap search__form" action="/locacao-auditorios/" method="get" role="search" aria-label="Buscar auditórios"${o.live ? raw(' id="busca" data-filters') : ""}>
    <label class="search__field search__field--local"><span>Localização principal</span>
      <select name="local"><option value="">Todas as localizações</option><option value="espinheiro">Espinheiro, Recife-PE</option></select>
    </label>
    <label class="search__field"><span>Tipo de Auditório/Salas</span>
      <select name="tipo"><option value="">Todos</option>${KINDS_PRESENT.map((k) => html`<option value="${k}">${KIND_SEARCH[k]}</option>`)}</select>
    </label>
    <label class="search__field"><span>Capacidade</span>
      <select name="pessoas"><option value="">Qualquer</option>${CAP_STEPS.map((n) => html`<option value="${n}">${n} pessoas ou mais</option>`)}</select>
    </label>
    <button class="btn btn--accent search__btn" type="submit">${icon("search")} Buscar</button>
  </form>
</div>`;

/** Estrutura das páginas internas: banner + busca + conteúdo e barra lateral. */
export const shell = (o: { banner: Raw; main: Raw | Raw[]; aside?: Raw | Raw[]; live?: boolean; mainClass?: string }) => html`${o.banner}
${searchBar({ live: o.live, overlap: true })}
<div class="wrap page${o.aside ? "" : " page--full"}">
  <div class="page__main${o.mainClass ? " " + o.mainClass : ""}">${o.main}</div>
  ${o.aside ? html`<aside class="page__aside" aria-label="Barra lateral">${o.aside}</aside>` : ""}
</div>`;

/* ================================================================= salas */
export const priceText = (r: Room) => r.prices.map((p) => `${money(p.value)} (${unitLabel(p.unit)})`).join(" / ");
const areaText = (r: Room) => (r.area ? String(r.area).replace(".", ",") : "");

export const roomMeta = (r: Room, cls = "rmeta") => html`<ul class="${cls}">
  <li>${icon("people")}<span class="rmeta__k">Capacidade</span><strong>${r.capacity} pessoas</strong></li>
  ${r.restrooms ? html`<li>${icon("bath")}<span class="rmeta__k">Banheiros</span><strong>${r.restrooms}</strong></li>` : ""}
  ${r.area ? html`<li>${icon("area")}<span class="rmeta__k">Área</span><strong>${areaText(r)} m²</strong></li>` : ""}
</ul>`;

/** Card de sala com as mesmas informações do original: destaque, nome, resumo, capacidade, banheiros, área e locação. */
export function roomCard(r: Room, i = 0, headingLevel: 2 | 3 = 3): Raw {
  const H = raw(`h${headingLevel}`);
  return html`<article class="room" data-reveal style="--i:${i % 3}" data-kind="${r.kind}" data-cap="${r.capacity}" data-price="${r.prices[0].value}" data-order="${i}">
  <a class="room__media" href="${roomUrl(r)}" tabindex="-1" aria-hidden="true">
    ${picture(r.images[0], { alt: "", sizes: "(min-width: 75rem) 23rem, (min-width: 40rem) 46vw, 100vw", ratio: "3/2", width: 800 })}
    ${r.featured ? html`<span class="room__badge">Em Destaque</span>` : ""}
    <span class="room__view">Visualizar</span>
  </a>
  <div class="room__body">
    <${H} class="room__title"><a href="${roomUrl(r)}">${r.title}</a></${H}>
    <p class="room__excerpt">${r.excerpt}</p>
    ${roomMeta(r)}
  </div>
  <p class="room__price"><span>Locação</span><strong>${priceText(r)}</strong></p>
</article>`;
}

export const roomGrid = (list: Room[], headingLevel: 2 | 3 = 3, cls = "rooms") => html`<div class="${cls}" data-rooms>${list.map((r, i) => roomCard(r, i, headingLevel))}</div>
<p class="rooms__empty" data-rooms-empty hidden>Nenhum espaço com esse filtro. Para turmas maiores que ${Math.max(...rooms.map((r) => r.capacity))} pessoas, <a href="${whatsappUrl("Olá! Preciso de espaço para um evento grande. Podem me ajudar?")}" target="_blank" rel="noopener">fale com a equipe pelo WhatsApp</a>.</p>`;

/** Controles da listagem (contagem + ordenação), como no topo da lista original. */
export const listControls = (total: number) => html`<div class="controls">
  <p class="controls__count" aria-live="polite" data-filter-count>${total} auditórios e salas</p>
  <label class="controls__sort"><span>Ordenar por</span><select name="ordem" form="busca" data-sort>
    <option value="">Padrão</option><option value="cap-desc">Maior capacidade</option><option value="cap-asc">Menor capacidade</option><option value="preco">Menor preço</option>
  </select></label>
</div>`;

/* ============================================================= sidebar */
const widget = (title: string, body: Raw, cls = "") => html`<section class="widget${cls ? " " + cls : ""}">
  <h2 class="widget__title">${title}</h2>
  ${body}
</section>`;

/** "Auditórios em Destaque" (widget da barra lateral do original). */
export const featuredWidget = (exclude?: string, n = 3, title = "Auditórios em Destaque") => {
  const list = rooms.filter((r) => r.featured && r.slug !== exclude);
  // rotação determinística por página, para não repetir sempre os mesmos
  const seed = [...(exclude ?? title)].reduce((a, c) => a + c.charCodeAt(0), 0) % list.length;
  const pick = [...list.slice(seed), ...list.slice(0, seed)].slice(0, n);
  return widget(title, html`<ul class="fw">${pick.map((r) => html`<li><a class="fw__item" href="${roomUrl(r)}">
    <span class="fw__media">${picture(r.images[0], { alt: "", sizes: "8rem", ratio: "4/3", width: 480 })}<span class="fw__badge">Em Destaque</span></span>
    <span class="fw__txt"><strong>${r.title}</strong><span>${r.capacity} pessoas · ${money(r.prices[0].value)} (${unitLabel(r.prices[0].unit)})</span></span>
  </a></li>`)}</ul>`);
};

export const recentPostsWidget = (exclude?: string) =>
  widget("Posts recentes", html`<ul class="rp-list">${posts.filter((p) => p.slug !== exclude).slice(0, 5).map((p) => html`<li><a href="${postUrl(p)}">${p.title}</a><time datetime="${p.published}">${fmtDate(p.published)}</time></li>`)}</ul>`);

export const blogSearchWidget = () =>
  widget("Pesquisar no blog", html`<form class="bsearch" action="/blog/" method="get" role="search" data-post-search-form>
    <label class="sr" for="q">Pesquisar artigos</label>
    <input id="q" name="q" type="search" placeholder="Pesquisar artigos…" autocomplete="off" data-post-search>
    <button type="submit" aria-label="Pesquisar">${icon("search")}</button>
  </form>`, "widget--search");

const EVENTS = [
  { key: "2018/05/IMG_3773.jpg", alt: "Evento realizado no Auditórios Recife" },
  { key: "2018/05/foto_evento.jpg", alt: "Participantes em evento no auditório" },
  { key: "2018/05/Curso-auxiliar-veterinário.jpg", alt: "Curso de auxiliar veterinário realizado no auditório" },
  { key: "2018/05/lancamento-livro-anderson_1.jpg", alt: "Lançamento de livro no Auditórios Recife" },
];
/** "Eventos Realizados" (galeria da barra lateral das salas). */
export const eventsWidget = () =>
  widget("Eventos Realizados", html`<ul class="ev" data-gallery>${EVENTS.map((e, i) => html`<li><a href="${imgUrl(e.key, 1600)}" data-gallery-item data-index="${i}">${picture(e.key, { alt: e.alt, sizes: "10rem", ratio: "1/1", width: 480 })}</a></li>`)}
    <template data-gallery-list>${raw(JSON.stringify(EVENTS.map((e) => ({ src: imgUrl(e.key, 1600), avif: imgUrl(e.key, 1600, "avif"), alt: e.alt }))).replace(/</g, "\\u003c"))}</template>
  </ul>`);

export const quoteWidget = (r?: Room) => widget("Solicite um Orçamento", quoteForm({ compact: true, room: r }), "widget--form");

/* ================================================================ blog */
export function postCard(p: Post, i = 0, headingLevel: 2 | 3 = 3, priority = false): Raw {
  const H = raw(`h${headingLevel}`);
  return html`<article class="post" data-reveal style="--i:${i % 3}" data-post data-title="${(p.title + " " + p.excerpt).toLowerCase()}">
  <a class="post__media" href="${postUrl(p)}" tabindex="-1" aria-hidden="true">${p.cover ? picture(p.cover, { alt: "", sizes: "(min-width: 60rem) 24rem, (min-width: 40rem) 46vw, 100vw", ratio: "16/10", width: 800, priority }) : html`<span class="post__ph">${icon("seat")}</span>`}</a>
  <div class="post__body">
    <p class="post__meta"><time datetime="${p.published}">${fmtDate(p.published)}</time>${p.categories.length ? html`<span class="post__cats">Em ${p.categories.slice(0, 3).map((c, j) => html`${j ? ", " : ""}<a href="${categoryUrl(c)}">${categoryName(c)}</a>`)}</span>` : ""}</p>
    <${H} class="post__title"><a href="${postUrl(p)}">${p.title}</a></${H}>
    <p class="post__excerpt">${p.excerpt}</p>
    <p class="post__by">${icon("user")} Por <strong>${site.name}</strong></p>
  </div>
</article>`;
}

export const postTagsLinks = (p: Post) => html`${p.categories.map((c) => html`<a class="tag" href="${categoryUrl(c)}">${categoryName(c)}</a>`)}`;

export const shareLinks = (url: string, title: string) => html`<div class="share">
  <span>Compartilhar</span>
  <a href="https://wa.me/?text=${encodeURIComponent(title + " " + url)}" target="_blank" rel="noopener" aria-label="Compartilhar no WhatsApp">${icon("whatsapp")}</a>
  <a href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}" target="_blank" rel="noopener" aria-label="Compartilhar no Facebook">${icon("facebook")}</a>
  <a href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}" target="_blank" rel="noopener" aria-label="Compartilhar no LinkedIn"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.75h4V21H3zM9.5 9.75h3.8v1.6h.06c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.77 2.65 4.77 6.1V21h-4v-4.98c0-1.19-.02-2.72-1.66-2.72-1.66 0-1.91 1.3-1.91 2.63V21h-4z"/></svg></a>
  <button type="button" data-copy="${url}" aria-label="Copiar link">${icon("copy")}<span class="sr">Copiar link</span></button>
</div>`;

/* ============================================================ conteúdo */
export const faqList = (list: Faq[] = faqs, open = -1) => html`<div class="faq" data-faq>
  ${list.map((f, i) => html`<details class="faq__item" id="${f.slug}"${i === open ? raw(" open") : ""}>
    <summary><h2>${f.question}</h2><span class="faq__icon" aria-hidden="true"></span></summary>
    <div class="faq__a prose">${raw(f.answerHtml)}</div>
  </details>`)}
</div>`;

export const stars = (n: number) => html`<span class="stars" role="img" aria-label="${n} de 5 estrelas">${Array.from({ length: 5 }, (_, i) => html`<svg class="i${i < n ? "" : " i--off"}" aria-hidden="true"><use href="/assets/icons.svg#star"/></svg>`)}</span>`;

export const reviewCard = (r: Review, i = 0) => html`<figure class="review" data-reveal style="--i:${i % 2}">
  <figcaption><span class="review__avatar" aria-hidden="true">${r.author.split(" ").map((w) => w[0]).slice(0, 2).join("")}</span><span><strong>${r.author}</strong><span>Comentários dos clientes no Google</span></span></figcaption>
  ${stars(r.rating)}
  <blockquote><p>${r.text}</p></blockquote>
</figure>`;

export const testimonialVideo = (caption = true) => html`<figure class="testi-video">
  ${video(site.video.src, { title: site.video.title })}
  ${caption ? html`<figcaption><strong>Danilo, da Maratá</strong> — ${site.video.description.replace(/^Danilo, da Maratá — /, "")}</figcaption>` : ""}
</figure>`;

/** "Nossos Benefícios" — os 7 itens e textos do site original. */
export const BENEFITS = [
  { icon: "grid", title: "Auditórios Variados", text: "Diversas opções de auditórios/salas de treinamentos para locação em Recife com a qualidade que só o Auditórios Recife oferece." },
  { icon: "projector", title: "Equipamentos Inclusos", text: "Os auditórios são equipados com projetor, caixa de som, internet, espaço p/ coffee break, lousa de vidro e tela de projeção. Cortesia: água mineral, internet e cafezinho." },
  { icon: "card", title: "Formas de Pagamento", text: "Escolha a melhor forma de pagamento na hora de fechar a sua locação. Trabalhamos com boleto, cartão de crédito ou pix." },
  { icon: "pin", title: "Localização", text: "Auditórios localizados próximo da Agamenon Magalhães, principal avenida de Recife. Próximo de pontos de ônibus, estacionamentos e restaurantes." },
  { icon: "support", title: "Suporte", text: "Equipe preparada para auxiliar em qualquer situação. Mais segurança e comodidade para o nosso cliente." },
  { icon: "coffee", title: "Espaço para Coffee Break", text: "Disponibilizamos um ambiente para o cliente realizar o seu coffee break. Não temos restrições para esse serviço." },
  { icon: "parking", title: "Estacionamento para 35 vagas", text: "O estacionamento conta com 35 vagas disponíveis, garantindo praticidade e conforto para os visitantes." },
];

export const logoMarquee = () => {
  const items = partners.map((p) => html`<li>${logoImg(p.logo, p.name)}</li>`);
  return html`<div class="marquee" data-marquee>
    <ul class="marquee__track">${items}</ul>
    <ul class="marquee__track" aria-hidden="true">${partners.map((p) => html`<li>${logoImg(p.logo, "")}</li>`)}</ul>
  </div>`;
};

/** Vídeo do YouTube só carrega no clique (fachada leve, sem cookies de terceiros antes da interação). */
export const youtube = (v: { title: string; youtube: string }, posterKey: string) => html`<div class="yt" data-yt="${v.youtube}" data-title="${v.title}">
  ${picture(posterKey, { alt: "", sizes: "(min-width: 60rem) 48rem, 100vw", ratio: "16/9", width: 1200 })}
  <button class="yt__play" type="button" aria-label="Assistir ao vídeo: ${v.title}">${icon("play")}</button>
  <span class="yt__label">${v.title}</span>
</div>`;

export const mapEmbed = () => html`<div class="map" data-map-embed>
  ${picture("2019/01/Estacionamento-35-carros-scaled.jpg", { alt: "Estacionamento do Auditórios Recife", sizes: "(min-width: 60rem) 50vw, 100vw", ratio: "16/9", width: 1200, imgClass: "map__ph" })}
  <div class="map__overlay">
    <button class="btn btn--light" type="button" data-map-load data-src="https://maps.google.com/maps?q=${site.geo.lat},${site.geo.lng}&z=17&hl=pt-BR&output=embed">${icon("pin")} Mostrar mapa</button>
    <a class="btn btn--ghost-light" href="https://www.google.com/maps/dir/?api=1&destination=${site.geo.lat},${site.geo.lng}" target="_blank" rel="noopener">${icon("route")} Traçar rota</a>
  </div>
</div>`;

/** Lista de contatos da página Contato (Telefone, Telefone Celular, E-mail, Endereço). */
export const contactList = () => html`<ul class="clist">
  <li>${icon("phone")}<div><strong>Telefone</strong><a href="tel:${site.phones.landline.tel}">${site.phones.landline.display}</a></div></li>
  <li>${icon("whatsapp")}<div><strong>Telefone Celular</strong><a href="${whatsappUrl()}" target="_blank" rel="noopener">${site.phones.mobile.display}</a></div></li>
  <li>${icon("mail")}<div><strong>E-mail</strong><a href="mailto:${site.email}">${site.email}</a></div></li>
  <li>${icon("pin")}<div><strong>Endereço</strong><span>${site.address.street} - ${site.address.district} - ${site.address.city}-${site.address.state} | CEP: ${site.address.postalCode}</span><button type="button" class="link" data-copy="${site.address.street}, ${site.address.district}, ${site.address.city}-${site.address.state}, ${site.address.postalCode}">Copiar endereço</button></div></li>
</ul>`;

/* ========================================================== formulários */
type FieldOpts = { name: string; label: string; type?: string; required?: boolean; autocomplete?: string; placeholder?: string; full?: boolean; inputmode?: string; min?: string };
const field = (o: FieldOpts) =>
  html`<label class="field${o.full ? " field--full" : ""}"><span>${o.label}${o.required ? html`<abbr title="obrigatório">*</abbr>` : ""}</span><input name="${o.name}" type="${o.type ?? "text"}"${o.required ? raw(" required") : ""}${o.autocomplete ? raw(` autocomplete="${o.autocomplete}"`) : ""}${o.placeholder ? raw(` placeholder="${o.placeholder}"`) : ""}${o.inputmode ? raw(` inputmode="${o.inputmode}"`) : ""}${o.min ? raw(` min="${o.min}"`) : ""}></label>`;

const formTail = (submit: string, wa = true) => html`<label class="hp" aria-hidden="true">Não preencha<input name="website" tabindex="-1" autocomplete="off"></label>
  <div class="form__foot">
    <button class="btn btn--accent" type="submit">${submit}</button>
    ${wa ? html`<button class="btn btn--ghost" type="button" data-wa-submit>${icon("whatsapp")} Enviar pelo WhatsApp</button>` : ""}
  </div>
  <p class="form__status" role="status" aria-live="polite" data-form-status></p>`;

/** Formulário de orçamento com os campos do original (+ sala de interesse, pré-selecionada a partir da página da sala). */
export const quoteForm = (o: { compact?: boolean; room?: Room } = {}) => html`<form class="form${o.compact ? " form--compact" : ""}" method="post" action="/api/lead" data-lead-form data-type="orcamento" novalidate>
  <div class="form__grid">
    ${field({ name: "nome", label: "Nome", required: true, autocomplete: "name", full: o.compact })}
    ${field({ name: "email", label: "E-mail", type: "email", required: true, autocomplete: "email", full: o.compact })}
    ${field({ name: "telefone", label: "Telefone", type: "tel", required: true, autocomplete: "tel", inputmode: "tel", placeholder: "(81) 9 0000-0000", full: o.compact })}
    ${o.compact ? "" : field({ name: "empresa", label: "Empresa", autocomplete: "organization" })}
    ${o.room
      ? html`<input type="hidden" name="sala" value="${o.room.slug}"><input type="hidden" name="sala_nome" value="${o.room.title}">`
      : html`<label class="field field--full"><span>Auditório/Sala de interesse</span><select name="sala" data-room-select>
      <option value="">Ainda não sei, quero uma indicação</option>
      ${rooms.map((r) => html`<option value="${r.slug}">${r.title}</option>`)}
    </select></label>`}
    ${field({ name: "data", label: "Data do Evento", type: "date" })}
    ${field({ name: "horario", label: "Horário", placeholder: "ex.: 8h às 12h" })}
    ${field({ name: "pessoas", label: "Quantidade de pessoas", type: "number", inputmode: "numeric", min: "1", full: o.compact })}
    <label class="field field--full"><span>Mensagem</span><textarea name="mensagem" rows="${o.compact ? 3 : 4}" placeholder="Conte o tipo de evento e o que mais precisa."></textarea></label>
  </div>
  ${formTail(o.compact ? "Solicitar orçamento" : "Enviar pedido de orçamento", !o.compact)}
</form>`;

/** Formulário de contato (Nome, E-mail, Número de Telefone, Mensagem), igual ao original. */
export const contactForm = () => html`<form class="form" method="post" action="/api/lead" data-lead-form data-type="contato" novalidate>
  <div class="form__grid">
    ${field({ name: "nome", label: "Nome", required: true, autocomplete: "name" })}
    ${field({ name: "email", label: "E-mail", type: "email", required: true, autocomplete: "email" })}
    ${field({ name: "telefone", label: "Número de Telefone", type: "tel", required: true, autocomplete: "tel", inputmode: "tel", full: true })}
    <label class="field field--full"><span>Mensagem<abbr title="obrigatório">*</abbr></span><textarea name="mensagem" rows="5" required></textarea></label>
  </div>
  ${formTail("Enviar mensagem")}
</form>`;

/** Versão compacta usada no rodapé ("Entre em contato"). */
export const miniContactForm = (id: string) => html`<form class="form form--mini" method="post" action="/api/lead" data-lead-form data-type="contato" novalidate aria-label="Entre em contato">
  <div class="form__grid">
    <label class="field"><span class="sr">Nome</span><input name="nome" required autocomplete="name" placeholder="Nome" id="${id}-nome"></label>
    <label class="field"><span class="sr">E-mail</span><input name="email" type="email" required autocomplete="email" placeholder="E-mail" id="${id}-email"></label>
    <label class="field field--full"><span class="sr">Número de Telefone</span><input name="telefone" type="tel" required autocomplete="tel" inputmode="tel" placeholder="Número de Telefone" id="${id}-tel"></label>
    <label class="field field--full"><span class="sr">Mensagem</span><textarea name="mensagem" rows="3" required placeholder="Mensagem" id="${id}-msg"></textarea></label>
  </div>
  <label class="hp" aria-hidden="true">Não preencha<input name="website" tabindex="-1" autocomplete="off"></label>
  <div class="form__foot"><button class="btn btn--accent btn--sm" type="submit">Enviar</button></div>
  <p class="form__status" role="status" aria-live="polite" data-form-status></p>
</form>`;

export const lightbox = () => html`<dialog class="lightbox" data-lightbox aria-label="Galeria de fotos">
  <figure class="lightbox__fig"><picture><source type="image/avif" data-lb-avif><img alt="" data-lb-img></picture><figcaption data-lb-cap></figcaption></figure>
  <button class="lightbox__btn lightbox__prev" type="button" data-lb-prev aria-label="Foto anterior">${icon("chevron-left")}</button>
  <button class="lightbox__btn lightbox__next" type="button" data-lb-next aria-label="Próxima foto">${icon("chevron")}</button>
  <button class="lightbox__btn lightbox__close" type="button" data-lb-close aria-label="Fechar galeria">${icon("close")}</button>
</dialog>`;

export { KIND_LABEL };
