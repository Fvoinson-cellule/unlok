// Grille tarifaire UNLOK (séances de 60 min).
// Règle : prix à la séance P selon le nombre de joueurs ;
// carte 5 = 5 × (P − 2 €), carte 10 = 10 × (P − 5 €). Séance d'essai : 25 € / personne.
// Utilisé côté navigateur ET serveur : le serveur ne fait confiance qu'à ce calcul.

export const SESSION_MINUTES = 60;
export const MAX_PEOPLE = 4;
export const TRIAL_PRICE = 25;

export const FORMULES = {
  essai: { label: "Séance d'essai", sessions: 1 },
  seance: { label: "Séance", sessions: 1 },
  carte5: { label: "Carte 5 séances", sessions: 5 },
  carte10: { label: "Carte 10 séances", sessions: 10 },
} as const;

export type Formule = keyof typeof FORMULES;

export function isFormule(v: unknown): v is Formule {
  return typeof v === "string" && v in FORMULES;
}

export const GROUPS = [
  { key: "solo", label: "Individuel", people: "1 joueur", base: 50 },
  { key: "duo", label: "Duo", people: "2 joueurs", base: 40 },
  { key: "groupe", label: "Petit groupe", people: "3 à 4 joueurs", base: 35 },
] as const;

/** Prix d'une séance par personne selon le nombre de joueurs. */
export function basePrice(people: number): number {
  if (people <= 1) return 50;
  if (people === 2) return 40;
  return 35;
}

/** Prix par personne (en €) d'une formule pour un groupe de `people` joueurs. */
export function pricePerPerson(formule: Formule, people: number): number {
  if (formule === "essai") return TRIAL_PRICE;
  const p = basePrice(people);
  if (formule === "seance") return p;
  if (formule === "carte5") return 5 * (p - 2);
  return 10 * (p - 5);
}

export function orderTotal(formule: Formule, people: number): number {
  return pricePerPerson(formule, people) * people;
}

export function formatEuro(n: number): string {
  return `${n.toLocaleString("fr-FR")} €`;
}

// Books numériques : tarifs normaux permanents, hors offres limitées.
// Offre Black Friday du 27/11/2026 au 30/11/2026 inclus : books à 9,90 €, pack à 17,90 €.
// Offre du 07/12/2026 à 16h00 au 08/12/2026 à 17h00 exclu : Tir 9,90 €, pack 19,90 €.
// Hors offres, le pack est à 24,90 € jusqu'au 24/12/2026 inclus, puis définitivement à 19,90 €
// à partir du 25/12/2026 à 00h00 (heure de Paris). Il donne accès aux deux PDF.
export type BookKey = "ramp" | "tir";
export type BookProduct = BookKey | "pack";

export const BLACK_FRIDAY_STARTS_AT = new Date("2026-11-27T00:00:00+01:00");
export const BLACK_FRIDAY_ENDS_AT = new Date("2026-12-01T00:00:00+01:00");
export const TIR_PROMO_STARTS_AT = new Date("2026-12-07T16:00:00+01:00");
export const TIR_PROMO_ENDS_AT = new Date("2026-12-08T17:00:00+01:00");
export const PACK_PRICE_CHANGES_AT = new Date("2026-12-25T00:00:00+01:00");
export const TIR_PROMO_LABEL = "Offre jusqu’au 8/12 à 17h";
export const BOOKS = {
  ramp: {
    label: "Book RAMP",
    checkoutName: "Book RAMP UNLOK · 40 échauffements (PDF)",
    blackFridayPrice: "9,90 €",
    regularPrice: "14,90 €",
  },
  tir: {
    label: "Book Tir",
    checkoutName: "Book Tir UNLOK · 40 exercices (PDF)",
    blackFridayPrice: "9,90 €",
    regularPrice: "14,90 €",
  },
} as const;

export const BOOK_PACK = {
  label: "Pack Book RAMP + Book Tir",
  checkoutName: "Pack UNLOK · Book RAMP + Book Tir (2 PDF)",
  blackFridayPrice: "17,90 €",
  blackFridayPriceCents: 1790,
  price: "19,90 €",
  priceCents: 1990,
  // Tarif normal appliqué jusqu'au 24/12/2026 inclus, aussi utilisé comme référence des offres passées.
  formerPrice: "24,90 €",
  formerPriceCents: 2490,
} as const;

export function isBlackFriday(now: Date = new Date()): boolean {
  return now >= BLACK_FRIDAY_STARTS_AT && now < BLACK_FRIDAY_ENDS_AT;
}

export function isTirPromo(now: Date = new Date()): boolean {
  return now >= TIR_PROMO_STARTS_AT && now < TIR_PROMO_ENDS_AT;
}

export function isBookProduct(value: unknown): value is BookProduct {
  return value === "ramp" || value === "tir" || value === "pack";
}

/** Tarif normal du pack à une date donnée : 24,90 € avant le 25/12/2026, 19,90 € ensuite. */
export function packRegularPriceCents(now: Date = new Date()): number {
  return now >= PACK_PRICE_CHANGES_AT ? BOOK_PACK.priceCents : BOOK_PACK.formerPriceCents;
}

function publicBookPriceCents(product: BookProduct, now: Date): number {
  if (isBlackFriday(now)) return product === "pack" ? BOOK_PACK.blackFridayPriceCents : 990;
  if (product === "tir" && isTirPromo(now)) return 990;
  if (product === "pack" && isTirPromo(now)) return 1990;
  if (product === "pack") return packRegularPriceCents(now);
  return 1490;
}

// Code promo AVENT26 : RAMP à 9,90 €, Pack à 19,90 €, du 14/12/2026 à 12h00 au 15/12/2026 à 12h00 exclu (heure de Paris).
// La validité se décide uniquement côté serveur : le navigateur affiche le résultat renvoyé, jamais son propre calcul.
export const AVENT_CODE = "AVENT26";
export const AVENT_STARTS_AT = new Date("2026-12-14T12:00:00+01:00");
export const AVENT_ENDS_AT = new Date("2026-12-15T12:00:00+01:00");
export const AVENT_PRICE_CENTS = 990;
export const AVENT_PACK_PRICE_CENTS = 1990;

// Code promo NOEL26 : Pack à 19,90 € uniquement, du 21/12/2026 à 00h00 au 24/12/2026 à 23h59 inclus (fin exclue le 25/12 à 00h00, heure de Paris).
export const NOEL_CODE = "NOEL26";
export const NOEL_STARTS_AT = new Date("2026-12-21T00:00:00+01:00");
export const NOEL_ENDS_AT = new Date("2026-12-25T00:00:00+01:00");
export const NOEL_PACK_PRICE_CENTS = 1990;

// Un code = une ligne : sa fenêtre (fin exclue), le prix par produit accepté et ses messages de refus.
type BookPromoRule = {
  startsAt: Date;
  endsAt: Date;
  prices: Partial<Record<BookProduct, number>>;
  productMessage: string;
  beforeMessage: string;
};
const BOOK_PROMOS = new Map<string, BookPromoRule>([
  [AVENT_CODE, {
    startsAt: AVENT_STARTS_AT,
    endsAt: AVENT_ENDS_AT,
    prices: { ramp: AVENT_PRICE_CENTS, pack: AVENT_PACK_PRICE_CENTS },
    productMessage: "Ce code est valable uniquement pour le Book RAMP ou le Pack Book RAMP + Book Tir, pas pour le Book Tir seul.",
    beforeMessage: "Ce code est valable à partir du lundi 14 décembre à 12h.",
  }],
  [NOEL_CODE, {
    startsAt: NOEL_STARTS_AT,
    endsAt: NOEL_ENDS_AT,
    prices: { pack: NOEL_PACK_PRICE_CENTS },
    productMessage: "Ce code est valable uniquement pour le Pack Book RAMP + Book Tir.",
    beforeMessage: "Ce code est valable à partir du lundi 21 décembre.",
  }],
]);

export type BookPromoResult =
  | { status: "none" }
  | { status: "valid"; code: string; priceCents: number; regularPriceCents: number }
  | { status: "refused"; message: string };

/** Code saisi, sans tenir compte des majuscules, des minuscules et des espaces autour. */
export function normalizePromoCode(value: unknown): string {
  return typeof value === "string" ? value.trim().toUpperCase() : "";
}

/** Décision unique pour un code promo : accepté avec son prix, ou refusé avec le message à afficher. */
export function checkBookPromo(product: BookProduct, rawCode: unknown, now: Date): BookPromoResult {
  const code = normalizePromoCode(rawCode);
  if (!code) return { status: "none" };
  const rule = BOOK_PROMOS.get(code);
  if (!rule) return { status: "refused", message: "Ce code n'est pas valide." };
  const promoPriceCents = rule.prices[product];
  if (promoPriceCents === undefined) return { status: "refused", message: rule.productMessage };
  if (now < rule.startsAt) return { status: "refused", message: rule.beforeMessage };
  if (now >= rule.endsAt) return { status: "refused", message: "Ce code n'est plus valable." };
  const regularPriceCents = publicBookPriceCents(product, now);
  return { status: "valid", code, priceCents: Math.min(regularPriceCents, promoPriceCents), regularPriceCents };
}

/** Prix en centimes d'un book ou du pack à une date donnée, avec un éventuel code promo. */
export function bookPriceCents(product: BookProduct, now: Date = new Date(), promoCode?: unknown): number {
  const promo = checkBookPromo(product, promoCode, now);
  return promo.status === "valid" ? promo.priceCents : publicBookPriceCents(product, now);
}

/** Prix du pack à afficher : pendant un code en cours, le prix avec ce code, déjà ajouté au paiement. */
export function packOffer(now: Date = new Date()): { cents: number; regularCents: number; code: string | null } {
  const regularCents = publicBookPriceCents("pack", now);
  const promo = checkBookPromo("pack", NOEL_CODE, now);
  return promo.status === "valid" && promo.priceCents < regularCents
    ? { cents: promo.priceCents, regularCents, code: promo.code }
    : { cents: regularCents, regularCents, code: null };
}

export function rampPriceCents(now: Date = new Date()): number {
  return bookPriceCents("ramp", now);
}

export function formatBookPrice(product: BookProduct, now: Date = new Date()): string {
  return `${(bookPriceCents(product, now) / 100).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
}
