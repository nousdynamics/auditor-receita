import { raw, type Raw } from "../lib/html.ts";

/** Ícones em traço 1.75 (viewBox 24). Viram um sprite externo cacheado: /assets/icons.svg */
export const ICONS: Record<string, string> = {
  bath: '<path d="M3 12h18v2.5a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5z"/><path d="M6 12V5.5a2.5 2.5 0 0 1 5 0M7 19.5 6 21.5M17 19.5l1 2"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>',
  play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>',
  quote: '<path d="M4 17.5c0-4.5 1.6-8.2 5.5-10.5l1 1.6C8.3 10.1 7.5 12 7.4 13.6H10v5.9H4zm9.5 0c0-4.5 1.6-8.2 5.5-10.5l1 1.6c-2.2 1.5-3 3.4-3.1 5H20v5.9h-6.5z" fill="currentColor" stroke="none"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 20.5c1.2-3.8 4.3-5.5 8-5.5s6.8 1.7 8 5.5"/>',
  tag: '<path d="M3 12.2V4.5A1.5 1.5 0 0 1 4.5 3h7.7l8.8 8.8-9.2 9.2z"/><circle cx="8" cy="8" r="1.5"/>',
  support: '<path d="M4 13v-1a8 8 0 0 1 16 0v1"/><rect x="2.5" y="13" width="4.5" height="6.5" rx="1.5"/><rect x="17" y="13" width="4.5" height="6.5" rx="1.5"/><path d="M19 19.5c0 1.2-1.5 2-4 2h-2"/>',
  grid: '<rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5"/>',
  arrow: '<path d="M4 12h15M13.5 6l6 6-6 6"/>',
  projector: '<rect x="2.5" y="7" width="19" height="9" rx="2"/><circle cx="15.5" cy="11.5" r="2.5"/><path d="M6 11.5h4M5 16v2.5M19 16v2.5"/>',
  speaker: '<rect x="5" y="2.5" width="14" height="19" rx="2.5"/><circle cx="12" cy="14.5" r="3.5"/><circle cx="12" cy="7" r="1.2"/>',
  wifi: '<path d="M2.5 8.8a14 14 0 0 1 19 0M5.5 12.2a9.5 9.5 0 0 1 13 0M8.6 15.5a5 5 0 0 1 6.8 0"/><circle cx="12" cy="19" r="1.2" fill="currentColor" stroke="none"/>',
  board: '<rect x="3" y="3.5" width="18" height="13" rx="1.5"/><path d="M8 20.5l2-4M16 20.5l-2-4M7 8h6M7 11.5h9"/>',
  snow: '<path d="M12 2.5v19M3.8 7.2l16.4 9.6M3.8 16.8l16.4-9.6M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5"/>',
  coffee: '<path d="M4 9h13v5a6 6 0 0 1-6 6H10a6 6 0 0 1-6-6z"/><path d="M17 11h1.5a2.5 2.5 0 0 1 0 5H16.5M8 2.5c-.8 1 .8 2 0 3M12 2.5c-.8 1 .8 2 0 3"/>',
  cup: '<path d="M6 3.5h12l-1.6 16a1.5 1.5 0 0 1-1.5 1.5H9.1a1.5 1.5 0 0 1-1.5-1.5z"/><path d="M6.5 8.5h11"/>',
  kitchen: '<rect x="4" y="2.5" width="16" height="19" rx="2"/><path d="M4 9.5h16M8 5.5v1.5M8 13v3"/>',
  access: '<circle cx="12" cy="4" r="1.8"/><path d="M6 8.2l6 1.3 6-1.3M12 9.5v5l-3 6.5M12 14.5l3 6.5"/>',
  shield: '<path d="M12 2.5 4.5 5.5v6c0 4.6 3.2 8.6 7.5 10 4.3-1.4 7.5-5.4 7.5-10v-6z"/><path d="m8.8 12 2.2 2.2 4.4-4.4"/>',
  parking: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M9.5 17V7.5h3.2a3 3 0 0 1 0 6H9.5"/>',
  people: '<circle cx="9" cy="7.5" r="3.5"/><path d="M2.5 20.5a6.5 6.5 0 0 1 13 0"/><path d="M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.2a6.5 6.5 0 0 1 3.5 6.3"/>',
  area: '<path d="M3.5 8V3.5H8M16 3.5h4.5V8M20.5 16v4.5H16M8 20.5H3.5V16"/><rect x="7.5" y="7.5" width="9" height="9" rx="1"/>',
  seat: '<path d="M6 11V5.5A2.5 2.5 0 0 1 8.5 3h7A2.5 2.5 0 0 1 18 5.5V11"/><path d="M4 11h16v4.5H4zM6.5 15.5V21M17.5 15.5V21"/>',
  clock: '<circle cx="12" cy="12" r="9.5"/><path d="M12 6.5V12l3.5 2.5"/>',
  calendar: '<rect x="3" y="4.5" width="18" height="16.5" rx="2"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
  card: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M2.5 9.5h19M6 15h4"/>',
  pin: '<path d="M12 21.5s7-6.2 7-11.8a7 7 0 1 0-14 0c0 5.6 7 11.8 7 11.8z"/><circle cx="12" cy="9.7" r="2.6"/>',
  phone: '<path d="M5.5 3h3l1.6 4.5-2.2 1.4a12 12 0 0 0 7.2 7.2l1.4-2.2L21 15.5v3A2.5 2.5 0 0 1 18.5 21 15.5 15.5 0 0 1 3 5.5 2.5 2.5 0 0 1 5.5 3z"/>',
  mail: '<rect x="2.5" y="4.5" width="19" height="15" rx="2"/><path d="m3 6 9 7 9-7"/>',
  whatsapp: '<path d="M3.5 20.5l1.3-4.4A8.8 8.8 0 1 1 8 19.3z"/><path d="M9 8.2c.2-.5.5-.6.9-.6h.6c.2 0 .4.1.5.4l.8 1.8c.1.2 0 .5-.1.6l-.6.7c-.1.1-.2.3 0 .5.4.7 1 1.4 1.7 1.9.3.2.7.4 1 .5.2.1.4 0 .5-.1l.7-.8c.2-.2.4-.2.6-.1l1.7.8c.3.1.4.3.4.5 0 .5-.1 1.1-.6 1.5-.6.5-1.4.7-2.2.5-1.4-.4-2.7-1.2-3.8-2.3S9.3 11.6 8.9 10.2c-.2-.7-.1-1.4.1-2z" fill="currentColor" stroke="none"/>',
  instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r="1.1" fill="currentColor" stroke="none"/>',
  facebook: '<path d="M14 8.5h3V4.5h-3a4 4 0 0 0-4 4V11H7.5v4H10v6.5h4V15h3l.5-4H14V9a.5.5 0 0 1 .5-.5z"/>',
  menu: '<path d="M3.5 7h17M3.5 12h17M3.5 17h17"/>',
  close: '<path d="M5.5 5.5l13 13M18.5 5.5l-13 13"/>',
  chevron: '<path d="m9 5.5 6.5 6.5L9 18.5"/>',
  "chevron-left": '<path d="M15 5.5 8.5 12l6.5 6.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  check: '<path d="m4.5 12.5 5 5 10-11"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z" fill="currentColor"/>',
  copy: '<rect x="8.5" y="8.5" width="12" height="12" rx="2"/><path d="M15.5 8.5V5.5a2 2 0 0 0-2-2h-8a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h3"/>',
  expand: '<path d="M14.5 3.5h6v6M9.5 20.5h-6v-6M20.5 3.5l-7 7M3.5 20.5l7-7"/>',
  route: '<circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8.5 18h7a3.5 3.5 0 0 0 0-7h-7a3.5 3.5 0 0 1 0-7H15.5"/>',
  bus: '<rect x="4" y="3" width="16" height="14" rx="3"/><path d="M4 10.5h16M7.5 17v3M16.5 17v3"/><circle cx="8" cy="13.8" r=".9" fill="currentColor"/><circle cx="16" cy="13.8" r=".9" fill="currentColor"/>',
  food: '<path d="M7 2.5v19M4.5 2.5v5a2.5 2.5 0 0 0 5 0v-5M17 21.5V2.5c-2.5 1.5-3.5 4-3.5 7.5v3H17"/>',
};

export function sprite(): string {
  const symbols = Object.entries(ICONS)
    .map(([id, d]) => `<symbol id="${id}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${d}</symbol>`)
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg">${symbols}</svg>`;
}

export const SPRITE_PATH = "/assets/icons.svg";

export const icon = (name: string, cls = "i"): Raw => {
  if (!ICONS[name]) throw new Error(`Ícone inexistente: ${name}`);
  return raw(`<svg class="${cls}" aria-hidden="true" focusable="false"><use href="${SPRITE_PATH}#${name}"/></svg>`);
};
