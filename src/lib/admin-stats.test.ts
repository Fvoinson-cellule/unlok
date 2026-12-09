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