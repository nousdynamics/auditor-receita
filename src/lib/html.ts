/** Template HTML com escape automático. Use raw() para inserir HTML confiável. */
export class Raw {
  constructor(public readonly value: string) {}
  toString() {
    return this.value;
  }
}

export const raw = (s: string) => new Raw(s);

const ESC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ESC[c]);

function render(v: unknown): string {
  if (v === null || v === undefined || v === false || v === true) return "";
  if (v instanceof Raw) return v.value;
  if (Array.isArray(v)) return v.map(render).join("");
  return esc(String(v));
}

export function html(strings: TemplateStringsArray, ...values: unknown[]): Raw {
  let out = strings[0];
  for (let i = 0; i < values.length; i++) out += render(values[i]) + strings[i + 1];
  return new Raw(out);
}

/** Atributo opcional: attr("loading", "lazy") -> ' loading="lazy"' */
export const attr = (name: string, value: string | number | boolean | undefined | null) =>
  value === undefined || value === null || value === false
    ? raw("")
    : value === true
      ? raw(` ${name}`)
      : raw(` ${name}="${esc(String(value))}"`);

export const json = (data: unknown) => raw(JSON.stringify(data).replace(/</g, "\\u003c"));
