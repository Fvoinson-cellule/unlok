import { firstContacts, type AdminContact } from "./admin-stats";
import { AUTO_HOUR, parisHour, planAutoFollowUps } from "./auto-follow-up";
import type { BfCustomer } from "./bf-follow-up";
import { VIDEO_SOURCES, type VideoSource } from "./extrait-video.schema";
import { calendarDaysSince } from "./follow-up";
import { saleSource } from "./sale-source";

// Chiffres de la page d'accueil de l'admin. Tout est en jours calendaires, heure de Paris.
export const DEFAULT_GOAL = 20;
export const EMAIL_WINDOW_DAYS = 7;
const AUTO_FIRST_DAY = new Date("2026-12-22T00:00:00+01:00");

const normalized = (row: { email: string }) => row.email.trim().toLowerCase();
const isSale = (row: AdminContact) => (row.amount_cents ?? 0) > 0;
const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;

export type Compared = { now: number; before: number };

/** 7 derniers jours (aujourd'hui compris) et les 7 jours d'avant. */
export function weekComparison(customers: readonly AdminContact[], now = new Date()): { sales: Compared; revenue: Compared; contacts: Compared } {
  const age = (row: AdminContact) => calendarDaysSince(row.created_at, now);
  const split = <T extends AdminContact>(rows: readonly T[], value: (row: T) => number): Compared => ({
    now: rows.filter((r) => age(r) >= 0 && age(r) < 7).reduce((sum, r) => sum + value(r), 0),
    before: rows.filter((r) => age(r) >= 7 && age(r) < 14).reduce((sum, r) => sum + value(r), 0),
  });
  const sales = customers.filter(isSale);
  return { sales: split(sales, () => 1), revenue: split(sales, (r) => r.amount_cents ?? 0), contacts: split(firstContacts(customers), () => 1) };
}

/** Une phrase simple. Un écart de moins de 15 % sur les inscrits est considéré comme stable. */
export function weekSentence({ sales, contacts }: { sales: Compared; contacts: Compared }): string {
  const salesText =
    sales.now === 0 && sales.before === 0
      ? "Pas de vente sur ces deux semaines"
      : sales.now === sales.before
        ? `Ventes stables, ${sales.now} comme la semaine d'avant`
        : `Les ventes ${sales.now > sales.before ? "montent" : "baissent"}, ${sales.now} contre ${sales.before} la semaine d'avant`;
  const gap = contacts.before ? (contacts.now - contacts.before) / contacts.before : contacts.now ? 1 : 0;
  const contactsText = Math.abs(gap) <= 0.15 ? "Les inscriptions sont stables" : gap > 0 ? "Les inscriptions montent" : "Les inscriptions baissent";
  return `${salesText}. ${contactsText}.`;
}

export function monthSales(customers: readonly AdminContact[], now = new Date()): number {
  const month = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit" });
  const current = month.format(now);
  return customers.filter((row) => isSale(row) && month.format(new Date(row.created_at)) === current).length;
}

export type DayPoint = { day: string; label: string; contacts: number; sales: number };
export function dailyPoints(customers: readonly AdminContact[], now = new Date(), days = 14): DayPoint[] {
  const day = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "2-digit" });
  const label = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", weekday: "long", day: "numeric", month: "long" });
  const points = Array.from({ length: days }, (_, i) => {
    // Midi UTC reste dans le bon jour de Paris, même au changement d'heure.
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(now).split("-").map(Number);
    const date = new Date(Date.UTC(parts[0] ?? 0, (parts[1] ?? 1) - 1, (parts[2] ?? 1) - (days - 1 - i), 12));
    return { day: day.format(date), label: label.format(date), contacts: 0, sales: 0 };
  });
  const add = (row: AdminContact, key: "contacts" | "sales") => {
    const point = points[days - 1 - calendarDaysSince(row.created_at, now)];
    if (point) point[key] += 1;
  };
  for (const row of firstContacts(customers)) add(row, "contacts");
  for (const row of customers) if (isSale(row)) add(row, "sales");
  return points;
}

const sourceLabel = (detail: string | null | undefined) => {
  const source = saleSource(detail);
  return source ? SOURCE_LABELS[source] : null;
};

export type LastSale = { id: string; product: string; cents: number; code: string | null; source: string | null; date: string };
/** Le détail d'une séance contient des informations personnelles : on n'affiche que le type de produit. */
export function lastSales(customers: readonly (AdminContact & { id: string })[], count = 5): LastSale[] {
  return customers
    .filter(isSale)
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
    .slice(0, count)
    .map((row) => {
      const detail = (row.detail ?? "").toLowerCase();
      const pack = detail.includes("pack") || (detail.includes("tir") && detail.includes("ramp"));
      const product = row.segment !== "coach" ? "Séance" : pack ? "Pack complet" : detail.includes("tir") ? "Book Tir" : detail.includes("ramp") ? "Book RAMP" : "Autre";
      return { id: row.id, product, cents: row.amount_cents ?? 0, code: row.segment === "coach" ? (/· code ([A-Z0-9]{3,20})$/.exec(row.detail ?? "")?.[1] ?? null) : null, source: row.segment === "coach" ? sourceLabel(row.detail) : null, date: row.created_at };
    });
}

export function excerptConversion(customers: readonly AdminContact[]): { excerpts: number; buyers: number } {
  const excerpts = new Map<string, number>();
  for (const row of customers) {
    if (row.segment !== "coach" || row.amount_cents != null) continue;
    const at = Date.parse(row.created_at);
    excerpts.set(normalized(row), Math.min(at, excerpts.get(normalized(row)) ?? Infinity));
  }
  const buyers = new Set(customers.filter((r) => isSale(r) && r.segment === "coach" && Date.parse(r.created_at) > (excerpts.get(normalized(r)) ?? Infinity)).map(normalized));
  return { excerpts: excerpts.size, buyers: buyers.size };
}

export type EmailResult = { key: string; label: string; sent: number; buyers: number };
/** Achats dans les 7 jours qui suivent un email. C'est une indication, pas une preuve que l'email a déclenché l'achat. */
export function emailResults(customers: readonly BfCustomer[], noelSends: ReadonlyMap<string, string>): EmailResult[] {
  const latest = (column: "followed_up_bf_at" | "followed_up_step2_at") => {
    const sends = new Map<string, string>();
    for (const row of customers) {
      const at = row[column];
      const email = normalized(row);
      if (at && (!sends.has(email) || Date.parse(at) > Date.parse(sends.get(email)!))) sends.set(email, at);
    }
    return sends;
  };
  const sales = customers.filter(isSale);
  const result = (key: string, label: string, sends: ReadonlyMap<string, string>): EmailResult => ({
    key,
    label,
    sent: sends.size,
    buyers: new Set(
      sales
        .filter((row) => {
          const sentAt = sends.get(normalized(row));
          if (!sentAt) return false;
          const delay = Date.parse(row.created_at) - Date.parse(sentAt);
          return delay > 0 && delay <= EMAIL_WINDOW_DAYS * 86_400_000;
        })
        .map(normalized),
    ).size,
  });
  return [result("noel", "Email de Noël", noelSends), result("etape1", "Première relance", latest("followed_up_bf_at")), result("etape2", "Deuxième relance", latest("followed_up_step2_at"))].filter((r) => r.sent > 0);
}

export const SOURCE_LABELS: Record<VideoSource, string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  story: "Stories",
  facebook: "Facebook",
  email: "Emails",
  linkedin: "LinkedIn",
  autre: "Origine inconnue",
};
/** Provenance des inscrits par extrait sur 30 jours, la plus forte en premier, l'inconnue à la fin. */
export function contactSources(customers: readonly AdminContact[], now = new Date(), days = 30): { key: VideoSource; label: string; count: number }[] {
  const counts = new Map<VideoSource, number>();
  for (const row of firstContacts(customers)) {
    const age = calendarDaysSince(row.created_at, now);
    if (age < 0 || age >= days || row.segment !== "coach" || row.amount_cents != null) continue;
    const written = (row.detail ?? "").split("·")[1]?.trim();
    const key = VIDEO_SOURCES.find((source) => source === written) ?? "autre";
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts].map(([key, count]) => ({ key, label: SOURCE_LABELS[key], count })).sort((a, b) => Number(a.key === "autre") - Number(b.key === "autre") || b.count - a.count);
}

/** Ventes de books sur 30 jours, par provenance. Les ventes d'avant l'enregistrement restent en origine inconnue. */
export function saleSources(customers: readonly AdminContact[], now = new Date(), days = 30): { key: VideoSource; label: string; count: number; cents: number }[] {
  const totals = new Map<VideoSource, { count: number; cents: number }>();
  for (const row of customers) {
    const age = calendarDaysSince(row.created_at, now);
    if (!isSale(row) || row.segment !== "coach" || age < 0 || age >= days) continue;
    const key = saleSource(row.detail) ?? "autre";
    const total = totals.get(key) ?? { count: 0, cents: 0 };
    totals.set(key, { count: total.count + 1, cents: total.cents + (row.amount_cents ?? 0) });
  }
  return [...totals].map(([key, total]) => ({ key, label: SOURCE_LABELS[key], ...total })).sort((a, b) => Number(a.key === "autre") - Number(b.key === "autre") || b.cents - a.cents);
}

/** Alertes : uniquement ce qui demande une action. */
export function alerts(
  customers: readonly BfCustomer[],
  context: { unsubscribed: ReadonlySet<string> | null; noelSends: ReadonlyMap<string, string>; paused: boolean | null },
  now = new Date(),
): string[] {
  const list: string[] = [];
  const youngest = (rows: readonly AdminContact[]) => (rows.length ? Math.min(...rows.map((r) => Math.max(0, calendarDaysSince(r.created_at, now)))) : null);
  const sale = youngest(customers.filter(isSale));
  if (sale !== null && sale >= 7) list.push(`Aucune vente depuis ${sale} jours.`);
  const contact = youngest(firstContacts(customers));
  if (contact !== null && contact >= 2) list.push(`Aucune inscription depuis ${contact} jours. Vérifie que la page des extraits fonctionne.`);
  if (context.paused === null) list.push("L'état des relances automatiques n'a pas pu être lu. Actualise la page.");
  else if (context.paused) list.push("Les relances automatiques sont en pause.");
  else if (context.unsubscribed && now >= AUTO_FIRST_DAY && parisHour(now) > AUTO_HOUR) {
    const waiting = planAutoFollowUps([...customers], context.unsubscribed, context.noelSends, now, 1000).reduce((sum, batch) => sum + batch.emails.length, 0);
    if (waiting) list.push(`${plural(waiting, "relance n'est pas partie", "relances ne sont pas parties")} ce matin. Regarde l'onglet Relances.`);
  }
  return list;
}
