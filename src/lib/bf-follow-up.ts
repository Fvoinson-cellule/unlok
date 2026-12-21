import { calendarDaysSince, detectFollowUpKind, type FollowUpCustomer } from "./follow-up";
import { NOEL_CODE, checkBookPromo, packRegularPriceCents } from "./pricing";
import { withGeneralUnsubscribe } from "./unsubscribe";

const NO_UNSUBSCRIBED: ReadonlySet<string> = new Set();

export const BF_SEGMENT_IDS = [1, 2, 5, 6, 3, 4, 7] as const;
export type BfSegmentId = (typeof BF_SEGMENT_IDS)[number];
export type BfCustomer = FollowUpCustomer & {
  name?: string | null;
  followed_up_bf_at: string | null;
  followed_up_step2_at?: string | null;
  followed_up_review_at?: string | null;
};
export const BF_OFFER_URLS = {
  tir: "https://unlokbasketball.com/coach?book=tir&src=autre",
  ramp: "https://unlokbasketball.com/coach?book=ramp&src=autre",
} as const;
export const BF_REVIEW_URL = "https://unlokbasketball.com/coach#avis";
export const BF_TEST_RECIPIENT = "f.voinson@gmail.com";
export const STEP1_DELAY_DAYS = 2;
export const STEP2_DELAY_DAYS = 5;
export const REVIEW_DELAY_DAYS = 3;

// {LIEN_OFFRE} est remplacé par le lien du book dont parle la relance (bfTargetUrl).
// {PRIX_PACK} est remplacé par le tarif normal du pack à la date de l'envoi (bfTemplate).
const TEMPLATES: Record<BfSegmentId, { step: string; label: string; audience: string; subject: string; body: string }> = {
  1: {
    step: "Étape 1 · J+2",
    label: "Relance Extrait Tir",
    audience: "Extrait Tir téléchargé il y a au moins 2 jours (date seule), sans achat",
    subject: "Tu as testé l'extrait du Book Tir ?",
    body: "Salut,\n\nTu as téléchargé l'extrait du Book Tir. Je voulais savoir si tu as pu le tester avec tes joueurs.\n\nLe Book complet, c'est 40 exercices de tir prêts à poser en séance, avec le but, la consigne et les variantes. Tu ouvres, tu choisis, tu fais.\n\nBook Tir : 14,90 €\nPack Tir + RAMP : {PRIX_PACK} (le plus populaire)\n\nTu les trouves ici : {LIEN_OFFRE}\n\nUne question ? Réponds simplement à ce mail, je lis tout.\n\nSportivement,",
  },
  2: {
    step: "Étape 1 · J+2",
    label: "Relance Extrait RAMP",
    audience: "Extrait RAMP téléchargé il y a au moins 2 jours (date seule), sans achat",
    subject: "Tu as testé l'extrait du Book RAMP ?",
    body: "Salut,\n\nTu as téléchargé l'extrait du Book RAMP. Je voulais savoir si tu as pu l'utiliser pour préparer tes échauffements.\n\nLe Book complet, c'est 40 échauffements, 10 par lettre R A M P. Chacun assemble le sien comme il faut.\n\nBook RAMP : 14,90 €\nPack Tir + RAMP : {PRIX_PACK} (le plus populaire)\n\nTu les trouves ici : {LIEN_OFFRE}\n\nUne question ? Réponds simplement à ce mail, je lis tout.\n\nSportivement,",
  },
  5: {
    step: "Étape 2 · J+5",
    label: "Découverte RAMP après extrait Tir",
    audience: "Extrait Tir téléchargé il y a au moins 5 jours (date seule), étape 1 envoyée, sans achat",
    subject: "Et pour tes échauffements en début de séance ?",
    body: "Salut,\n\nTu as téléchargé l'extrait du Book Tir récemment. Si tu veux aussi structurer tes débuts de séance sans perdre de temps, j'ai conçu un deuxième book dédié à l'échauffement.\n\nLe Book RAMP, c'est 40 échauffements en 4 familles (10 par lettre R A M P) que j'utilise avec mes équipes. Tu pioches et tu assembles ta séance en quelques minutes.\n\nBook RAMP : 14,90 €\nPack Tir + RAMP : {PRIX_PACK} (le plus populaire)\n\nTu les trouves ici : {LIEN_OFFRE}\n\nUne question ? Réponds simplement à ce mail, je lis tout.\n\nSportivement,",
  },
  6: {
    step: "Étape 2 · J+5",
    label: "Découverte Tir après extrait RAMP",
    audience: "Extrait RAMP téléchargé il y a au moins 5 jours (date seule), étape 1 envoyée, sans achat",
    subject: "Et pour tes séances de tir ?",
    body: "Salut,\n\nTu as téléchargé l'extrait du Book RAMP récemment. Si tu veux aussi renouveler ton travail sur le tir avec tes joueurs, j'ai conçu un deuxième book dédié au tir.\n\nLe Book Tir, c'est 40 exercices de tir prêts à poser en séance, avec le but, la consigne et les variantes. Tu ouvres, tu choisis, tu fais.\n\nBook Tir : 14,90 €\nPack Tir + RAMP : {PRIX_PACK} (le plus populaire)\n\nTu les trouves ici : {LIEN_OFFRE}\n\nUne question ? Réponds simplement à ce mail, je lis tout.\n\nSportivement,",
  },
  3: {
    step: "Clients",
    label: "RAMP pour acheteurs du Book Tir",
    audience: "Coachs ayant acheté le Book Tir seul",
    subject: "Et ton échauffement ?",
    body: "Salut,\n\nMerci d'avoir pris le Book Tir. Tes séances de tir sont prêtes, et pour l'échauffement ?\n\nLe Book RAMP, c'est 40 échauffements en 4 familles, que j'utilise avec mes équipes. Tu assembles celui qu'il te faut avant chaque séance.\n\nBook RAMP : 14,90 €\n\nTu le trouves ici : {LIEN_OFFRE}\n\nUne question ? Réponds simplement à ce mail, je lis tout.\n\nSportivement,",
  },
  4: {
    step: "Clients",
    label: "Tir pour acheteurs du Book RAMP",
    audience: "Coachs ayant acheté le Book RAMP seul",
    subject: "Et tes séances de tir ?",
    body: "Salut,\n\nMerci d'avoir pris le Book RAMP. Tes échauffements sont prêts, et pour le tir ?\n\nLe Book Tir, c'est 40 exercices de tir prêts à poser en séance, avec le but, la consigne et les variantes.\n\nBook Tir : 14,90 €\n\nTu le trouves ici : {LIEN_OFFRE}\n\nUne question ? Réponds simplement à ce mail, je lis tout.\n\nSportivement,",
  },
  7: {
    step: "Avis · J+3",
    label: "Demande d'avis clients",
    audience: "Acheteurs d'un book ou du pack depuis au moins 3 jours (date seule), tant que la demande n'a pas encore été envoyée",
    subject: "Ton avis compte sur les books Unlok",
    body: "Salut,\n\nMerci encore pour ta confiance sur les books Unlok. J'espère que tu as déjà pu tester des exercices avec ton équipe.\n\nSi tu as deux minutes, ton retour sur le terrain aide énormément d'autres coachs à découvrir la méthode.\n\nTu peux poster ton avis directement ici : https://unlokbasketball.com/coach#avis\n\nMerci d'avance et bonne séance,\n\nSportivement,",
  },
};

export function isBfSegmentId(value: unknown): value is BfSegmentId {
  return BF_SEGMENT_IDS.some((id) => id === value);
}

export function getFollowUpColumn(segment: BfSegmentId): "followed_up_bf_at" | "followed_up_step2_at" | "followed_up_review_at" {
  if (segment === 5 || segment === 6) return "followed_up_step2_at";
  if (segment === 7) return "followed_up_review_at";
  return "followed_up_bf_at";
}

function earliestIso(current: string | null, candidate: string): string {
  if (!current) return candidate;
  return new Date(candidate).getTime() < new Date(current).getTime() ? candidate : current;
}

function latestIso(current: string | null, candidate: string | null | undefined): string | null {
  if (!candidate) return current;
  if (!current) return candidate;
  return new Date(candidate).getTime() > new Date(current).getTime() ? candidate : current;
}

function bookKinds(customer: BfCustomer): Set<"tir" | "ramp"> {
  const kinds = new Set<"tir" | "ramp">();
  const kind = detectFollowUpKind(customer);
  if (kind === "tir" || kind === "ramp") kinds.add(kind);
  // A combined pack owns both books, although the existing detector returns Tir first.
  if (kind === "tir" && /ramp/i.test(customer.detail ?? "")) {
    const other = detectFollowUpKind({ ...customer, detail: customer.detail?.replace(/tir/gi, "") ?? null });
    if (other === "ramp") kinds.add(other);
  }
  return kinds;
}

/** Lien ouvert par une relance : l'onglet du book dont parle l'email, ou la page d'avis. */
export function bfTargetUrl(id: BfSegmentId): string {
  if (id === 7) return BF_REVIEW_URL;
  return id === 1 || id === 4 || id === 6 ? BF_OFFER_URLS.tir : BF_OFFER_URLS.ramp;
}

/** Modèle d'une relance avec le tarif normal du pack en vigueur à la date donnée. */
export function bfTemplate(id: BfSegmentId, now: Date = new Date()) {
  const template = TEMPLATES[id];
  const euros = (cents: number) => `${(cents / 100).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
  const noel = checkBookPromo("pack", NOEL_CODE, now);
  const packPrice = noel.status === "valid"
    ? `${euros(noel.priceCents)} avec le code ${NOEL_CODE} au lieu de ${euros(noel.regularPriceCents)}`
    : euros(packRegularPriceCents(now));
  return { ...template, body: template.body.replaceAll("{PRIX_PACK}", packPrice).replaceAll("{LIEN_OFFRE}", bfTargetUrl(id)) };
}

/**
 * Groupes de relance du jour. Une adresse désinscrite n'entre dans aucun groupe,
 * donc ni dans les compteurs, ni dans les listes Cci, ni dans les envois.
 */
export function getBfFollowUpGroups(customers: BfCustomer[], now = new Date(), unsubscribed: ReadonlySet<string> = NO_UNSUBSCRIBED) {
  const contacts = new Map<string, BfCustomer[]>();
  for (const customer of customers) {
    const email = customer.email.trim().toLowerCase();
    if (!email || unsubscribed.has(email)) continue;
    const records = contacts.get(email) ?? [];
    records.push(customer);
    contacts.set(email, records);
  }
  const groups = BF_SEGMENT_IDS.map((id) => ({
    id, ...bfTemplate(id, now), manualBody: "", emails: [] as string[], ids: [] as string[], gmailUrl: null as string | null,
  }));
  // Envoi manuel en Cci : pas de lien personnel possible, le texte donne le lien général.
  for (const group of groups) group.manualBody = withGeneralUnsubscribe(group.body);
  for (const [email, records] of contacts) {
    let step1SentAt: string | null = null;
    for (const record of records) step1SentAt = latestIso(step1SentAt, record.followed_up_bf_at);
    const hasStep1 = step1SentAt !== null;
    const hasStep2 = records.some((record) => Boolean(record.followed_up_step2_at));
    const hasReview = records.some((record) => Boolean(record.followed_up_review_at));
    const purchased = new Set<"tir" | "ramp">();
    const excerpts = new Set<"tir" | "ramp">();
    let earliestExcerptAt: string | null = null;
    let earliestPurchaseAt: string | null = null;
    for (const record of records) {
      const kinds = bookKinds(record);
      if (record.amount_cents != null && kinds.size > 0) {
        for (const kind of kinds) purchased.add(kind);
        earliestPurchaseAt = earliestIso(earliestPurchaseAt, record.created_at);
      } else if (kinds.size > 0 && (/^(video|free)-(tir|ramp):/i.test(record.source_id ?? "") || /extrait/i.test(record.detail ?? ""))) {
        for (const kind of kinds) excerpts.add(kind);
        earliestExcerptAt = earliestIso(earliestExcerptAt, record.created_at);
      }
    }
    const matchedSegments: BfSegmentId[] = [];
    if (purchased.size > 0) {
      if (!hasStep1) {
        if (purchased.has("tir") && !purchased.has("ramp") && !excerpts.has("ramp")) matchedSegments.push(3);
        else if (purchased.has("ramp") && !purchased.has("tir") && !excerpts.has("tir")) matchedSegments.push(4);
      }
      if (!hasReview && earliestPurchaseAt && calendarDaysSince(earliestPurchaseAt, now) >= REVIEW_DELAY_DAYS) {
        matchedSegments.push(7);
      }
    } else if (earliestExcerptAt) {
      const daysSinceExcerpt = calendarDaysSince(earliestExcerptAt, now);
      if (!hasStep1 && daysSinceExcerpt >= STEP1_DELAY_DAYS) {
        if (excerpts.has("tir")) matchedSegments.push(1);
        else if (excerpts.has("ramp")) matchedSegments.push(2);
      } else if (step1SentAt !== null && !hasStep2 && daysSinceExcerpt >= STEP2_DELAY_DAYS && calendarDaysSince(step1SentAt, now) >= 1) {
        if (excerpts.has("tir") && !excerpts.has("ramp")) matchedSegments.push(5);
        else if (excerpts.has("ramp") && !excerpts.has("tir")) matchedSegments.push(6);
      }
    }
    for (const segment of matchedSegments) {
      const group = groups.find((g) => g.id === segment);
      if (!group) continue;
      group.emails.push(email);
      group.ids.push(...records.map((record) => record.id));
    }
  }
  for (const group of groups) {
    group.emails.sort();
    group.ids = [...new Set(group.ids)];
    if (!group.emails.length) continue;
    const params = new URLSearchParams({
      authuser: "unlok.basketball@gmail.com", view: "cm", fs: "1",
      bcc: group.emails.join(","), su: group.subject, body: group.manualBody,
    });
    group.gmailUrl = `https://mail.google.com/mail/?${params.toString()}`;
  }
  return groups;
}

// Recheck eligibility at confirmation time, retaining all records for each selected email.
export function getBfMarkIds(customers: BfCustomer[], segment: BfSegmentId, selectedIds: string[], now = new Date(), unsubscribed: ReadonlySet<string> = NO_UNSUBSCRIBED): string[] {
  const group = getBfFollowUpGroups(customers, now, unsubscribed).find((g) => g.id === segment);
  if (!group) return [];
  const selected = new Set(selectedIds);
  const emails = new Set(customers.filter((c) => selected.has(c.id) && group.ids.includes(c.id)).map((c) => c.email.trim().toLowerCase()));
  return customers.filter((c) => emails.has(c.email.trim().toLowerCase())).map((c) => c.id);
}
