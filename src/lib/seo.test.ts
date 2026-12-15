import { describe, expect, it } from "vitest";
import { bookCatalogStructuredData, canonicalHead } from "./seo";

describe("SEO des books", () => {
  it("reflète les prix Black Friday facturés : 9,90 / 9,90 / 17,90", () => {
    const data = bookCatalogStructuredData(new Date("2026-11-29T18:00:00+01:00"));
    expect(data.itemListElement.map((entry) => entry.item.offers.price)).toEqual(["9.90", "9.90", "17.90"]);
    expect(data.itemListElement.every((entry) => entry.item.offers.priceValidUntil === "2026-11-30")).toBe(true);
  });
  it("reflète l’offre limitée Tir et Pack sans modifier RAMP", () => {
    const during = bookCatalogStructuredData(new Date("2026-12-08T16:59:00+01:00"));
    expect(during.itemListElement.map((entry) => entry.item.offers.price)).toEqual(["14.90", "9.90", "19.90"]);
    const after = bookCatalogStructuredData(new Date("2026-12-08T17:00:00+01:00"));
    expect(after.itemListElement.map((entry) => entry.item.offers.price)).toEqual(["14.90", "14.90", "24.90"]);
  });
  it("garde le pack à 24,90 jusqu'au 24/12 inclus, sans tenir compte du code NOEL26", () => {
    const data = bookCatalogStructuredData(new Date("2026-12-24T23:59:59+01:00"));
    expect(data.itemListElement.map((entry) => entry.item.offers.price)).toEqual(["14.90", "14.90", "24.90"]);
  });
  it("reflète les prix permanents dès le 25/12 : 14,90 / 14,90 / 19,90 sans expiration", () => {
    const first = bookCatalogStructuredData(new Date("2026-12-25T00:00:00+01:00"));
    expect(first.itemListElement.map((entry) => entry.item.offers.price)).toEqual(["14.90", "14.90", "19.90"]);
    const data = bookCatalogStructuredData(new Date("2027-06-01T18:00:00+02:00"));
    expect(data.itemListElement.map((entry) => entry.item.offers.price)).toEqual(["14.90", "14.90", "19.90"]);
    expect(data.itemListElement.every((entry) => !("priceValidUntil" in entry.item.offers))).toBe(true);
  });
  it("pointe la canonique sur la page elle-même et le domaine principal", () => {
    expect(canonicalHead("/coach").links).toEqual([{ rel: "canonical", href: "https://unlokbasketball.com/coach" }]);
  });
});