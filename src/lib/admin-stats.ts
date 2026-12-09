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