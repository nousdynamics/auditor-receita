import { site, rooms, abs, roomUrl, fromPrice, unitLabel, type Room, type Post, type Faq, postUrl, plain } from "./data.ts";
import { imgUrl, ogUrl, entry } from "./media.ts";

export type Crumb = { name: string; path: string };

const BUSINESS_ID = abs("/#negocio");
const WEBSITE_ID = abs("/#site");
const LOGO = abs("/icon-512.png");
const DEFAULT_IMAGE = "2018/05/Auditorio-em-Recife-para-85-pessoas-scaled.jpeg";

export const defaultOg = () => abs(ogUrl(DEFAULT_IMAGE) ?? "/icon-512.png");

const address = {
  "@type": "PostalAddress",
  streetAddress: site.address.street,
  addressLocality: site.address.city,
  addressRegion: site.address.state,
  postalCode: site.address.postalCode,
  addressCountry: site.address.country,
};
const geo = { "@type": "GeoCoordinates", latitude: site.geo.lat, longitude: site.geo.lng };

const roomOffer = (r: Room) => ({
  "@type": "Offer",
  url: abs(roomUrl(r)),
  priceCurrency: "BRL",
  price: fromPrice(r).toFixed(2),
  availability: "https://schema.org/InStock",
  priceSpecification: r.prices.map((p) => ({
    "@type": "UnitPriceSpecification",
    price: p.value.toFixed(2),
    priceCurrency: "BRL",
    unitText: unitLabel(p.unit),
  })),
  itemOffered: {
    "@type": "Service",
    name: `Locação — ${r.title}`,
    serviceType: "Locação de auditório e sala para eventos",
    areaServed: { "@type": "City", name: "Recife" },
    provider: { "@id": BUSINESS_ID },
  },
});

export function businessNode() {
  const prices = rooms.flatMap((r) => r.prices.map((p) => p.value));
  return {
    "@type": ["LocalBusiness", "EventVenue"],
    "@id": BUSINESS_ID,
    name: site.name,
    description: site.description,
    url: site.url + "/",
    logo: LOGO,
    image: [abs(imgUrl(DEFAULT_IMAGE, 1200)), abs(imgUrl("2019/01/Area-de-convivencia-Lateral.jpg", 1200))],
    telephone: site.phones.landline.tel,
    email: site.email,
    address,
    geo,
    hasMap: `https://www.google.com/maps/search/?api=1&query=${site.geo.lat},${site.geo.lng}`,
    areaServed: [{ "@type": "City", name: "Recife" }, { "@type": "State", name: "Pernambuco" }],
    priceRange: `R$ ${Math.min(...prices)} – R$ ${Math.max(...prices)}`,
    currenciesAccepted: "BRL",
    paymentAccepted: site.payment.join(", "),
    maximumAttendeeCapacity: Math.max(...rooms.map((r) => r.capacity)),
    founder: { "@type": "Person", name: site.foundedBy },
    parentOrganization: { "@type": "Organization", name: "Grupo Oportuniti" },
    sameAs: Object.values(site.social),
    contactPoint: [
      { "@type": "ContactPoint", contactType: "sales", telephone: site.phones.landline.tel, email: site.email, availableLanguage: "pt-BR", areaServed: "BR" },
      { "@type": "ContactPoint", contactType: "customer service", telephone: site.phones.mobile.tel, availableLanguage: "pt-BR", areaServed: "BR" },
    ],
    amenityFeature: [
      ...site.included.map((i) => ({ "@type": "LocationFeatureSpecification", name: i.label, value: true })),
      { "@type": "LocationFeatureSpecification", name: `Estacionamento com ${site.parkingSpots} vagas`, value: true },
    ],
    knowsAbout: ["Locação de auditórios", "Salas de treinamento", "Salas de reunião", "Eventos corporativos", "Cursos e palestras"],
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Auditórios e salas para locação em Recife",
      itemListElement: rooms.map(roomOffer),
    },
  };
}

export function websiteNode() {
  return {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    url: site.url + "/",
    name: site.name,
    description: site.description,
    inLanguage: "pt-BR",
    publisher: { "@id": BUSINESS_ID },
  };
}

export function breadcrumbNode(crumbs: Crumb[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: [{ name: "Início", path: "/" }, ...crumbs].map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: abs(c.path),
    })),
  };
}

export function webPageNode(o: { path: string; title: string; description: string; type?: string; image?: string; crumbs?: Crumb[]; modified?: string }) {
  return {
    "@type": o.type ?? "WebPage",
    "@id": abs(o.path) + "#pagina",
    url: abs(o.path),
    name: o.title,
    description: o.description,
    inLanguage: "pt-BR",
    isPartOf: { "@id": WEBSITE_ID },
    about: { "@id": BUSINESS_ID },
    ...(o.image ? { primaryImageOfPage: { "@type": "ImageObject", url: o.image } } : {}),
    ...(o.modified ? { dateModified: o.modified } : {}),
    ...(o.crumbs?.length ? { breadcrumb: breadcrumbNode(o.crumbs) } : {}),
  };
}

export function roomNodes(r: Room) {
  return [
    {
      "@type": ["Place", "EventVenue"],
      "@id": abs(roomUrl(r)) + "#espaco",
      name: r.title,
      description: plain(r.html).slice(0, 480),
      url: abs(roomUrl(r)),
      image: r.images.slice(0, 6).map((k) => abs(imgUrl(k, 1200))),
      address,
      geo,
      containedInPlace: { "@id": BUSINESS_ID },
      maximumAttendeeCapacity: r.capacity,
      amenityFeature: r.features.map((f) => ({ "@type": "LocationFeatureSpecification", name: f, value: true })),
      ...(r.area ? { additionalProperty: [{ "@type": "PropertyValue", name: "Área", value: r.area, unitCode: "MTK" }] } : {}),
    },
    { ...roomOffer(r), "@id": abs(roomUrl(r)) + "#oferta" },
  ];
}

export function postNode(p: Post) {
  return {
    "@type": "BlogPosting",
    "@id": abs(postUrl(p)) + "#artigo",
    headline: p.title,
    description: p.excerpt,
    datePublished: p.published,
    dateModified: p.modified,
    inLanguage: "pt-BR",
    mainEntityOfPage: abs(postUrl(p)),
    image: p.cover ? abs(ogUrl(p.cover) ?? imgUrl(p.cover, 1200)) : defaultOg(),
    author: { "@type": "Organization", name: site.name, url: site.url + "/" },
    publisher: { "@id": BUSINESS_ID },
    keywords: p.tags.join(", "),
    wordCount: plain(p.html).split(" ").length,
  };
}

export function faqNode(list: Faq[]) {
  return {
    "@type": "FAQPage",
    mainEntity: list.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: plain(f.answerHtml) },
    })),
  };
}

export function videoNode() {
  const m = entry(site.video.src);
  return {
    "@type": "VideoObject",
    name: site.video.title,
    description: site.video.description,
    thumbnailUrl: m.poster ? abs(imgUrl(m.poster, 800)) : defaultOg(),
    uploadDate: "2019-10-01T12:00:00-03:00",
    contentUrl: abs(m.sources?.find((s) => s.type === "video/mp4")?.src ?? ""),
    publisher: { "@id": BUSINESS_ID },
    inLanguage: "pt-BR",
  };
}

export const graph = (...nodes: unknown[]) => ({ "@context": "https://schema.org", "@graph": nodes.flat() });
