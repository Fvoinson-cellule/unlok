import { describe, expect, it } from "vitest";
import { countYesterdayContacts } from "./admin-stats";

describe("yesterday contact counter", () => {
  it("counts only December 8 in Paris, including both ends of the day", () => {
    const customers = [
      { email: "before@example.com", created_at: "2026-12-07T22:59:59.999Z" },
      { email: "start@example.com", created_at: "2026-12-07T23:00:00Z" },
      { email: "end@example.com", created_at: "2026-12-08T22:59:59.999Z" },
      { email: "today@example.com", created_at: "2026-12-08T23:00:00Z" },
    ];
    expect(countYesterdayContacts(customers, new Date("2026-12-09T07:42:00Z"))).toBe(2);
  });

  it("counts each normalized email once, like the existing seven day counter", () => {
    expect(countYesterdayContacts([
      { email: " Coach@example.com ", created_at: "2026-12-08T09:00:00+01:00" },
      { email: "coach@example.com", created_at: "2026-12-08T18:00:00+01:00" },
      { email: "other@example.com", created_at: "2026-12-08T20:00:00+01:00" },
    ], new Date("2026-12-09T08:42:00+01:00"))).toBe(2);
  });

  it("uses calendar days even when yesterday has 23 hours", () => {
    expect(countYesterdayContacts([
      { email: "start@example.com", created_at: "2026-03-28T23:00:00Z" },
      { email: "end@example.com", created_at: "2026-03-29T21:59:59Z" },
      { email: "today@example.com", created_at: "2026-03-29T22:00:00Z" },
    ], new Date("2026-03-30T08:00:00+02:00"))).toBe(2);
  });
});
import { adminDashboard, acquisitionOf, matchesContactFilter } from "./admin-stats";
const contact = (email: string, date: string, amount: number | null = null, detail = "Extrait Tir") => ({ email, created_at: date, amount_cents: amount, detail, source_id: "video-tir:test", segment: "coach" });
describe("admin dashboard", () => {
  const now = new Date("2026-12-12T10:00:00Z");
  it("counts first inscriptions once without losing later sales", () => {
    const stats = adminDashboard([
      contact(" Coach@example.com ", "2026-12-01T10:00:00Z"),
      contact("coach@example.com", "2026-12-11T10:00:00Z", 2490, "Pack complet"),
      contact("coach@example.com", "2026-12-12T09:00:00Z", 1490, "Book RAMP"),
    ], 7, now);
    expect(stats.contacts).toBe(0);
    expect(stats.sales).toBe(2);
    expect(stats.buyers).toBe(1);
    expect(stats.revenue).toBe(3980);
    expect(stats.average).toBe(1990);
    expect(stats.products.find((p) => p.key === "pack")?.count).toBe(1);
  });
  it("uses Paris days and fills empty days", () => {
    const stats = adminDashboard([contact("new@example.com", "2026-12-11T23:00:00Z")], 7, now);
    expect(stats.daily).toHaveLength(7);
    expect(stats.daily.at(-1)).toMatchObject({ label: "12/12", total: 1, counts: { tir: 1 } });
    expect(stats.daily[0]?.total).toBe(0);
  });
  it("attributes acquisition to the earliest event, not a later purchase", () => {
    const rows = [contact("a@example.com", "2026-12-12T09:00:00Z", 1490, "Book Tir"), contact("a@example.com", "2026-12-11T10:00:00Z")];
    const stats = adminDashboard(rows, 7, now);
    expect(stats.contacts).toBe(1);
    expect(stats.daily.find((d) => d.label === "11/12")?.counts.tir).toBe(1);
    expect(stats.daily.find((d) => d.label === "12/12")?.counts.achat).toBe(0);
    expect(acquisitionOf(rows[0]!)).toBe("achat");
  });
  it("ignores zero amounts and future events", () => {
    const stats = adminDashboard([contact("zero@example.com", "2026-12-11T10:00:00Z", 0), contact("future@example.com", "2026-12-13T10:00:00Z", 1490)], null, now);
    expect(stats.sales).toBe(0);
    expect(stats.revenue).toBe(0);
    expect(stats.average).toBe(0);
    expect(stats.contacts).toBe(1);
  });
});


describe("contact filters", () => {
  it("shows only paid records for buyers", () => {
    const buyers = new Set(["buyer@example.com"]);
    expect(matchesContactFilter(contact("buyer@example.com", "2026-12-12", 1490), "acheteurs", buyers)).toBe(true);
    expect(matchesContactFilter(contact("buyer@example.com", "2026-12-12"), "acheteurs", buyers)).toBe(false);
  });
  it("excludes previous excerpts of a buyer from prospects", () => {
    const buyers = new Set(["buyer@example.com"]);
    expect(matchesContactFilter(contact(" Buyer@example.com ", "2026-12-12"), "extraits", buyers)).toBe(false);
    expect(matchesContactFilter(contact("prospect@example.com", "2026-12-12"), "extraits", buyers)).toBe(true);
  });
});
