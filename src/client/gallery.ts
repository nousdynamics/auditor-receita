type Item = { src: string; avif: string; alt: string };

/** Lightbox único compartilhado por todas as galerias da página (fotos da sala, "Eventos Realizados"). */
export function initGalleries(roots: HTMLElement[]) {
  const dialog = document.querySelector<HTMLDialogElement>("[data-lightbox]");
  if (!dialog || !roots.length) return;
  const img = dialog.querySelector<HTMLImageElement>("[data-lb-img]")!;
  const avif = dialog.querySelector<HTMLSourceElement>("[data-lb-avif]")!;
  const cap = dialog.querySelector<HTMLElement>("[data-lb-cap]")!;
  let items: Item[] = [];
  let index = 0;
  let opener: HTMLElement | null = null;

  const show = (i: number) => {
    index = (i + items.length) % items.length;
    const it = items[index];
    avif.srcset = it.avif;
    img.src = it.src;
    img.alt = it.alt;
    cap.textContent = `${index + 1} de ${items.length}`;
    // pré-carrega a próxima foto
    const next = new Image();
    next.src = items[(index + 1) % items.length].src;
  };
  const open = (list: Item[], i: number, from: HTMLElement) => {
    items = list;
    opener = from;
    show(i);
    dialog.showModal();
  };

  for (const root of roots) {
    const tpl = root.querySelector<HTMLTemplateElement>("[data-gallery-list]");
    if (!tpl) continue;
    const list: Item[] = JSON.parse(tpl.content.textContent || "[]");
    root.querySelectorAll<HTMLAnchorElement>("[data-gallery-item]").forEach((a) =>
      a.addEventListener("click", (e) => {
        e.preventDefault();
        open(list, Number(a.dataset.index), a);
      }),
    );
    root.querySelector<HTMLButtonElement>("[data-gallery-open]")?.addEventListener("click", (e) => open(list, 0, e.currentTarget as HTMLElement));
  }

  dialog.querySelector("[data-lb-prev]")!.addEventListener("click", () => show(index - 1));
  dialog.querySelector("[data-lb-next]")!.addEventListener("click", () => show(index + 1));
  dialog.querySelector("[data-lb-close]")!.addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => opener?.focus());
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) dialog.close();
  });
  dialog.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") show(index + 1);
    if (e.key === "ArrowLeft") show(index - 1);
  });
  // gesto de arrastar no celular
  let x0 = 0;
  dialog.addEventListener("touchstart", (e) => (x0 = e.touches[0].clientX), { passive: true });
  dialog.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
  });
}
