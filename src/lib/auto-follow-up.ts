import { BF_SEGMENT_IDS, getBfFollowUpGroups, type BfCustomer, type BfSegmentId } from "./bf-follow-up";
import { calendarDaysSince } from "./follow-up";
import { hasEmailConsent } from "./noel-email";

export const AUTO_HOUR = 8;
export const AUTO_BATCH = 20;
export const NOEL_QUIET_DAYS = 2;

export const segmentCampaign = (segment: BfSegmentId) => `relance-${segment}`;

export function parisHour(now: Date): number {
  const parts = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", hourCycle: "h23" }).formatToParts(now);
  return Number(parts.find((part) => part.type === "hour")?.value);
}

export type AutoBatch = { segment: BfSegmentId; ids: string[]; emails: string[] };

/**
 * Relances à envoyer pendant ce passage, dans la limite donnée.
 * Prospects : accord enregistré obligatoire, et pause de 2 jours après l'email de Noël.
 */
export function planAutoFollowUps(
  customers: BfCustomer[],
  unsubscribed: ReadonlySet<string>,
  noelSends: ReadonlyMap<string, string>,
  now: Date,
  limit = AUTO_BATCH,
): AutoBatch[] {
  const consenting = new Set(customers.filter((c) => hasEmailConsent(c.detail)).map((c) => c.email.trim().toLowerCase()));
  const groups = getBfFollowUpGroups(customers, now, unsubscribed);
  const used = new Set<string>();
  const plan: AutoBatch[] = [];
  for (const segment of BF_SEGMENT_IDS) {
    const buyers = segment === 3 || segment === 4 || segment === 7;
    const emails = (groups.find((g) => g.id === segment)?.emails ?? [])
      .filter((email) => {
        if (used.has(email)) return false;
        if (buyers) return true;
        const noel = noelSends.get(email);
        return consenting.has(email) && (!noel || calendarDaysSince(noel, now) >= NOEL_QUIET_DAYS);
      })
      .slice(0, limit - used.size);
    if (!emails.length) continue;
    for (const email of emails) used.add(email);
    const selected = new Set(emails);
    plan.push({ segment, emails, ids: customers.filter((c) => selected.has(c.email.trim().toLowerCase())).map((c) => c.id) });
  }
  return plan;
}
