import { describe, expect, it } from "vitest";
import { bookCheckoutParams } from "./book-checkout.server";

const base = { email: "coach@example.com", returnUrl: "https://unlokbasketball.com/coach" };
const during = new Date("2026-12-14T18:00:00+01:00");
function amount(product: "ramp" | "tir" | "pack", promoCode: string | undefined, now: Date) {
  const result = bookCheckoutParams({ ...base, product, promoCode }, now);
  if ("error" in result) throw new Error(result.error);
  return { cents: result.params.line_items[0].price_data.unit_amount, metadata: result.params.metadata };
}

describe("session Stripe des books", () => {
  it("Book RAMP avec AVENT26 dans la fenêtre : 990 centimes envoyés à Stripe, code enregistré", () => {
    expect(amount("ramp", "AVENT26", during)).toEqual({ cents: 990, metadata: { product: "ramp", promo_code: "AVENT26" } });
    expect(amount("ramp", "  avent26 ", during).cents).toBe(990);
  });
  it("sans code, le Book RAMP reste à 1490 centimes même pendant la fenêtre", () => {
    expect(amount("ramp", undefined, during)).toEqual({ cents: 1490, metadata: { product: "ramp" } });
    expect(amount("ramp", "", during).cents).toBe(1490);
  });
  it("Pack avec AVENT26 : 1990 centimes envoyés à Stripe et code enregistré", () => {
    expect(amount("pack", "AVENT26", during)).toEqual({ cents: 1990, metadata: { product: "pack", promo_code: "AVENT26" } });
    expect(amount("pack", "  avent26 ", during).cents).toBe(1990);
  });
  it("Pack hors fenêtre : commande refusée sans session de paiement", () => {
    expect(bookCheckoutParams({ ...base, product: "pack", promoCode: "AVENT26" }, new Date("2026-12-14T11:59:59+01:00")))
      .toEqual({ error: "Ce code est valable à partir du lundi 14 décembre à 12h." });
    expect(bookCheckoutParams({ ...base, product: "pack", promoCode: "AVENT26" }, new Date("2026-12-15T12:00:00+01:00")))
      .toEqual({ error: "Ce code n'est plus valable." });
  });
  it("Book Tir et pack ne bougent pas pendant la fenêtre", () => {
    expect(amount("tir", undefined, during).cents).toBe(1490);
    expect(amount("pack", undefined, during).cents).toBe(2490);
  });
  it("un code refusé arrête la commande avec le message, sans paiement au tarif habituel", () => {
    expect(bookCheckoutParams({ ...base, product: "ramp", promoCode: "AVENT26" }, new Date("2026-12-14T11:59:59+01:00")))
      .toEqual({ error: "Ce code est valable à partir du lundi 14 décembre à 12h." });
    expect(bookCheckoutParams({ ...base, product: "ramp", promoCode: "AVENT26" }, new Date("2026-12-15T12:00:00+01:00")))
      .toEqual({ error: "Ce code n'est plus valable." });
    expect("error" in bookCheckoutParams({ ...base, product: "tir", promoCode: "AVENT26" }, during)).toBe(true);
  });
  it("Pack avec NOEL26 du 21/12 au 24/12 à 23h59 : 1990 centimes envoyés à Stripe et code enregistré", () => {
    expect(amount("pack", "NOEL26", new Date("2026-12-21T00:00:00+01:00"))).toEqual({ cents: 1990, metadata: { product: "pack", promo_code: "NOEL26" } });
    expect(amount("pack", " noel26 ", new Date("2026-12-24T23:59:00+01:00")).cents).toBe(1990);
  });
  it("Pack sans code : 2490 centimes le 20/12 et le 21/12, 1990 centimes dès le 25/12 à 00h00", () => {
    expect(amount("pack", undefined, new Date("2026-12-20T12:00:00+01:00"))).toEqual({ cents: 2490, metadata: { product: "pack" } });
    expect(amount("pack", undefined, new Date("2026-12-21T12:00:00+01:00")).cents).toBe(2490);
    expect(amount("pack", undefined, new Date("2026-12-25T00:00:00+01:00"))).toEqual({ cents: 1990, metadata: { product: "pack" } });
  });
  it("NOEL26 refusé arrête la commande : books seuls, avant le 21/12 et dès le 25/12", () => {
    const start = new Date("2026-12-21T00:00:00+01:00");
    expect(bookCheckoutParams({ ...base, product: "ramp", promoCode: "NOEL26" }, start)).toEqual({ error: "Ce code est valable uniquement pour le Pack Book RAMP + Book Tir." });
    expect(bookCheckoutParams({ ...base, product: "tir", promoCode: "NOEL26" }, start)).toEqual({ error: "Ce code est valable uniquement pour le Pack Book RAMP + Book Tir." });
    expect(bookCheckoutParams({ ...base, product: "pack", promoCode: "NOEL26" }, new Date("2026-12-20T23:59:59+01:00"))).toEqual({ error: "Ce code est valable à partir du lundi 21 décembre." });
    expect(bookCheckoutParams({ ...base, product: "pack", promoCode: "NOEL26" }, new Date("2026-12-25T00:00:00+01:00"))).toEqual({ error: "Ce code n'est plus valable." });
  });
  it("books seuls sans code : 1490 centimes avant et après le 25/12", () => {
    expect(amount("ramp", undefined, new Date("2026-12-25T00:00:00+01:00")).cents).toBe(1490);
    expect(amount("tir", undefined, new Date("2026-12-25T00:00:00+01:00")).cents).toBe(1490);
  });
});
