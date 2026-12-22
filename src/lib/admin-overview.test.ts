import { describe, expect, it } from "vitest";
import { alerts, contactSources, dailyPoints, emailResults, excerptConversion, lastSales, monthSales, weekComparison, weekSentence } from "./admin-overview";
import type { BfCustomer } from "./bf-follow-up";
import { videoLeadSchema, videoSource } from "./extrait-video.schema";

const NOW = new Date("2026-12-28T10:00:00+01:00");
let n = 0;
function row(email: string, day: string, overrides: Partial<BfCustomer> = {}): BfCustomer {
  n += 1;
  return { id: `r${n}`, email, segment: "coach", detail: "Extrait vidéo Book Tir · autre · Consentement emails Florian (Unlok) : oui · x", source_id: `video-tir:${email}`, amount_cents: null, followed_up_at: null, followed_up_bf_at: null, followed_up_step2_at: null, followed_up_review_at: null, created_at: `${day}T12:00:00+01:00`, ...overrides };
}
const sale = (email: string, day: string, cents = 1990, detail = "Pack Book RAMP + Book Tir") => row(email, day, { amount_cents: cents, detail, source_id: `stripe:${email}${day}` });
const none = { unsubscribed: new Set<string>(), noelSends: new Map<string, string>(), paused: false };

describe("Vue d'ensemble de l'admin", () => {
  it("compare 7 jours aux 7 jours d'avant, un email compté une fois", () => {
    const week = weekComparison([row("a@x.fr", "2026-12-28"), row("A@x.fr ", "2026-12-27"), row("b@x.fr", "2026-12-22"), row("c@x.fr", "2026-12-21"), sale("d@x.fr", "2026-12-15", 2490), sale("e@x.fr", "2026-12-14")], NOW);
    expect(week.contacts).toEqual({ now: 2, before: 2 });
    expect(week.sales).toEqual({ now: 0, before: 1 });
    expect(week.revenue).toEqual({ now: 0, before: 2490 });
  });

  it("résume la semaine en une phrase", () => {
    expect(weekSentence({ sales: { now: 1, before: 6 }, contacts: { now: 61, before: 72 } })).toBe("Les ventes baissent, 1 contre 6 la semaine d'avant. Les inscriptions baissent.");
    expect(weekSentence({ sales: { now: 0, before: 0 }, contacts: { now: 0, before: 0 } })).toBe("Pas de vente sur ces deux semaines. Les inscriptions sont stables.");
    expect(weekSentence({ sales: { now: 3, before: 3 }, contacts: { now: 20, before: 0 } })).toContain("Les inscriptions montent");
  });

  it("compte les ventes du mois à l'heure de Paris", () => {
    const edge = row("a@x.fr", "2026-12-01", { amount_cents: 1490, created_at: "2026-11-30T23:30:00Z" });
    expect(monthSales([edge, sale("b@x.fr", "2026-11-30"), sale("c@x.fr", "2026-12-20")], NOW)).toBe(2);
  });

  it("place inscrits et ventes au bon jour", () => {
    const points = dailyPoints([row("a@x.fr", "2026-12-28"), sale("a@x.fr", "2026-12-27"), row("z@x.fr", "2026-12-01")], NOW);
    expect(points).toHaveLength(14);
    expect(points[13]).toMatchObject({ day: "28", contacts: 0, sales: 0 });
    expect(points[12]).toMatchObject({ day: "27", contacts: 1, sales: 1 });
    expect(points[0]!.day).toBe("15");
  });

  it("montre produit et code, jamais le détail personnel d'une séance", () => {
    const sales = lastSales([sale("a@x.fr", "2026-12-21", 1990, "Pack Book RAMP + Book Tir · code NOEL26"), row("p@x.fr", "2026-12-22", { segment: "joueur", amount_cents: 2500, detail: "essai · Prénom Nom · 12 ans · 0600000000" }), sale("b@x.fr", "2026-12-20", 1490, "Book RAMP")]);
    expect(sales.map((s) => [s.product, s.code])).toEqual([["Séance", null], ["Pack complet", "NOEL26"], ["Book RAMP", null]]);
    expect(JSON.stringify(sales)).not.toMatch(/Nom|0600000000|@/);
  });

  it("n'attribue à un email que les achats faits après, dans les 7 jours", () => {
    const sent = "2026-12-20T08:00:00+01:00";
    const rows = [row("a@x.fr", "2026-12-15", { followed_up_bf_at: sent }), sale("a@x.fr", "2026-12-22"), row("b@x.fr", "2026-12-15", { followed_up_bf_at: sent }), sale("b@x.fr", "2026-12-18"), row("c@x.fr", "2026-12-10", { followed_up_bf_at: "2026-12-12T08:00:00+01:00" }), sale("c@x.fr", "2026-12-24")];
    expect(emailResults(rows, new Map([["a@x.fr", "2026-12-21T18:00:00+01:00"]]))).toEqual([
      { key: "noel", label: "Email de Noël", sent: 1, buyers: 1 },
      { key: "etape1", label: "Première relance", sent: 3, buyers: 1 },
    ]);
  });

  it("compte les acheteurs après extrait, pas avant", () => {
    expect(excerptConversion([row("a@x.fr", "2026-12-10"), sale("a@x.fr", "2026-12-12"), sale("b@x.fr", "2026-12-10"), row("b@x.fr", "2026-12-12"), row("c@x.fr", "2026-12-12")])).toEqual({ excerpts: 3, buyers: 1 });
  });

  it("range les provenances, l'inconnue à la fin", () => {
    const from = (email: string, src: string) => row(email, "2026-12-27", { detail: `Extrait vidéo Book Tir · ${src} · Consentement emails : oui` });
    expect(contactSources([from("a@x.fr", "autre"), from("b@x.fr", "autre"), from("c@x.fr", "tiktok"), from("d@x.fr", "instagram"), from("e@x.fr", "instagram")], NOW).map((s) => [s.key, s.count])).toEqual([["instagram", 2], ["tiktok", 1], ["autre", 2]]);
  });

  it("accepte les nouveaux liens et refuse le reste", () => {
    for (const src of ["instagram", "tiktok", "story", "email", "facebook", "linkedin"]) {
      expect(videoSource(src)).toBe(src);
      expect(videoLeadSchema.safeParse({ book: "tir", email: "a@x.fr", consent: true, src }).success).toBe(true);
    }
    expect(videoSource("<script>")).toBe("autre");
  });

  it("n'alerte que s'il y a un problème", () => {
    const healthy = [row("a@x.fr", "2026-12-28"), sale("b@x.fr", "2026-12-26")];
    expect(alerts(healthy, none, NOW)).toEqual([]);
    expect(alerts(healthy, { ...none, paused: true }, NOW)).toEqual(["Les relances automatiques sont en pause."]);
    expect(alerts([row("a@x.fr", "2026-12-26", { followed_up_bf_at: "2026-12-28T08:00:00+01:00" }), { ...sale("b@x.fr", "2026-12-20"), followed_up_review_at: "2026-12-23T08:00:00+01:00" }], none, NOW)).toEqual(["Aucune vente depuis 8 jours.", "Aucune inscription depuis 2 jours. Vérifie que la page des extraits fonctionne."]);
    const late = [...healthy, row("c@x.fr", "2026-12-25")];
    expect(alerts(late, none, NOW)).toEqual(["1 relance n'est pas partie ce matin. Regarde l'onglet Relances."]);
    expect(alerts(late, none, new Date("2026-12-28T08:20:00+01:00"))).toEqual([]);
  });
});
