import { describe, expect, it } from "vitest";
import {
  FOLLOW_UP_TEMPLATES,
  buildFollowUpGmailUrl,
  calendarDaysSince,
  getDueFollowUps,
  type FollowUpCustomer,
} from "./follow-up";

function makeCustomer(overrides: Partial<FollowUpCustomer> = {}): FollowUpCustomer {
  return {
    id: "00000000-0000-0000-0000-000000000001",
    segment: "coach",
    email: "coach@example.com",
    detail: "Extrait vidéo Tir",
    amount_cents: null,
    source_id: "video-tir:coach@example.com",
    created_at: "2026-11-24T22:50:00+01:00",
    followed_up_at: null,
    ...overrides,
  };
}

describe("follow-up calendar day rule (J+2)", () => {
  it("becomes eligible on calendar day +2 in Europe/Paris regardless of hour", () => {
    const signup = "2026-11-24T23:50:00+01:00";
    expect(calendarDaysSince(signup, new Date("2026-11-25T23:59:00+01:00"))).toBe(1);
    expect(calendarDaysSince(signup, new Date("2026-11-26T00:05:00+01:00"))).toBe(2);
    expect(calendarDaysSince(signup, new Date("2026-11-27T09:00:00+01:00"))).toBe(3);
  });

  it("filters only free unfollowed Tir, RAMP and Club leads at J+2 or more", () => {
    const now = new Date("2026-11-26T08:00:00+01:00");
    const list: FollowUpCustomer[] = [
      makeCustomer({ id: "1", source_id: "video-tir:a@ex.com", email: "a@ex.com", created_at: "2026-11-24T23:30:00+01:00" }),
      makeCustomer({ id: "2", source_id: "video-ramp:b@ex.com", detail: "Extrait vidéo RAMP", email: "b@ex.com", created_at: "2026-11-23T10:00:00+01:00" }),
      makeCustomer({ id: "3", segment: "club", source_id: "club:123", detail: "Guide clubs", email: "c@ex.com", created_at: "2026-11-24T08:00:00+01:00" }),
      makeCustomer({ id: "4", email: "too-soon@ex.com", created_at: "2026-11-25T08:00:00+01:00" }),
      makeCustomer({ id: "5", email: "done@ex.com", followed_up_at: "2026-11-26T07:00:00+01:00" }),
      makeCustomer({ id: "6", email: "buyer@ex.com", amount_cents: 1490 }),
      makeCustomer({ id: "7", segment: "joueur", source_id: null, detail: "Séance", email: "player@ex.com" }),
    ];

    const due = getDueFollowUps(list, now);
    expect(due.map((d) => [d.customer.id, d.kind, d.daysSince])).toEqual([
      ["1", "tir", 2],
      ["2", "ramp", 3],
      ["3", "club", 2],
    ]);
  });

  it("builds Gmail URLs with short templates containing no hyphens", () => {
    for (const kind of ["tir", "ramp", "club"] as const) {
      const tpl = FOLLOW_UP_TEMPLATES[kind];
      expect(tpl.subject).not.toContain("-");
      expect(tpl.body).not.toContain("-");
      const url = new URL(buildFollowUpGmailUrl("test@example.com", kind));
      expect(url.searchParams.get("to")).toBe("test@example.com");
      expect(url.searchParams.get("su")).toBe(tpl.subject);
      expect(url.searchParams.get("body")).toBe(tpl.body);
    }
  });
});