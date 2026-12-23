import { beforeEach, describe, expect, it, vi } from "vitest";
import { leadSource, saleDetail, saleSource } from "./sale-source";
import { bookCheckoutParams } from "./book-checkout.server";
import { lastSales, saleSources } from "./admin-overview";
import { detectFollowUpKind } from "./follow-up";

const now = new Date("2027-01-05T12:00:00+01:00");
const sale = (id: string, detail: string, cents = 1990) => ({ id, email: `${id}@x.fr`, segment: "coach", detail, amount_cents: cents, created_at: "2027-01-04T10:00:00Z", source_id: `stripe:${id}` }) as never;

describe("source d'une vente", () => {
  it("écrite avant le code, relue à l'identique", () => {
    expect(saleDetail("Book Tir", "tiktok", "NOEL26")).toBe("Book Tir · source tiktok · code NOEL26");
    expect(saleDetail("Book Tir", "n'importe quoi", undefined)).toBe("Book Tir");
    expect(saleSource("Book Tir · source tiktok · code NOEL26")).toBe("tiktok");
    expect(saleSource("Book Tir · source instagram")).toBe("instagram");
    expect(saleSource("Pack Book RAMP + Book Tir · code NOEL26")).toBeNull();
  });
  it("aucune source ne fait passer un book pour un autre dans les relances", () => {
    for (const source of ["instagram", "tiktok", "story", "facebook", "email", "linkedin"]) {
      expect(detectFollowUpKind({ segment: "coach", source_id: "stripe:x", detail: saleDetail("Book RAMP", source, "") })).toBe("ramp");
      expect(saleDetail("Book Tir", source, "").toLowerCase()).not.toContain("ramp");
    }
  });
  it("à défaut, celle de la demande d'extrait la plus récente", () => {
    expect(leadSource(["Extrait vidéo Book Tir · autre · x", "Extrait vidéo Book RAMP · story · x", null])).toBe("story");
    expect(leadSource(["Extrait gratuit Book Tir"])).toBe("autre");
  });
  it("transmise à Stripe seulement si elle est connue", () => {
    const base = { product: "pack" as const, email: "a@x.fr", returnUrl: "https://unlokbasketball.com/x", promoCode: undefined };
    expect(bookCheckoutParams({ ...base, source: "email" }, now)).toMatchObject({ params: { metadata: { product: "pack", source: "email" } } });
    const unknown = bookCheckoutParams({ ...base, source: "autre" }, now);
    expect("params" in unknown && unknown.params.metadata).toEqual({ product: "pack" });
  });
  it("visible dans l'admin : dernières ventes et total par source", () => {
    const rows = [sale("a", "Book Tir · source tiktok", 1490), sale("b", "Pack Book RAMP + Book Tir · source tiktok · code NOEL26"), sale("c", "Book RAMP", 1490)];
    expect(lastSales(rows).find((s) => s.id === "b")).toMatchObject({ product: "Pack complet", code: "NOEL26", source: "TikTok" });
    expect(saleSources(rows, now)).toEqual([{ key: "tiktok", label: "TikTok", count: 2, cents: 3480 }, { key: "autre", label: "Origine inconnue", count: 1, cents: 1490 }]);
  });
});

describe("source de la visite", () => {
  beforeEach(() => vi.resetModules());
  it("gardée quand le coach change de page, remplacée par un lien plus récent", async () => {
    const { rememberVisitSource, visitSource } = await import("./visit-source");
    expect(visitSource()).toBe("autre");
    rememberVisitSource("?src=tiktok"); rememberVisitSource("?src=autre"); rememberVisitSource("");
    expect(visitSource("autre")).toBe("tiktok");
    expect(visitSource("email")).toBe("email");
  });
});
