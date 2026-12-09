/**
 * Worker do Auditórios Recife.
 * - Arquivos estáticos (/dist) são servidos direto pelo edge (sem invocar o Worker).
 * - /api/lead recebe orçamentos e contatos e os entrega por:
 *     1) Resend (RESEND_API_KEY) — e-mail para LEAD_TO_EMAIL
 *     2) Webhook (LEAD_WEBHOOK_URL) — ex.: n8n, Make, Zapier, CRM
 *   Se nenhum estiver configurado, responde 503 e o site oferece o envio pelo WhatsApp.
 * - Turnstile é validado quando TURNSTILE_SECRET_KEY existir.
 */
export interface Env {
  ASSETS: Fetcher;
  SITE_URL: string;
  LEAD_TO_EMAIL: string;
  LEAD_FROM_EMAIL: string;
  WHATSAPP: string;
  RESEND_API_KEY?: string;
  LEAD_WEBHOOK_URL?: string;
  TURNSTILE_SECRET_KEY?: string;
}

type Lead = Record<string, string>;

const FIELDS = ["type", "page", "nome", "empresa", "email", "telefone", "sala", "sala_nome", "data", "periodo", "pessoas", "horario", "mensagem"] as const;
const LABELS: Record<string, string> = {
  nome: "Nome", empresa: "Empresa", email: "E-mail", telefone: "Telefone", sala_nome: "Sala", data: "Data do evento",
  periodo: "Período", pessoas: "Pessoas", horario: "Horário", mensagem: "Mensagem", page: "Página",
};

const json = (data: unknown, status = 200, extra: HeadersInit = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra },
  });

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

async function readLead(req: Request): Promise<Lead> {
  const ct = req.headers.get("content-type") ?? "";
  let raw: Record<string, unknown> = {};
  if (ct.includes("application/json")) raw = (await req.json()) as Record<string, unknown>;
  else raw = Object.fromEntries((await req.formData()).entries());
  const lead: Lead = {};
  for (const k of [...FIELDS, "website", "cf-turnstile-response"]) {
    const v = raw[k];
    if (typeof v === "string") lead[k] = v.trim().slice(0, k === "mensagem" ? 4000 : 300);
  }
  return lead;
}

function validate(lead: Lead): string | null {
  if (!lead.nome || lead.nome.length < 2) return "Informe seu nome.";
  if (!lead.email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(lead.email)) return "Informe um e-mail válido.";
  if (!lead.telefone || lead.telefone.replace(/\D/g, "").length < 10) return "Informe um telefone com DDD.";
  if (lead.type === "contato" && !lead.mensagem) return "Escreva sua mensagem.";
  return null;
}

async function verifyTurnstile(env: Env, token: string | undefined, ip: string | null) {
  if (!env.TURNSTILE_SECRET_KEY) return true;
  if (!token) return false;
  const body = new FormData();
  body.append("secret", env.TURNSTILE_SECRET_KEY);
  body.append("response", token);
  if (ip) body.append("remoteip", ip);
  const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
  const data = (await r.json()) as { success?: boolean };
  return !!data.success;
}

function summary(lead: Lead) {
  return Object.entries(LABELS)
    .filter(([k]) => lead[k])
    .map(([k, label]) => [label, lead[k]] as const);
}

async function sendResend(env: Env, lead: Lead) {
  const subject = `${lead.type === "contato" ? "Contato" : "Orçamento"} pelo site — ${lead.nome}${lead.empresa ? ` (${lead.empresa})` : ""}`;
  const rows = summary(lead)
    .map(([l, v]) => `<tr><th align="left" style="padding:6px 12px 6px 0;color:#4a5275">${l}</th><td style="padding:6px 0">${escapeHtml(v).replace(/\n/g, "<br>")}</td></tr>`)
    .join("");
  const wa = lead.telefone ? `https://wa.me/55${lead.telefone.replace(/\D/g, "").replace(/^55/, "")}` : "";
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({
      from: `Site Auditórios Recife <${env.LEAD_FROM_EMAIL}>`,
      to: [env.LEAD_TO_EMAIL],
      reply_to: lead.email,
      subject,
      html: `<div style="font-family:system-ui,sans-serif;color:#1b244f"><h2 style="margin:0 0 12px">${escapeHtml(subject)}</h2><table>${rows}</table>${wa ? `<p><a href="${wa}">Responder pelo WhatsApp</a></p>` : ""}</div>`,
      text: summary(lead).map(([l, v]) => `${l}: ${v}`).join("\n"),
    }),
  });
  if (!r.ok) throw new Error(`Resend ${r.status}: ${await r.text()}`);
}

async function sendWebhook(env: Env, lead: Lead) {
  const r = await fetch(env.LEAD_WEBHOOK_URL!, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ...lead, receivedAt: new Date().toISOString(), source: env.SITE_URL }),
  });
  if (!r.ok) throw new Error(`Webhook ${r.status}`);
}

async function handleLead(req: Request, env: Env): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: { allow: "POST, OPTIONS" } });
  if (req.method !== "POST") return json({ ok: false, message: "Método não permitido." }, 405, { allow: "POST" });

  // aceita apenas envios do próprio site
  const origin = req.headers.get("origin");
  const host = new URL(req.url).host;
  if (origin && new URL(origin).host !== host) return json({ ok: false, message: "Origem não permitida." }, 403);

  let lead: Lead;
  try {
    lead = await readLead(req);
  } catch {
    return json({ ok: false, message: "Dados inválidos." }, 400);
  }
  if (lead.website) return json({ ok: true }); // honeypot: robô preencheu o campo oculto
  const err = validate(lead);
  if (err) return json({ ok: false, message: err }, 422);
  if (!(await verifyTurnstile(env, lead["cf-turnstile-response"], req.headers.get("cf-connecting-ip")))) {
    return json({ ok: false, message: "Verificação anti-spam falhou." }, 403);
  }
  delete lead.website;
  delete lead["cf-turnstile-response"];

  const channels: Promise<void>[] = [];
  if (env.RESEND_API_KEY) channels.push(sendResend(env, lead));
  if (env.LEAD_WEBHOOK_URL) channels.push(sendWebhook(env, lead));
  if (!channels.length) {
    return json({ ok: false, message: "Envio por e-mail ainda não configurado.", fallback: `https://wa.me/${env.WHATSAPP}` }, 503);
  }
  const results = await Promise.allSettled(channels);
  const delivered = results.some((r) => r.status === "fulfilled");
  results.forEach((r) => r.status === "rejected" && console.error("lead delivery failed", String(r.reason)));
  if (!delivered) return json({ ok: false, message: "Falha no envio.", fallback: `https://wa.me/${env.WHATSAPP}` }, 502);
  return json({ ok: true });
}

export default {
  async fetch(req, env): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname === "/api/lead" || url.pathname === "/api/lead/") return handleLead(req, env);
    if (url.pathname === "/api/health") return json({ ok: true, delivery: { resend: !!env.RESEND_API_KEY, webhook: !!env.LEAD_WEBHOOK_URL } });
    if (url.pathname.startsWith("/api/")) return json({ ok: false, message: "Não encontrado." }, 404);
    return env.ASSETS.fetch(req);
  },
} satisfies ExportedHandler<Env>;
