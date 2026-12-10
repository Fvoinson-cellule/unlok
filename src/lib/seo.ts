import { BOOKS, BOOK_PACK, bookPriceCents, isBlackFriday, type BookProduct } from "./pricing";

export const SITE_ORIGIN = "https://unlokbasketball.com";

export function canonicalHead(path: string) {
  const url = new URL(path, SITE_ORIGIN).href;
  return {
    links: [{ rel: "canonical", href: url }],
    meta: [{ property: "og:url", content: url }],
  };
}

export const siteStructuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_ORIGIN}/#organization`,
      name: "Unlok",
      url: SITE_ORIGIN,
      founder: { "@type": "Person", name: "Florian Voinson" },
      email: "unlok.basketball@gmail.com",
      telephone: "+33689180409",
      sameAs: ["https://www.instagram.com/unlok.basketball/"],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_ORIGIN}/#website`,
      name: "Unlok",
      url: SITE_ORIGIN,
      inLanguage: "fr-FR",
      publisher: { "@id": `${SITE_ORIGIN}/#organization` },
    },
  ],
};

export function bookCatalogStructuredData(now = new Date()) {
  const products: BookProduct[] = ["ramp", "tir", "pack"];
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: products.map((product, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": "Product",
        "@id": `${SITE_ORIGIN}/coach#${product}`,
        name: product === "pack" ? BOOK_PACK.label : BOOKS[product].label,
        description: product === "pack" ? "Book RAMP et Book Tir : deux PDF, 80 ressources basket." : product === "ramp" ? "40 échauffements basket au format PDF." : "40 exercices de tir et une boîte à outils au format PDF.",
        brand: { "@type": "Brand", name: "Unlok" },
        offers: {
          "@type": "Offer",
          priceCurrency: "EUR",
          price: (bookPriceCents(product, now) / 100).toFixed(2),
          availability: "https://schema.org/InStock",
          url: `${SITE_ORIGIN}/coach?book=${product === "tir" ? "tir" : "ramp"}`,
          seller: { "@id": `${SITE_ORIGIN}/#organization` },
          ...(isBlackFriday(now) ? { priceValidUntil: "2026-11-30" } : {}),
        },
      },
    })),
  };
}