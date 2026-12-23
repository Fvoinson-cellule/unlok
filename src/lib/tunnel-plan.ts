import type { BfCustomer } from "./bf-follow-up";
import { calendarDaysSince } from "./follow-up";
import { hasEmailConsent } from "./noel-email";

/** Les nouveaux emails (9 jours après l'extrait, 7 jours après l'achat) ne visent que les contacts arrivés depuis cette date. */
export const TUNNEL_STARTS_AT = new Date("2026-12-23T00:00:00+01:00");
export const LAST_DELAY_DAYS = 9;
export const PLAYBOOK_DELAY_DAYS = 7;

const isBook = (c: BfCustomer) => /book|pack|extrait/i.test(c.detail ?? "");

/** Adresses à servir aujourd'hui pour le dernier email aux prospects et l'invitation Playbook aux acheteurs. */
export function planTunnelExtras(
  customers: BfCustomer[],
  unsubscribed: ReadonlySet<string>,
  already: { dernier: ReadonlySet<string>; playbook: ReadonlySet<string> },
  now: Date,
): { dernier: string[]; playbook: string[] } {
  const contacts = new Map<string, BfCustomer[]>();
  for (const customer of customers) {
    const email = customer.email.trim().toLowerCase();
    if (!email || unsubscribed.has(email) || !isBook(customer)) continue;
    contacts.set(email, [...(contacts.get(email) ?? []), customer]);
  }
  const plan = { dernier: [] as string[], playbook: [] as string[] };
  const first = (rows: BfCustomer[]) => rows.map((r) => r.created_at).sort((a, b) => Date.parse(a) - Date.parse(b))[0]!;
  for (const [email, rows] of contacts) {
    const purchases = rows.filter((r) => r.amount_cents != null);
    const since = first(purchases.length ? purchases : rows);
    if (new Date(since) < TUNNEL_STARTS_AT) continue;
    const days = calendarDaysSince(since, now);
    if (purchases.length) {
      if (days >= PLAYBOOK_DELAY_DAYS && !already.playbook.has(email)) plan.playbook.push(email);
      continue;
    }
    // Le dernier email suit toujours la deuxième relance, avec au moins 3 jours d'écart.
    const step2 = rows.map((r) => r.followed_up_step2_at).find(Boolean);
    if (days >= LAST_DELAY_DAYS && step2 && calendarDaysSince(step2, now) >= 3 && rows.some((r) => hasEmailConsent(r.detail)) && !already.dernier.has(email)) {
      plan.dernier.push(email);
    }
  }
  return plan;
}
