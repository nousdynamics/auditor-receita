/**
 * Planta ilustrativa de assentos — compartilhada entre o build (SSR) e o navegador.
 * Desenha o formato real de cada sala: fileiras de auditório, bancadas para duas
 * pessoas, mesas redondas ou mesa de reunião.
 */
export type Kind = "auditorio" | "bancadas" | "mesas" | "reuniao";
type Seat = { x: number; y: number };
type Shape = { t: "rect"; x: number; y: number; w: number; h: number; r: number } | { t: "circle"; x: number; y: number; r: number };
export type Plan = { w: number; h: number; seats: Seat[]; furniture: Shape[]; screen: { x: number; w: number } };

const S = 14; // tamanho do assento
const G = 6; // espaçamento

export function plan(kind: Kind, capacity: number): Plan {
  const seats: Seat[] = [];
  const furniture: Shape[] = [];
  const top = 34;

  if (kind === "reuniao") {
    const side = Math.ceil((capacity - (capacity % 2)) / 2);
    const heads = capacity - side * 2; // 0 ou 1
    const tw = side * (S + G) + G;
    const x0 = 40;
    const ty = top + S + G + 6;
    furniture.push({ t: "rect", x: x0, y: ty, w: tw, h: 46, r: 8 });
    for (let i = 0; i < side; i++) {
      seats.push({ x: x0 + G + i * (S + G), y: ty - S - 5 });
      seats.push({ x: x0 + G + i * (S + G), y: ty + 46 + 5 });
    }
    if (heads) seats.push({ x: x0 + tw + 6, y: ty + 23 - S / 2 });
    const w = x0 * 2 + tw;
    return { w, h: ty + 46 + S + 24, seats, furniture, screen: { x: x0, w: tw } };
  }

  if (kind === "mesas") {
    const perTable = 5;
    const tables = Math.ceil(capacity / perTable);
    const cols = Math.min(tables, 2);
    const cell = 92;
    const w = cols * cell + 32;
    let placed = 0;
    for (let t = 0; t < tables; t++) {
      const cx = 16 + (t % cols) * cell + cell / 2;
      const cy = top + 28 + Math.floor(t / cols) * cell + cell / 2 - 10;
      furniture.push({ t: "circle", x: cx, y: cy, r: 20 });
      const n = Math.min(perTable, capacity - placed);
      for (let k = 0; k < n; k++) {
        const a = -Math.PI / 2 + (k / perTable) * Math.PI * 2;
        seats.push({ x: cx + Math.cos(a) * 33 - S / 2, y: cy + Math.sin(a) * 33 - S / 2 });
      }
      placed += n;
    }
    const rows = Math.ceil(tables / cols);
    return { w, h: top + 28 + rows * cell, seats, furniture, screen: { x: 24, w: w - 48 } };
  }

  if (kind === "bancadas") {
    const desks = Math.ceil(capacity / 2);
    const perRow = 3;
    const dw = 2 * S + G + 8;
    const gap = 16;
    const rowW = perRow * dw + (perRow - 1) * gap;
    const w = rowW + 48;
    const rows = Math.ceil(desks / perRow);
    let placed = 0;
    for (let r = 0; r < rows; r++) {
      const y = top + 26 + r * (S + 30);
      for (let c = 0; c < perRow && placed < capacity; c++) {
        const x = 24 + c * (dw + gap);
        furniture.push({ t: "rect", x, y, w: dw, h: 8, r: 3 });
        for (let k = 0; k < 2 && placed < capacity; k++, placed++) seats.push({ x: x + 4 + k * (S + G), y: y + 12 });
      }
    }
    return { w, h: top + 26 + rows * (S + 30) + 6, seats, furniture, screen: { x: 24, w: rowW } };
  }

  // auditório: fileiras com corredor central
  const cols = capacity > 60 ? 12 : capacity > 30 ? 10 : 8;
  const half = cols / 2;
  const aisle = 18;
  const rowW = cols * S + (cols - 1) * G + aisle;
  const w = rowW + 48;
  const rows = Math.ceil(capacity / cols);
  for (let i = 0; i < capacity; i++) {
    const r = Math.floor(i / cols);
    const c = i % cols;
    seats.push({ x: 24 + c * (S + G) + (c >= half ? aisle : 0), y: top + 26 + r * (S + G + 2) });
  }
  return { w, h: top + 26 + rows * (S + G + 2) + 10, seats, furniture, screen: { x: 24 + S, w: rowW - 2 * S } };
}

/** SVG completo: `filled` assentos ocupados (laranja), o restante livre. */
export function seatSvg(kind: Kind, capacity: number, filled: number, label: string): string {
  const p = plan(kind, capacity);
  const f = p.furniture
    .map((s) => (s.t === "rect" ? `<rect class="pf" x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" rx="${s.r}"/>` : `<circle class="pf" cx="${s.x}" cy="${s.y}" r="${s.r}"/>`))
    .join("");
  const seats = p.seats
    .map((s, i) => `<rect class="ps${i < filled ? " on" : ""}" style="--i:${i}" x="${s.x.toFixed(1)}" y="${s.y.toFixed(1)}" width="${S}" height="${S}" rx="4"/>`)
    .join("");
  return `<svg class="seatmap" viewBox="0 0 ${p.w} ${p.h}" role="img" aria-label="${label}"><rect class="pscreen" x="${p.screen.x}" y="10" width="${p.screen.w}" height="6" rx="3"/><text class="plabel" x="${p.w / 2}" y="28" text-anchor="middle">${kind === "reuniao" ? "TV" : "tela de projeção"}</text>${f}${seats}</svg>`;
}
