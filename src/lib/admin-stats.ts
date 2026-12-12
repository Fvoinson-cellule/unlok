import { calendarDaysSince } from "./follow-up";

/** Uses the previous calendar day in Paris, not a rolling 24 hour window. */
export function countYesterdayContacts(
  customers: readonly { email: string; created_at: string }[],
  now = new Date(),
): number {
  return new Set(
    customers
      .filter((customer) => calendarDaysSince(customer.created_at, now) === 1)
      .map((customer) => customer.email.trim().toLowerCase()),
  ).size;
}
export interface AdminContact {
  email: string;
  created_at: string;
  segment: string;
  detail: string | null;
  source_id: string | null;
  amount_cents: number | null;
}
export type Acquisition = "ramp" | "tir" | "achat" | "club" | "autre";
export const ACQUISITIONS: { key: Acquisition; label: string }[] = [
  { key: "ramp", label: "Extrait RAMP" }, { key: "tir", label: "Extrait Tir" },
  { key: "achat", label: "Achat à la première inscription" }, { key: "club", label: "Guide Club" },
  { key: "autre", label: "Autres contacts" },
];
export function acquisitionOf(row: AdminContact): Acquisition {
  if ((row.amount_cents ?? 0) > 0) return "achat";
  if (row.segment === "club") return "club";
  const source = `${row.source_id ?? ""} ${row.detail ?? ""}`.toLowerCase();
  if (row.segment === "coach" && source.includes("tir")) return "tir";
  if (row.segment === "coach" && source.includes("ramp")) return "ramp";
  return "autre";
}
export function firstContacts(customers: readonly AdminContact[]) {
  const unique = new Map<string, AdminContact>();
  for (const row of [...customers].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at))) {
    const email = row.email.trim().toLowerCase();
    if (email && !unique.has(email)) unique.set(email, row);
  }
  return [...unique.values()];
}
export function adminDashboard(customers: readonly AdminContact[], days: number | null, now = new Date()) {
  const inPeriod = (row: AdminContact) => {
    const age = calendarDaysSince(row.created_at, now);
    return age >= 0 && (days === null || age < days);
  };
  const first = firstContacts(customers).filter(inPeriod);
  const sales = customers.filter((row) => (row.amount_cents ?? 0) > 0 && inPeriod(row));
  const revenue = sales.reduce((sum, row) => sum + (row.amount_cents ?? 0), 0);
  const products = ["ramp", "tir", "pack", "autre"].map((key) => {
    const rows = sales.filter((row) => {
      const detail = (row.detail ?? "").toLowerCase();
      const product = row.segment !== "coach" ? "autre" : detail.includes("pack") || (detail.includes("tir") && detail.includes("ramp")) ? "pack" : detail.includes("tir") ? "tir" : detail.includes("ramp") ? "ramp" : "autre";
      return product === key;
    });
    return { key, count: rows.length, revenue: rows.reduce((sum, row) => sum + (row.amount_cents ?? 0), 0) };
  });
  const chartDays = days ?? Math.max(1, ...first.map((row) => calendarDaysSince(row.created_at, now) + 1));
  const dateFormat = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "2-digit", month: "2-digit" });
  // Noon UTC remains within the intended Paris calendar day, including DST changes.
  const parisParts = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(now).split("-").map(Number);
  const anchor = Date.UTC(parisParts[0] ?? 0, (parisParts[1] ?? 1) - 1, parisParts[2] ?? 1, 12);
  const daily = Array.from({ length: chartDays }, (_, index) => {
    const age = chartDays - index - 1;
    const counts: Record<Acquisition, number> = { ramp: 0, tir: 0, achat: 0, club: 0, autre: 0 };
    for (const row of first) if (calendarDaysSince(row.created_at, now) === age) counts[acquisitionOf(row)] += 1;
    return { label: dateFormat.format(new Date(anchor - age * 86_400_000)), counts, total: Object.values(counts).reduce((a, b) => a + b, 0) };
  });
  return { revenue, sales: sales.length, buyers: new Set(sales.map((row) => row.email.trim().toLowerCase())).size, contacts: first.length, average: sales.length ? revenue / sales.length : 0, products, daily };
}

export function matchesContactFilter(row: AdminContact, filter: string, buyerEmails: ReadonlySet<string>): boolean {
  const buyer = buyerEmails.has(row.email.trim().toLowerCase());
  if (filter === "acheteurs") return buyer && (row.amount_cents ?? 0) > 0;
  if (filter === "extraits") return !buyer && (row.detail ?? "").toLowerCase().includes("extrait") && (row.amount_cents ?? 0) <= 0;
  return true;
}
