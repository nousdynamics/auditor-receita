import { initForms } from "./forms";
import { initGalleries } from "./gallery";

const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* -------------------------------------------- revelação ao rolar a página */
function initReveal() {
  const els = $$("[data-reveal]");
  // o que já está visível no carregamento aparece sem animação (evita "piscar")
  const vh = innerHeight;
  for (const el of els) if (el.getBoundingClientRect().top < vh * 0.95) el.classList.add("is-in");
  document.documentElement.classList.add("js");
  if (reduced || !("IntersectionObserver" in window)) {
    els.forEach((el) => el.classList.add("is-in"));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        }
      }
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
  );
  els.filter((el) => !el.classList.contains("is-in")).forEach((el) => io.observe(el));
}

/* ------------------------------------- títulos entram palavra por palavra */
function initSplit() {
  if (reduced) return;
  for (const el of $$("[data-split]")) {
    const words = (el.textContent ?? "").trim().split(/\s+/);
    el.setAttribute("aria-label", words.join(" "));
    el.innerHTML = words.map((w, i) => `<span class="w" aria-hidden="true"><span style="--w:${i}">${w}</span></span>`).join(" ");
  }
}

/* --------------------------------------------------- cabeçalho e menu */
function initHeader() {
  const hdr = $("[data-header]");
  const wa = $("[data-wa-float]");
  if (!hdr) return;
  let ticking = false;
  const onScroll = () => {
    const y = scrollY;
    hdr.toggleAttribute("data-scrolled", y > 8);
    wa?.classList.add("is-visible");
    ticking = false;
  };
  addEventListener("scroll", () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(onScroll);
    }
  }, { passive: true });
  onScroll();

  const btn = $<HTMLButtonElement>("[data-menu-toggle]");
  const menu = $("[data-menu]");
  const setOpen = (open: boolean) => {
    document.body.classList.toggle("menu-open", open);
    btn?.setAttribute("aria-expanded", String(open));
    btn?.querySelector(".sr")?.replaceChildren(open ? "Fechar menu" : "Abrir menu");
  };
  btn?.addEventListener("click", () => setOpen(!document.body.classList.contains("menu-open")));
  menu?.addEventListener("click", (e) => {
    if ((e.target as Element).closest("a")) setOpen(false);
  });
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && document.body.classList.contains("menu-open")) {
      setOpen(false);
      btn?.focus();
    }
  });
}

/* ------------------------- busca/filtros da lista de auditórios (ao vivo) */
function initFilters() {
  const form = $<HTMLFormElement>("[data-filters]");
  const grid = $("[data-rooms]");
  if (!form || !grid) return;
  const cards = $$("[data-kind]", grid);
  const empty = $("[data-rooms-empty]");
  const counter = $("[data-filter-count]");
  const sort = $<HTMLSelectElement>("[data-sort]");
  const params = new URLSearchParams(location.search);
  for (const name of ["local", "tipo", "pessoas"]) {
    const el = form.elements.namedItem(name) as HTMLSelectElement | null;
    const v = params.get(name);
    if (el && v && [...el.options].some((o) => o.value === v)) el.value = v;
  }
  if (sort && params.get("ordem")) sort.value = params.get("ordem")!;

  const apply = (push = false) => {
    const k = (form.elements.namedItem("tipo") as HTMLSelectElement).value;
    const n = Number((form.elements.namedItem("pessoas") as HTMLSelectElement).value || 0);
    const o = sort?.value ?? "";
    let shown = 0;
    for (const c of cards) {
      const ok = (!k || c.dataset.kind === k) && (!n || Number(c.dataset.cap) >= n);
      c.hidden = !ok;
      if (ok) shown++;
    }
    const num = (c: HTMLElement, key: string) => Number(c.dataset[key]);
    const sorted = [...cards].sort((a, b) =>
      o === "preco" ? num(a, "price") - num(b, "price")
      : o === "cap-asc" ? num(a, "cap") - num(b, "cap")
      : o === "cap-desc" ? num(b, "cap") - num(a, "cap")
      : num(a, "order") - num(b, "order"),
    );
    const doc = document as Document & { startViewTransition?: (cb: () => void) => void };
    const reorder = () => sorted.forEach((c) => grid.append(c));
    if (doc.startViewTransition && !reduced && push) doc.startViewTransition(reorder);
    else reorder();
    if (empty) empty.hidden = shown > 0;
    if (counter) counter.textContent = shown === cards.length ? `${shown} auditórios e salas` : `${shown} de ${cards.length} espaços encontrados`;
    cards.forEach((c) => c.classList.add("is-in"));
    if (push) {
      const q = new URLSearchParams();
      if (k) q.set("tipo", k);
      if (n) q.set("pessoas", String(n));
      if (o) q.set("ordem", o);
      history.replaceState(null, "", q.size ? `?${q}` : location.pathname);
    }
  };
  form.addEventListener("change", () => apply(true));
  sort?.addEventListener("change", () => apply(true));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    apply(true);
    grid.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  });
  if (params.get("tipo") || params.get("pessoas") || params.get("ordem")) apply(false);
}

/* ------------------------------------------------------ slider da home */
function initSlider() {
  const root = $("[data-slider]");
  const track = root ? $("[data-slider-track]", root) : null;
  if (!root || !track) return;
  const slides = $$("[data-slide]", track);
  const dots = $$<HTMLButtonElement>("[data-slider-dot]", root);
  let index = 0;
  let timer = 0;
  const go = (i: number) => {
    index = (i + slides.length) % slides.length;
    track.scrollTo({ left: slides[index].offsetLeft, behavior: reduced ? "auto" : "smooth" });
  };
  const mark = (i: number) => {
    if (i < 0) return;
    index = i;
    dots.forEach((d, j) => d.setAttribute("aria-selected", String(j === i)));
    slides.forEach((s, j) => s.toggleAttribute("inert", j !== i));
  };
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting && e.intersectionRatio >= 0.6) mark(slides.indexOf(e.target as HTMLElement));
  }, { root: track, threshold: [0.6] });
  slides.forEach((s) => io.observe(s));
  mark(0);
  const stop = () => {
    clearInterval(timer);
    root.classList.remove("is-playing");
  };
  const play = () => {
    stop();
    if (reduced || document.hidden) return;
    void root.offsetWidth; // reinicia a barra de progresso do indicador ativo
    root.classList.add("is-playing");
    timer = window.setInterval(() => go(index + 1), 6000);
  };
  $("[data-slider-prev]", root)?.addEventListener("click", () => { go(index - 1); play(); });
  $("[data-slider-next]", root)?.addEventListener("click", () => { go(index + 1); play(); });
  dots.forEach((d) => d.addEventListener("click", () => { go(Number(d.dataset.sliderDot)); play(); }));
  root.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") stop(); });
  root.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") play(); });
  root.addEventListener("focusin", stop);
  root.addEventListener("focusout", play);
  track.addEventListener("touchstart", stop, { passive: true });
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : play()));
  play();
}

/* ---------------------------------------- blog: pesquisa e "carregar mais" */
function initBlog() {
  const list = $("[data-posts]");
  if (!list) return;
  const items = $$("[data-post]", list);
  const size = Number(list.dataset.pageSize || 10);
  const more = $<HTMLButtonElement>("[data-more]");
  const status = $("[data-post-status]");
  const input = $<HTMLInputElement>("[data-post-search]");
  const fold = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  let limit = size;
  const render = () => {
    const raw = (input?.value ?? "").trim();
    const q = fold(raw);
    const match = items.filter((el) => !q || fold(el.dataset.title ?? "").includes(q));
    items.forEach((el) => (el.hidden = true));
    const visible = q ? match : match.slice(0, limit);
    visible.forEach((el) => {
      el.hidden = false;
      el.classList.add("is-in");
    });
    if (more) more.hidden = !!q || limit >= match.length;
    if (status) status.textContent = q ? (match.length ? `${match.length} ${match.length === 1 ? "artigo encontrado" : "artigos encontrados"} para “${raw}”` : `Nenhum artigo encontrado para “${raw}”.`) : "";
  };
  more?.addEventListener("click", () => {
    const first = items.find((el) => el.hidden);
    limit += size;
    render();
    first?.querySelector<HTMLAnchorElement>(".post__title a")?.focus();
  });
  const q0 = new URLSearchParams(location.search).get("q");
  if (input && q0) input.value = q0;
  input?.addEventListener("input", render);
  input?.closest("form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    render();
  });
  render();
}

/* ------------------------------------- vídeo do YouTube só após o clique */
function initYoutube() {
  for (const box of $$("[data-yt]")) {
    box.querySelector(".yt__play")?.addEventListener("click", () => {
      const f = document.createElement("iframe");
      f.src = `https://www.youtube-nocookie.com/embed/${box.dataset.yt}?autoplay=1&rel=0`;
      f.title = box.dataset.title || "Vídeo";
      f.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
      f.allowFullscreen = true;
      box.append(f);
      box.classList.add("is-playing");
    }, { once: true });
  }
}

/* ------------------------------------ balão de boas-vindas do WhatsApp */
function initWaBubble() {
  const bubble = $("[data-wa-bubble]");
  if (!bubble) return;
  let seen = false;
  try { seen = !!sessionStorage.getItem("wa-bubble"); } catch { /* modo privado */ }
  if (seen) return;
  const remember = () => { try { sessionStorage.setItem("wa-bubble", "1"); } catch { /* ignore */ } };
  const close = () => {
    bubble.classList.remove("is-open");
    setTimeout(() => (bubble.hidden = true), 300);
    remember();
  };
  setTimeout(() => {
    bubble.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => bubble.classList.add("is-open")));
  }, 9000);
  $("[data-wa-close]", bubble)?.addEventListener("click", close);
  bubble.querySelector("a")?.addEventListener("click", close);
}

/* ------------------------------------------------- utilidades de página */
function toast(msg: string) {
  const t = document.createElement("div");
  t.className = "toast";
  t.setAttribute("role", "status");
  t.textContent = msg;
  document.body.append(t);
  setTimeout(() => t.remove(), 2600);
}

function initCopy() {
  document.addEventListener("click", async (e) => {
    const b = (e.target as Element).closest<HTMLElement>("[data-copy]");
    if (!b) return;
    try {
      await navigator.clipboard.writeText(b.dataset.copy!);
      toast(b.dataset.copy!.startsWith("http") ? "Link copiado" : "Endereço copiado");
    } catch {
      toast("Não foi possível copiar");
    }
  });
}

function initMap() {
  for (const btn of $$<HTMLButtonElement>("[data-map-load]")) {
    btn.addEventListener("click", () => {
      const box = btn.closest("[data-map-embed]")!;
      const f = document.createElement("iframe");
      f.src = btn.dataset.src!;
      f.title = "Mapa: localização do Auditórios Recife";
      f.loading = "lazy";
      f.referrerPolicy = "no-referrer-when-downgrade";
      f.allowFullscreen = true;
      box.append(f);
      box.querySelector(".map__overlay")?.remove();
    });
  }
}

function initVideo() {
  for (const box of $$(".video")) {
    const v = box.querySelector("video")!;
    // controles nativos só depois do play (sem JS eles continuam disponíveis)
    v.controls = false;
    box.querySelector(".video__play")?.addEventListener("click", () => {
      box.classList.add("is-playing");
      v.controls = true;
      v.play();
      v.focus();
    });
    v.addEventListener("play", () => {
      box.classList.add("is-playing");
      v.controls = true;
    });
  }
}

/** Pré-carrega páginas internas ao passar o mouse/tocar (navegadores sem Speculation Rules). */
function initPrefetch() {
  if (HTMLScriptElement.supports?.("speculationrules")) return;
  const done = new Set<string>();
  const go = (e: Event) => {
    const a = (e.target as Element).closest?.("a");
    if (!a || a.origin !== location.origin || a.pathname.startsWith("/api") || a.hash && a.pathname === location.pathname) return;
    if (done.has(a.pathname)) return;
    done.add(a.pathname);
    const l = document.createElement("link");
    l.rel = "prefetch";
    l.href = a.pathname;
    document.head.append(l);
  };
  document.addEventListener("pointerover", go, { passive: true });
  document.addEventListener("touchstart", go, { passive: true });
}

/** Contadores animados (ex.: números grandes ao entrar na tela). */
function initCounters() {
  if (reduced) return;
  const els = $$("[data-count-to]");
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const el = e.target as HTMLElement;
      const to = Number(el.dataset.countTo);
      const t0 = performance.now();
      const step = (t: number) => {
        const p = Math.min(1, (t - t0) / 1100);
        el.textContent = String(Math.round(to * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      io.unobserve(el);
    }
  }, { threshold: 0.6 });
  els.forEach((el) => io.observe(el));
}

/* --------------------------------------------------------------- boot */
initSplit();
initReveal();
initHeader();
initFilters();
initCopy();
initMap();
initVideo();
initYoutube();
initForms();
initCounters();
initPrefetch();
initSlider();
initBlog();
initWaBubble();
initGalleries($$("[data-gallery]"));
