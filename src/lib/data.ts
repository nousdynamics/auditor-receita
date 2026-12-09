import { readFileSync } from "node:fs";

const load = <T>(name: string): T => JSON.parse(readFileSync(`content/${name}`, "utf8")) as T;

export type Price = { unit: string; value: number };
export type RoomKind = "auditorio" | "bancadas" | "mesas" | "reuniao";
export type Room = {
  slug: string;
  title: string;
  kind: RoomKind;
  types: string[];
  capacity: number;
  seating: string;
  area: number | null;
  restrooms: number | null;
  prices: Price[];
  featured: boolean;
  features: string[];
  details: { label: string; value: string }[];
  videos: { title: string; youtube: string }[];
  images: string[];
  excerpt: string;
  html: string;
  published: string;
  modified: string;
};
export type Post = {
  slug: string;
  title: string;
  excerpt: string;
  cover: string | null;
  categories: string[];
  tags: string[];
  published: string;
  modified: string;
  readingMinutes: number;
  html: string;
};
export type Category = { slug: string; name: string; count: number };
export type Faq = { slug: string; question: string; answerHtml: string };
export type Partner = { name: string; logo: string };
export type Review = { author: string; rating: number; text: string };
export type Site = {
  name: string;
  legalNote: string;
  url: string;
  locale: string;
  description: string;
  foundedBy: string;
  phones: Record<"landline" | "mobile", { display: string; tel: string }>;
  whatsapp: string;
  whatsappMessage: string;
  email: string;
  address: { street: string; district: string; city: string; state: string; postalCode: string; country: string; reference: string };
  geo: { lat: number; lng: number };
  social: Record<string, string>;
  parkingSpots: number;
  responseTime: string;
  payment: string[];
  included: { icon: string; label: string }[];
  video: { src: string; title: string; description: string };
  reviews: Review[];
  bookingSteps: { title: string; text: string }[];
};
export type MediaEntry = {
  type: "image" | "video";
  w: number;
  h: number;
  widths: number[];
  base: string;
  alpha: boolean;
  color: string;
  og?: string;
  poster?: string;
  sources?: { src: string; type: string }[];
};

export const site = load<Site>("site.json");
export const rooms = load<Room[]>("rooms.json");
export const posts = load<Post[]>("posts.json");
export const categories = load<Category[]>("categories.json");
export const faqs = load<Faq[]>("faqs.json");
export const partners = load<Partner[]>("partners.json");
export const pages = load<{ sobre: { title: string; html: string; modified: string } }>("pages.json");
export const media = load<Record<string, MediaEntry>>("media-manifest.json");

export const KIND_LABEL: Record<RoomKind, string> = {
  auditorio: "Auditório",
  bancadas: "Auditório com bancadas",
  mesas: "Sala com mesas redondas",
  reuniao: "Sala de reunião",
};
export const KIND_PLURAL: Record<RoomKind, string> = {
  auditorio: "Auditórios",
  bancadas: "Com bancadas",
  mesas: "Mesas redondas",
  reuniao: "Salas de reunião",
};

export const roomUrl = (r: Room) => `/auditorio/${r.slug}/`;
export const postUrl = (p: Post) => `/${p.slug}/`;
export const categoryUrl = (slug: string) => `/category/${slug}/`;
export const abs = (path: string) => site.url + path;

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 0, maximumFractionDigits: 2 });
export const money = (v: number) => brl.format(v).replace(/ /g, " ");

/** "turno" | "diária" | "1 hora" -> rótulo curto */
export const unitLabel = (u: string) => (/hora/i.test(u) ? "hora" : /di[aá]ria/i.test(u) ? "diária" : "turno");

export const fromPrice = (r: Room) => Math.min(...r.prices.map((p) => p.value));

const dateFmt = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Recife" });
export const fmtDate = (iso: string) => dateFmt.format(new Date(iso));

export const whatsappUrl = (text = site.whatsappMessage) => `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(text)}`;

export const roomShortName = (r: Room) =>
  r.kind === "reuniao" ? `Reunião ${r.capacity}` : r.kind === "bancadas" ? `Bancadas ${r.capacity}` : r.kind === "mesas" ? `Mesas ${r.capacity}` : `Auditório ${r.capacity}`;

export const categoryName = (slug: string) => categories.find((c) => c.slug === slug)?.name ?? slug;

export const plain = (h: string) => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
