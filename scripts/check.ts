/**
 * Verificações do build: links internos quebrados, imagens sem alt, títulos/descrições
 * duplicados ou fora do tamanho, JSON-LD inválido e H1 único por página.
 */
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";

const DIST = "dist";
const files = readdirSync(DIST, { recursive: true, withFileTypes: true })
  .filter((d) => d.isFile() && d.name.endsWith(".html"))
  .map((d) => join(d.parentPath, d.name));

const redirects = readFileSync(join(DIST, "_redirects"), "utf8").split("\n").filter((l) => l && !l.startsWith("#")).map((l) => l.split(" ")[0]);
const exists = (path: string) => {
  const p = decodeURIComponent(path.split("#")[0].split("?")[0]);
  if (!p || p === "/") return true;
  if (redirects.some((r) => (r.endsWith("*") ? p.startsWith(r.slice(0, -1)) : r === p))) return true;
  return existsSync(join(DIST, p)) || existsSync(join(DIST, p, "index.html"));
};

const errors: string[] = [];
const warns: string[] = [];
const titles = new Map<string, string>();
const descs = new Map<string, string>();

for (const f of files) {
  const h = readFileSync(f, "utf8");
  const rel = f.replace(DIST, "").split("\\").join("/");
  const title = /<title>(.*?)<\/title>/.exec(h)?.[1] ?? "";
  const desc = /<meta name="description" content="(.*?)"/.exec(h)?.[1] ?? "";
  if (!title) errors.push(`${rel}: sem <title>`);
  if (title.length > 70 && rel !== "/index.html") warns.push(`${rel}: título longo (${title.length})`);
  if (desc.length < 70 || desc.length > 170) warns.push(`${rel}: descrição com ${desc.length} caracteres`);
  if (titles.has(title) && !rel.includes("404")) errors.push(`${rel}: título duplicado com ${titles.get(title)}`);
  titles.set(title, rel);
  if (descs.has(desc) && !rel.includes("404")) warns.push(`${rel}: descrição duplicada com ${descs.get(desc)}`);
  descs.set(desc, rel);
  const h1 = (h.match(/<h1[\s>]/g) ?? []).length;
  if (h1 !== 1) errors.push(`${rel}: ${h1} elementos <h1>`);
  for (const m of h.matchAll(/<img\b[^>]*>/g)) if (!/\balt="/.test(m[0])) errors.push(`${rel}: <img> sem alt`);
  for (const m of h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try { JSON.parse(m[1]); } catch { errors.push(`${rel}: JSON-LD inválido`); }
  }
  for (const m of h.matchAll(/\s(?:href|src)="(\/[^"]*)"/g)) {
    const u = m[1];
    if (u.startsWith("//")) continue;
    if (!exists(u)) errors.push(`${rel}: link quebrado ${u}`);
  }
  for (const m of h.matchAll(/srcset="([^"]+)"/g)) {
    for (const part of m[1].split(",")) {
      const u = part.trim().split(" ")[0];
      if (u.startsWith("/") && !exists(u)) { errors.push(`${rel}: srcset quebrado ${u}`); break; }
    }
  }
}
for (const w of warns.slice(0, 40)) console.warn("! " + w);
if (warns.length > 40) console.warn(`! … e mais ${warns.length - 40} avisos`);
if (errors.length) {
  for (const e of [...new Set(errors)].slice(0, 60)) console.error("✗ " + e);
  console.error(`\n✗ ${errors.length} erro(s) em ${files.length} páginas`);
  process.exit(1);
}
console.log(`✓ ${files.length} páginas verificadas: links, imagens, títulos, H1 e JSON-LD ok (${warns.length} avisos)`);
