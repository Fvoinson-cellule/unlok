import { beforeEach, describe, expect, it, vi } from "vitest";
import type { BfCustomer } from "./bf-follow-up";
import { runBfSegmentSend, type BfSendDeps } from "./bf-follow-up-send.server";
import { buildBfFollowUpEmail } from "./bf-follow-up-email";
import { parisHour, planAutoFollowUps } from "./auto-follow-up";
import { runAutoFollowUps } from "./auto-follow-up.server";
import { runNoelBatch, runNoelRequest, runNoelTest } from "./noel-send.server";
import { NOEL_PARAGRAPHS, NOEL_QUESTION, NOEL_SUBJECT, NOEL_WISHES, buildNoelEmail, getNoelRecipients, isNoelWindow } from "./noel-email";

const db = vi.hoisted(() => ({
  customers: [] as unknown[],
  paused: false,
  request: null as string | null,
  claims: new Set<string>(),
  noel: new Map<string, string>(),
  sent: [] as string[],
  marked: [] as string[],
}));

vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: { from: () => ({ select: () => ({ order: () => ({ limit: async () => ({ data: db.customers, error: null }) }) }) }) },
}));
vi.mock("./follow-up-log.server", () => ({
  readAutomation: async () => ({ paused: db.paused, noel_request: db.request }),
  clearNoelRequest: async (request: string) => { const mine = db.request === request; if (mine) db.request = null; return mine; },
  readSends: async () => db.noel,
  claimSend: async (campaign: string, email: string) => {
    const key = `${campaign}:${email}`;
    if (db.claims.has(key)) return false;
    db.claims.add(key);
    return true;
  },
  releaseSend: async (campaign: string, email: string) => { db.claims.delete(`${campaign}:${email}`); },
}));
vi.mock("./follow-up-mark.server", () => ({ markSegmentSent: async (_c: unknown, _s: number, emails: string[]) => { db.marked.push(...emails); } }));
vi.mock("./gmail.server", () => ({ getGmailSignature: async () => null, sendGmailMessage: async (raw: string) => { db.sent.push(raw); return { id: "x" }; } }));
vi.mock("./unsubscribe.server", () => ({ createUnsubscribeToken: async () => "jeton", isEmailUnsubscribed: async () => false, readUnsubscribedEmails: async () => new Set(["stop@example.com"]) }));

const CONSENT = "Book Tir · autre · Consentement emails Florian (Unlok) : oui · 2026-12-15T10:00:00Z";
const EIGHT = new Date("2026-12-22T08:05:00+01:00");
function lead(email: string, overrides: Partial<BfCustomer> = {}): BfCustomer {
  return { id: email, email, segment: "coach", detail: CONSENT, source_id: `video-tir:${email}`, amount_cents: null, followed_up_at: null, followed_up_bf_at: null, followed_up_step2_at: null, followed_up_review_at: null, created_at: "2026-12-15T10:00:00+01:00", ...overrides };
}

beforeEach(() => {
  Object.assign(db, { customers: [], paused: false, request: null, claims: new Set(), noel: new Map(), sent: [], marked: [] });
});

describe("Email de Noël", () => {
  it("ne vise que les contacts d'accord, sans achat, non désinscrits et pas encore servis", () => {
    const rows = [
      lead("ok@example.com"),
      lead("OK@example.com ", { id: "doublon" }),
      lead("sansaccord@example.com", { detail: "Extrait Tir" }),
      lead("client@example.com"),
      lead("client@example.com", { id: "achat", detail: "Book Tir", source_id: "stripe:1", amount_cents: 1490 }),
      lead("stop@example.com"),
      lead("deja@example.com"),
    ];
    expect(getNoelRecipients(rows, new Set(["stop@example.com"]), new Set(["deja@example.com"]))).toEqual(["ok@example.com"]);
  });

  it("contient le code, le lien et la désinscription, sans tiret ni fausse date de fin", () => {
    const email = buildNoelEmail(null, "https://unlokbasketball.com/desinscription?t=jeton");
    for (const part of [email.text, email.html]) {
      expect(part).toContain("NOEL26");
      expect(part).toContain("desinscription?t=jeton");
      expect(part).not.toMatch(/jusqu'au/);
    }
    expect([NOEL_SUBJECT, ...NOEL_PARAGRAPHS, NOEL_QUESTION, NOEL_WISHES].join(" ")).not.toMatch(/[-—–]/);
    expect(email.html).toContain('href="https://unlokbasketball.com/coach?book=tir&amp;src=autre#pack"');
  });

  it("envoie par lots de 15, sans doublon ni acheteur, et le test ne va qu'à Florian", async () => {
    const now = new Date("2026-12-21T19:00:00+01:00");
    db.customers = [
      ...Array.from({ length: 20 }, (_, i) => lead(`c${i}@example.com`)),
      lead("stop@example.com"),
      lead("client@example.com", { amount_cents: 1990 }),
    ];
    expect(await runNoelBatch(now)).toEqual({ sent: 15, remaining: 5, stopped: false });
    // Même liste relue : les 15 déjà réservés ne repartent pas.
    expect((await runNoelBatch(now)).sent).toBe(0);
    expect(db.sent).toHaveLength(15);
    expect(await runNoelBatch(new Date("2026-12-25T00:00:00+01:00"))).toEqual({ sent: 0, remaining: 0, stopped: true });
    db.sent.length = 0;
    await runNoelTest();
    expect(db.sent).toHaveLength(1);
    expect(Buffer.from(db.sent[0]!, "base64url").toString("utf8")).toContain("To: f.voinson@gmail.com");
  });

  it("n'envoie rien sans demande, et une demande de test ne sert qu'une fois", async () => {
    const now = new Date("2026-12-21T19:00:00+01:00");
    db.customers = [lead("ok@example.com")];
    expect(await runNoelRequest(now)).toEqual({ status: "idle", sent: 0 });
    db.request = "test";
    expect((await runNoelRequest(now)).status).toBe("test");
    expect((await runNoelRequest(now)).status).toBe("idle");
    expect(db.sent).toHaveLength(1);
    expect(db.claims.size).toBe(0);
    db.request = "envoi";
    expect(await runNoelRequest(now)).toEqual({ status: "envoi", sent: 1, remaining: 0, stopped: false });
    expect(db.request).toBeNull();
  });

  it("s'arrête le 25 décembre à minuit, heure de Paris", () => {
    expect(isNoelWindow(new Date("2026-12-24T23:59:59+01:00"))).toBe(true);
    expect(isNoelWindow(new Date("2026-12-25T00:00:00+01:00"))).toBe(false);
  });
});

describe("Relances automatiques", () => {
  it("lit l'heure de Paris en hiver comme en été", () => {
    expect(parisHour(new Date("2026-12-22T07:00:00Z"))).toBe(8);
    expect(parisHour(new Date("2027-07-01T06:00:00Z"))).toBe(8);
  });

  it("écarte les prospects sans accord et ceux qui viennent de recevoir l'email de Noël", () => {
    const rows = [lead("ok@example.com"), lead("sansaccord@example.com", { detail: "Extrait Tir" }), lead("noel@example.com")];
    const noel = new Map([["noel@example.com", "2026-12-21T18:00:00+01:00"]]);
    expect(planAutoFollowUps(rows, new Set(), noel, EIGHT).flatMap((b) => b.emails)).toEqual(["ok@example.com"]);
    expect(planAutoFollowUps(rows, new Set(), noel, new Date("2026-12-23T08:05:00+01:00")).flatMap((b) => b.emails)).toEqual(["noel@example.com", "ok@example.com"]);
  });

  it("respecte la limite par passage", () => {
    const rows = Array.from({ length: 50 }, (_, i) => lead(`c${i}@example.com`));
    expect(planAutoFollowUps(rows, new Set(), new Map(), EIGHT, 20).flatMap((b) => b.emails)).toHaveLength(20);
  });

  it("n'envoie rien en pause ou hors de 8h", async () => {
    db.customers = [lead("ok@example.com")];
    expect((await runAutoFollowUps(new Date("2026-12-22T09:00:00+01:00"))).status).toBe("outside");
    db.paused = true;
    expect((await runAutoFollowUps(EIGHT)).status).toBe("paused");
    expect(db.sent).toHaveLength(0);
  });

  it("envoie une seule fois par contact, même si le marquage a échoué, avec un résumé", async () => {
    db.customers = [lead("ok@example.com"), lead("stop@example.com")];
    expect(await runAutoFollowUps(EIGHT)).toEqual({ status: "done", sent: 1, failed: 0 });
    expect(db.sent).toHaveLength(2);
    expect(await runAutoFollowUps(EIGHT)).toEqual({ status: "done", sent: 0, failed: 0 });
    expect(db.sent).toHaveLength(2);
    expect(db.marked).toEqual(["ok@example.com", "ok@example.com"]);
  });

  it("libère la réservation seulement si Gmail a clairement refusé", async () => {
    const release = vi.fn(async () => {});
    const deps = (message: string): BfSendDeps => ({
      loadUnsubscribed: async () => new Set(), isUnsubscribed: async () => false, tokenFor: async () => "jeton", getSignature: async () => null,
      send: async () => { throw new Error(message); }, claim: async () => true, release,
    });
    const params = { segment: 1 as const, selectedIds: ["ok@example.com"], customers: [lead("ok@example.com")], now: EIGHT };
    await runBfSegmentSend(params, deps("fetch failed"));
    expect(release).not.toHaveBeenCalled();
    await runBfSegmentSend(params, deps("Échec Gmail [429]"));
    expect(release).toHaveBeenCalledTimes(1);
  });

  it("annonce le code NOEL26 pendant l'offre, sans l'image du pack à 24,90 €", () => {
    const email = buildBfFollowUpEmail(1, null, EIGHT);
    expect(email.text).toContain("Pack Tir + RAMP : 19,90 € avec le code NOEL26 au lieu de 24,90 €");
    expect(email.html).toContain("19,90 € avec le code NOEL26");
    expect(email.html).not.toContain("4-tarifs-prix-normal.png");
  });
});
