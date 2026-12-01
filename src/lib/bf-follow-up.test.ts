import { describe, expect, it } from "vitest";
import { BF_TEST_RECIPIENT, getBfFollowUpGroups, getBfMarkIds, getFollowUpColumn, type BfCustomer, type BfSegmentId } from "./bf-follow-up";

const NOW = new Date("2026-12-01T10:00:00+01:00");

function customer(id: string, email: string, overrides: Partial<BfCustomer> = {}): BfCustomer {
  return { id, email, segment: "coach", detail: "Extrait Tir", source_id: `video-tir:${email}`, amount_cents: null, followed_up_at: null, followed_up_bf_at: null, followed_up_step2_at: null, followed_up_review_at: null, created_at: "2026-11-29T21:00:00+01:00", ...overrides };
}
const purchase = (id: string, email: string, detail: string, amount = 1490, created_at = "2026-11-29T10:00:00+01:00") =>
  customer(id, email, { detail, source_id: `stripe:${id}`, amount_cents: amount, created_at });
function emails(rows: BfCustomer[], id: BfSegmentId, now = NOW) { return getBfFollowUpGroups(rows, now).find((g) => g.id === id)?.emails; }

describe("Post Black Friday exclusive segments", () => {
  it("puts Tir purchasers without RAMP access in segment 3, including a zero amount purchase", () => {
    expect(emails([purchase("1", "tir@example.com", "Book Tir"), purchase("2", "zero@example.com", "Pack Tir", 0)], 3)).toEqual(["tir@example.com", "zero@example.com"]);
  });
  it("puts RAMP purchasers without Tir access in segment 4", () => {
    expect(emails([purchase("1", "ramp@example.com", "Book RAMP")], 4)).toEqual(["ramp@example.com"]);
  });
  it("puts Tir excerpt leads without book purchases in segment 1 regardless of J+2 marking", () => {
    expect(emails([customer("1", "tir@example.com", { followed_up_at: "2026-11-29T10:00:00Z" })], 1)).toEqual(["tir@example.com"]);
  });
  it("puts RAMP excerpt leads without book purchases in segment 2", () => {
    expect(emails([customer("1", "ramp@example.com", { detail: "Extrait gratuit RAMP", source_id: "free-ramp:ramp@example.com" })], 2)).toEqual(["ramp@example.com"]);
  });
  it("enforces J+2 calendar date only for step 1 regardless of hour", () => {
    const nowEarly = new Date("2026-12-01T00:05:00+01:00");
    const nowLate = new Date("2026-12-01T23:55:00+01:00");
    const twoDaysLateNight = customer("1", "j2@example.com", { created_at: "2026-11-29T23:55:00+01:00" });
    const oneDayEarlyMorning = customer("2", "j1@example.com", { created_at: "2026-11-30T00:05:00+01:00" });
    expect(emails([twoDaysLateNight, oneDayEarlyMorning], 1, nowEarly)).toEqual(["j2@example.com"]);
    expect(emails([twoDaysLateNight, oneDayEarlyMorning], 1, nowLate)).toEqual(["j2@example.com"]);
  });
  it("enforces J+5 calendar date only for step 2 regardless of hour and waits at least one day after step 1", () => {
    const nowEarly = new Date("2026-12-01T00:05:00+01:00");
    const nowLate = new Date("2026-12-01T23:55:00+01:00");
    const fiveDaysLateNight = customer("1", "j5@example.com", { created_at: "2026-11-26T23:55:00+01:00", followed_up_bf_at: "2026-11-28T10:00:00+01:00" });
    const fourDaysEarlyMorning = customer("2", "j4@example.com", { created_at: "2026-11-27T00:05:00+01:00", followed_up_bf_at: "2026-11-29T10:00:00+01:00" });
    const step1SameDay = customer("3", "sameday@example.com", { created_at: "2026-11-25T10:00:00+01:00", followed_up_bf_at: "2026-12-01T00:01:00+01:00" });
    expect(emails([fiveDaysLateNight, fourDaysEarlyMorning, step1SameDay], 5, nowEarly)).toEqual(["j5@example.com"]);
    expect(emails([fiveDaysLateNight, fourDaysEarlyMorning, step1SameDay], 5, nowLate)).toEqual(["j5@example.com"]);
  });
  it("prioritizes 3, 4, 1, 2 and also includes eligible buyers in segment 7 review request", () => {
    const rows = [customer("1", " Coach@example.com "), customer("2", "coach@example.com", { detail: "Extrait RAMP", source_id: "video-ramp:coach@example.com" }), purchase("3", "buyer@example.com", "Book Tir", 1490, "2026-11-28T10:00:00+01:00"), customer("4", "buyer@example.com")];
    expect(getBfFollowUpGroups(rows, NOW).map(({ id, emails, ids }) => ({ id, emails, ids }))).toEqual([
      { id: 1, emails: ["coach@example.com"], ids: ["1", "2"] },
      { id: 2, emails: [], ids: [] },
      { id: 5, emails: [], ids: [] },
      { id: 6, emails: [], ids: [] },
      { id: 3, emails: ["buyer@example.com"], ids: ["3", "4"] },
      { id: 4, emails: [], ids: [] },
      { id: 7, emails: ["buyer@example.com"], ids: ["3", "4"] },
    ]);
  });
  it("excludes combined packs, owners of both books and opposite excerpt holders from cross selling", () => {
    const rows = [purchase("1", "pack@example.com", "Pack Book RAMP + Book Tir", 2490, "2026-11-27T10:00:00+01:00"), purchase("2", "both@example.com", "Book Tir", 1490, "2026-11-27T10:00:00+01:00"), purchase("3", "both@example.com", "Book RAMP", 1490, "2026-11-27T10:00:00+01:00"), purchase("4", "t@example.com", "Book Tir", 1490, "2026-11-27T10:00:00+01:00"), customer("5", "t@example.com", { detail: "Extrait RAMP", source_id: "video-ramp:t@example.com" }), purchase("6", "r@example.com", "Book RAMP", 1490, "2026-11-27T10:00:00+01:00"), customer("7", "r@example.com")];
    expect(getBfFollowUpGroups(rows, NOW).filter((g) => g.id !== 7).flatMap((g) => g.emails)).toEqual([]);
    expect(emails(rows, 7)).toEqual(["both@example.com", "pack@example.com", "r@example.com", "t@example.com"]);
  });
  it("includes buyers from J+3 in review request segment 7, keeps them while never asked, and drops them once followed_up_review_at is set", () => {
    const rows = [
      purchase("1", "ready@example.com", "Pack Book RAMP + Book Tir", 2490, "2026-11-28T23:50:00+01:00"),
      purchase("2", "too-soon@example.com", "Book Tir", 1490, "2026-11-29T08:00:00+01:00"),
      purchase("3", "long-ago@example.com", "Book RAMP", 1490, "2026-11-10T08:00:00+01:00"),
      { ...purchase("4", "already@example.com", "Book RAMP", 1490, "2026-11-25T10:00:00+01:00"), followed_up_review_at: "2026-11-28T10:00:00+01:00" },
    ];
    expect(emails(rows, 7)).toEqual(["long-ago@example.com", "ready@example.com"]);
  });
  it("moves excerpt leads to step 2 after step 1, then excludes them after step 2 or purchase", () => {
    const step1DoneTir = [customer("1", "done@example.com", { created_at: "2026-11-26T10:00:00+01:00" }), customer("2", "DONE@example.com", { created_at: "2026-11-26T10:00:00+01:00", followed_up_bf_at: "2026-11-28T10:00:00+01:00" })];
    expect(emails(step1DoneTir, 1)).toEqual([]);
    expect(emails(step1DoneTir, 5)).toEqual(["done@example.com"]);

    const step1DoneRamp = [customer("3", "ramp@example.com", { detail: "Extrait RAMP", source_id: "video-ramp:ramp@example.com", created_at: "2026-11-26T10:00:00+01:00", followed_up_bf_at: "2026-11-28T10:00:00+01:00" })];
    expect(emails(step1DoneRamp, 6)).toEqual(["ramp@example.com"]);

    const step2Done = [...step1DoneTir, customer("4", "done@example.com", { followed_up_step2_at: "2026-12-01T08:00:00+01:00" })];
    expect(getBfFollowUpGroups(step2Done, NOW).flatMap((g) => g.emails)).toEqual([]);

    const boughtAfterStep1 = [...step1DoneTir, purchase("5", "done@example.com", "Book Tir", 1490, "2026-12-01T08:00:00+01:00")];
    expect(getBfFollowUpGroups(boughtAfterStep1, NOW).flatMap((g) => g.emails)).toEqual([]);
  });
  it("routes test emails to f.voinson@gmail.com and maps step 2 segments to followed_up_step2_at", () => {
    expect(BF_TEST_RECIPIENT).toBe("f.voinson@gmail.com");
    expect(getFollowUpColumn(1)).toBe("followed_up_bf_at");
    expect(getFollowUpColumn(5)).toBe("followed_up_step2_at");
    expect(getFollowUpColumn(6)).toBe("followed_up_step2_at");
    expect(getFollowUpColumn(7)).toBe("followed_up_review_at");
  });
  it("excludes non book contacts and blank addresses", () => {
    expect(getBfFollowUpGroups([customer("1", "club@example.com", { segment: "club" }), customer("2", "player@example.com", { segment: "joueur" }), customer("3", " "), customer("4", "unknown@example.com", { detail: "Contact", source_id: null })], NOW).flatMap((g) => g.emails)).toEqual([]);
  });
  it("uses deduplicated Bcc with the requested Gmail account and no To or Cc", () => {
    const group = getBfFollowUpGroups([customer("1", " A@example.com "), customer("2", "a@example.com")], NOW).find((g) => g.id === 1);
    if (!group?.gmailUrl) throw new Error("Missing Gmail link");
    const params = new URL(group.gmailUrl).searchParams;
    expect(params.get("bcc")).toBe("a@example.com");
    expect(params.get("authuser")).toBe("unlok.basketball@gmail.com");
    expect(params.has("to")).toBe(false);
    expect(params.has("cc")).toBe(false);
    expect(getBfFollowUpGroups([], NOW).every((g) => g.gmailUrl === null)).toBe(true);
  });
  it("marks all records for selected emails, excludes unselected emails and rechecks purchases", () => {
    const rows = [customer("1", "a@example.com"), customer("2", "A@example.com"), customer("3", "b@example.com")];
    expect(getBfMarkIds(rows, 1, ["1"], NOW)).toEqual(["1", "2"]);
    expect(getBfMarkIds([...rows, purchase("4", "a@example.com", "Book Tir")], 1, ["1"], NOW)).toEqual([]);
    expect(getBfMarkIds(rows, 4, ["1", "3"], NOW)).toEqual([]);
  });
});