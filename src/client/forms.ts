const WA = "5581992231412";
let errSeq = 0;

const LABELS: Record<string, string> = {
  nome: "Nome", empresa: "Empresa", email: "E-mail", telefone: "Telefone", sala: "Sala", data: "Data",
  periodo: "Período", pessoas: "Pessoas", horario: "Horário", mensagem: "Mensagem",
};

function fieldOf(el: Element) {
  return el.closest<HTMLElement>(".field");
}

function setError(input: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement, msg: string) {
  const f = fieldOf(input);
  if (!f) return;
  f.toggleAttribute("data-invalid", !!msg);
  let err = f.querySelector<HTMLElement>(".field__err");
  if (msg) {
    if (!err) {
      err = document.createElement("span");
      err.className = "field__err";
      err.id = `${input.name}-err-${(errSeq += 1)}`;
      f.append(err);
    }
    err.textContent = msg;
    input.setAttribute("aria-invalid", "true");
    input.setAttribute("aria-describedby", err.id);
  } else {
    err?.remove();
    input.removeAttribute("aria-invalid");
    input.removeAttribute("aria-describedby");
  }
}

function validate(form: HTMLFormElement): boolean {
  let firstBad: HTMLElement | null = null;
  form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input[name], textarea[name]").forEach((el) => {
    if (el.name === "website") return;
    let msg = "";
    const v = el.value.trim();
    if (el.required && !v) msg = "Preencha este campo.";
    else if (el.type === "email" && v && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) msg = "Confira o e-mail (ex.: nome@empresa.com.br).";
    else if (el.type === "tel" && v && v.replace(/\D/g, "").length < 10) msg = "Informe o telefone com DDD.";
    setError(el, msg);
    if (msg && !firstBad) firstBad = el;
  });
  (firstBad as HTMLElement | null)?.focus();
  return !firstBad;
}

function collect(form: HTMLFormElement) {
  const data: Record<string, string> = {};
  new FormData(form).forEach((v, k) => (data[k] = String(v).trim()));
  const sel = form.querySelector<HTMLSelectElement>("select[name=sala]");
  if (sel && sel.value) data.sala_nome = sel.selectedOptions[0].text;
  return data;
}

function whatsappText(form: HTMLFormElement) {
  const d = collect(form);
  const type = form.dataset.type === "contato" ? "Contato pelo site" : "Pedido de orçamento pelo site";
  const lines = Object.entries(d)
    .filter(([k, v]) => v && k !== "website" && k !== "sala")
    .map(([k, v]) => `*${LABELS[k] ?? (k === "sala_nome" ? "Sala" : k)}:* ${v}`);
  return `${type}\n${lines.join("\n")}`;
}

function phoneMask(input: HTMLInputElement) {
  input.addEventListener("input", () => {
    const d = input.value.replace(/\D/g, "").slice(0, 11);
    let out = d;
    if (d.length > 2) out = `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length > 7) out = `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}`;
    input.value = out;
  });
}

export function initForms() {
  // pré-seleciona a sala vinda da página da sala (?sala=slug) ou do planejador (?pessoas=)
  const params = new URLSearchParams(location.search);
  document.querySelectorAll<HTMLSelectElement>("[data-room-select]").forEach((s) => {
    const want = params.get("sala");
    if (want && [...s.options].some((o) => o.value === want)) s.value = want;
  });
  const people = params.get("pessoas");
  if (people) document.querySelectorAll<HTMLInputElement>('form [name="pessoas"]').forEach((i) => (i.value = people));

  document.querySelectorAll<HTMLFormElement>("[data-lead-form]").forEach((form) => {
    const status = form.querySelector<HTMLElement>("[data-form-status]")!;
    form.querySelectorAll<HTMLInputElement>('input[type="tel"]').forEach(phoneMask);
    form.addEventListener("input", (e) => {
      const t = e.target as HTMLInputElement;
      if (fieldOf(t)?.hasAttribute("data-invalid")) setError(t, "");
    });

    form.querySelector("[data-wa-submit]")?.addEventListener("click", () => {
      window.open(`https://wa.me/${WA}?text=${encodeURIComponent(whatsappText(form))}`, "_blank", "noopener");
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!validate(form)) {
        status.dataset.state = "error";
        status.textContent = "Revise os campos destacados.";
        return;
      }
      form.classList.add("is-sending");
      status.dataset.state = "";
      status.textContent = "Enviando…";
      try {
        const res = await fetch("/api/lead", {
          method: "POST",
          headers: { "content-type": "application/json", accept: "application/json" },
          body: JSON.stringify({ type: form.dataset.type, page: location.pathname, ...collect(form) }),
        });
        const body = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string };
        if (!res.ok || !body.ok) throw new Error(body.message || "fail");
        form.classList.add("is-done");
        status.dataset.state = "ok";
        status.textContent = form.dataset.type === "contato"
          ? "Mensagem enviada. Respondemos em breve."
          : "Pedido enviado. A proposta chega em até 1 hora no seu e-mail ou WhatsApp.";
        (window as any).dataLayer?.push({ event: "generate_lead", form: form.dataset.type });
      } catch {
        status.dataset.state = "error";
        status.innerHTML = `Não foi possível enviar agora. <a href="https://wa.me/${WA}?text=${encodeURIComponent(whatsappText(form))}" target="_blank" rel="noopener">Envie pelo WhatsApp</a> — os dados já vão preenchidos.`;
      } finally {
        form.classList.remove("is-sending");
      }
    });
  });
}
