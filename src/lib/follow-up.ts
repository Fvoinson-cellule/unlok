import { withGeneralUnsubscribe } from "./unsubscribe";

export type FollowUpKind = "tir" | "ramp" | "club";

export interface FollowUpCustomer {
  id: string;
  segment: string;
  email: string;
  detail: string | null;
  amount_cents: number | null;
  source_id: string | null;
  created_at: string;
  followed_up_at: string | null;
}

const PARIS_DATE = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Paris",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function parisDayNumber(date: Date): number {
  const [y, m, d] = PARIS_DATE.format(date).split("-").map(Number);
  return Math.floor(Date.UTC(y ?? 0, (m ?? 1) - 1, d ?? 1) / 86_400_000);
}

export function calendarDaysSince(createdAt: string, now = new Date()): number {
  const created = new Date(createdAt);
  if (Number.isNaN(created.getTime())) return -1;
  return parisDayNumber(now) - parisDayNumber(created);
}

export function detectFollowUpKind(c: Pick<FollowUpCustomer, "segment" | "source_id" | "detail">): FollowUpKind | null {
  if (c.segment === "club" || c.source_id?.startsWith("club:")) return "club";
  if (c.segment !== "coach") return null;
  const src = (c.source_id ?? "").toLowerCase();
  const detail = (c.detail ?? "").toLowerCase();
  if (src.startsWith("video-tir:") || src.startsWith("free-tir:") || detail.includes("tir")) return "tir";
  if (src.startsWith("video-ramp:") || src.startsWith("free-ramp:") || detail.includes("ramp")) return "ramp";
  return null;
}

export const FOLLOW_UP_TEMPLATES: Record<FollowUpKind, { label: string; subject: string; body: string }> = {
  tir: {
    label: "Extrait Tir",
    subject: "Un retour sur l'exercice de tir ?",
    body: "Hello,\n\nJ'espère que l'extrait vidéo t'a plu et que tu as pu tester la situation sur le terrain.\nSi tu veux aller plus loin avec le Book complet, il est disponible ici : https://unlokbasketball.com/coach\n\nBonne séance,\n\n",
  },
  ramp: {
    label: "Extrait RAMP",
    subject: "Un retour sur l'extrait RAMP ?",
    body: "Hello,\n\nJ'espère que l'extrait t'a été utile pour préparer tes échauffements.\nSi tu veux accéder au Book complet avec toutes les situations, c'est disponible ici : https://unlokbasketball.com/coach\n\nBonne séance,\n\n",
  },
  club: {
    label: "Guide Club",
    subject: "Suite au guide club",
    body: "Bonjour,\n\nJ'espère que le guide t'apporte des pistes utiles pour le projet de ton club.\nSi tu souhaites échanger sur la mise en place, réponds simplement à cet email.\n\n",
  },
};

function gmailComposeUrl(kind: FollowUpKind, recipients: { to: string } | { bcc: string }): string {
  const tpl = FOLLOW_UP_TEMPLATES[kind];
  const params = new URLSearchParams({
    authuser: "unlok.basketball@gmail.com",
    view: "cm",
    fs: "1",
    ...recipients,
    su: tpl.subject,
    // Envoi manuel : le lien général de désinscription accompagne le texte.
    body: withGeneralUnsubscribe(tpl.body),
  });
  return `https://mail.google.com/mail/?${params.toString()}`;
}

export function buildFollowUpGmailUrl(email: string, kind: FollowUpKind): string {
  return gmailComposeUrl(kind, { to: email.trim() });
}

export interface FollowUpItem {
  customer: FollowUpCustomer;
  kind: FollowUpKind;
  label: string;
  daysSince: number;
  gmailUrl: string;
}

export type BookFollowUpKind = "tir" | "ramp";

export function getBookFollowUpGroups(items: FollowUpItem[]) {
  return (["tir", "ramp"] as const).map((kind) => {
    const members = items.filter((item) => item.kind === kind && item.customer.email.trim());
    const emails = [...new Set(members.map((item) => item.customer.email.trim().toLowerCase()))];
    return {
      kind,
      emails,
      ids: [...new Set(members.map((item) => item.customer.id))],
      gmailUrl: emails.length ? gmailComposeUrl(kind, { bcc: emails.join(",") }) : null,
    };
  });
}

export function getDueFollowUps(customers: FollowUpCustomer[], now = new Date(), unsubscribed: ReadonlySet<string> = new Set()): FollowUpItem[] {
  const items: FollowUpItem[] = [];
  for (const customer of customers) {
    if (customer.followed_up_at || customer.amount_cents != null) continue;
    // Une adresse désinscrite ne reçoit plus aucune relance.
    if (unsubscribed.has(customer.email.trim().toLowerCase())) continue;
    const kind = detectFollowUpKind(customer);
    if (!kind) continue;
    const daysSince = calendarDaysSince(customer.created_at, now);
    if (daysSince < 2) continue;
    items.push({
      customer,
      kind,
      label: FOLLOW_UP_TEMPLATES[kind].label,
      daysSince,
      gmailUrl: buildFollowUpGmailUrl(customer.email, kind),
    });
  }
  return items;
}