import { describe, expect, it } from "vitest";
import { bookPriceCents, checkBookPromo, isBlackFriday, isTirPromo, orderTotal, pricePerPerson } from "./pricing";

describe("grille tarifaire", () => {
  it("individuel : 50 / 240 / 450", () => {
    expect(pricePerPerson("seance", 1)).toBe(50);
    expect(pricePerPerson("carte5", 1)).toBe(240);
    expect(pricePerPerson("carte10", 1)).toBe(450);
  });
  it("duo : 40 / 190 / 350 par personne", () => {
    expect(pricePerPerson("seance", 2)).toBe(40);
    expect(pricePerPerson("carte5", 2)).toBe(190);
    expect(pricePerPerson("carte10", 2)).toBe(350);
  });
  it("petit groupe : 35 / 165 / 300 par personne", () => {
    expect(pricePerPerson("seance", 3)).toBe(35);
    expect(pricePerPerson("carte5", 4)).toBe(165);
    expect(pricePerPerson("carte10", 4)).toBe(300);
  });
  it("séance d'essai à 25 € par personne", () => {
    expect(pricePerPerson("essai", 1)).toBe(25);
    expect(orderTotal("essai", 3)).toBe(75);
  });
  it("book RAMP : tarif normal permanent à 14,90 € après Black Friday", () => {
    expect(bookPriceCents("ramp", new Date("2026-12-01T00:00:00+01:00"))).toBe(1490);
    expect(bookPriceCents("ramp", new Date("2027-01-01T00:30:00+01:00"))).toBe(1490);
    expect(bookPriceCents("ramp", new Date("2028-06-01T12:00:00+02:00"))).toBe(1490);
  });
  it("book Tir : tarif normal permanent à 14,90 € après Black Friday", () => {
    expect(bookPriceCents("tir", new Date("2026-12-01T00:00:00+01:00"))).toBe(1490);
    expect(bookPriceCents("tir", new Date("2027-01-01T00:30:00+01:00"))).toBe(1490);
    expect(bookPriceCents("tir", new Date("2028-06-01T12:00:00+02:00"))).toBe(1490);
  });
  it("offre limitée Book Tir : 9,90 € pendant la fenêtre puis 14,90 € à 17h00 pile", () => {
    const before = new Date("2026-12-07T15:59:59+01:00");
    const start = new Date("2026-12-07T16:00:00+01:00");
    const during = new Date("2026-12-07T17:00:00+01:00");
    const lastMinute = new Date("2026-12-08T16:59:00+01:00");
    const end = new Date("2026-12-08T17:00:00+01:00");
    expect(isTirPromo(before)).toBe(false);
    expect(isTirPromo(start)).toBe(true);
    expect(isTirPromo(end)).toBe(false);
    expect(bookPriceCents("tir", during)).toBe(990);
    expect(bookPriceCents("tir", lastMinute)).toBe(990);
    expect(bookPriceCents("tir", end)).toBe(1490);
  });
  it("RAMP conserve son tarif normal pendant l'offre", () => {
    const during = new Date("2026-12-08T16:59:00+01:00");
    expect(bookPriceCents("ramp", during)).toBe(1490);
  });
  it("Pack à 19,90 € pendant la même fenêtre puis 24,90 € à 17h00 pile", () => {
    expect(bookPriceCents("pack", new Date("2026-12-07T15:59:59+01:00"))).toBe(2490);
    expect(bookPriceCents("pack", new Date("2026-12-07T16:00:00+01:00"))).toBe(1990);
    expect(bookPriceCents("pack", new Date("2026-12-07T17:00:00+01:00"))).toBe(1990);
    expect(bookPriceCents("pack", new Date("2026-12-08T16:59:00+01:00"))).toBe(1990);
    expect(bookPriceCents("pack", new Date("2026-12-08T17:00:00+01:00"))).toBe(2490);
  });
  it("pack : tarif normal permanent à 24,90 € après Black Friday", () => {
    expect(bookPriceCents("pack", new Date("2026-12-01T00:00:00+01:00"))).toBe(2490);
    expect(bookPriceCents("pack", new Date("2027-01-01T00:30:00+01:00"))).toBe(2490);
    expect(bookPriceCents("pack", new Date("2028-06-01T12:00:00+02:00"))).toBe(2490);
  });
  it("offre Black Friday du 27 au 30 novembre inclus : books à 9,90 € et pack à 17,90 €", () => {
    const before = new Date("2026-11-26T23:59:59+01:00");
    const start = new Date("2026-11-27T00:00:00+01:00");
    const end = new Date("2026-11-30T23:59:59+01:00");
    const after = new Date("2026-12-01T00:00:00+01:00");
    expect(isBlackFriday(before)).toBe(false);
    expect(isBlackFriday(start)).toBe(true);
    expect(isBlackFriday(end)).toBe(true);
    expect(isBlackFriday(after)).toBe(false);
    expect(bookPriceCents("ramp", start)).toBe(990);
    expect(bookPriceCents("tir", end)).toBe(990);
    expect(bookPriceCents("pack", start)).toBe(1790);
    expect(bookPriceCents("pack", end)).toBe(1790);
    expect(bookPriceCents("tir", after)).toBe(1490);
    expect(bookPriceCents("pack", after)).toBe(2490);
  });
});

describe("code promo AVENT26 sur le Book RAMP et le Pack", () => {
  const before = new Date("2026-12-14T11:59:00+01:00");
  const start = new Date("2026-12-14T12:00:00+01:00");
  const lastMinute = new Date("2026-12-15T11:59:00+01:00");
  const end = new Date("2026-12-15T12:00:00+01:00");
  it("lundi 14 : refusé à 11h59, accepté à 12h00", () => {
    expect(checkBookPromo("ramp", "AVENT26", before)).toEqual({ status: "refused", message: "Ce code est valable à partir du lundi 14 décembre à 12h." });
    expect(checkBookPromo("ramp", "AVENT26", start)).toEqual({ status: "valid", code: "AVENT26", priceCents: 990, regularPriceCents: 1490 });
    expect(bookPriceCents("ramp", before, "AVENT26")).toBe(1490);
    expect(bookPriceCents("ramp", start, "AVENT26")).toBe(990);
  });
  it("mardi 15 : accepté à 11h59, refusé à 12h00", () => {
    expect(bookPriceCents("ramp", lastMinute, "AVENT26")).toBe(990);
    expect(checkBookPromo("ramp", "AVENT26", end)).toEqual({ status: "refused", message: "Ce code n'est plus valable." });
    expect(bookPriceCents("ramp", end, "AVENT26")).toBe(1490);
  });
  it("les bornes suivent l'heure de Paris, quel que soit le fuseau de la machine", () => {
    expect(checkBookPromo("ramp", "AVENT26", new Date("2026-12-14T10:59:59Z")).status).toBe("refused");
    expect(checkBookPromo("ramp", "AVENT26", new Date("2026-12-14T11:00:00Z")).status).toBe("valid");
    expect(checkBookPromo("ramp", "AVENT26", new Date("2026-12-15T10:59:59Z")).status).toBe("valid");
    expect(checkBookPromo("ramp", "AVENT26", new Date("2026-12-15T11:00:00Z")).status).toBe("refused");
  });
  it("accepte le code sans tenir compte des majuscules, minuscules et espaces autour", () => {
    expect(bookPriceCents("ramp", start, "  avent26 ")).toBe(990);
    expect(bookPriceCents("ramp", start, "Avent26")).toBe(990);
  });
  it("sans code ou avec un autre code, rien ne passe à 9,90 €", () => {
    expect(bookPriceCents("ramp", start)).toBe(1490);
    expect(bookPriceCents("ramp", start, "")).toBe(1490);
    expect(bookPriceCents("ramp", start, "AVENT25")).toBe(1490);
    expect(checkBookPromo("ramp", "AVENT25", start).status).toBe("refused");
  });
  it("Pack avec AVENT26 dans la fenêtre : 1990 centimes au lieu de 2490", () => {
    expect(checkBookPromo("pack", "AVENT26", start)).toEqual({ status: "valid", code: "AVENT26", priceCents: 1990, regularPriceCents: 2490 });
    expect(bookPriceCents("pack", start, "  avent26 ")).toBe(1990);
    expect(bookPriceCents("pack", lastMinute, "AVENT26")).toBe(1990);
    expect(bookPriceCents("pack", start)).toBe(2490);
    expect(bookPriceCents("pack", start, "AVENT25")).toBe(2490);
  });
  it("Pack avec AVENT26 hors fenêtre : refusé avant le début et dès la fin", () => {
    expect(checkBookPromo("pack", "AVENT26", before)).toEqual({ status: "refused", message: "Ce code est valable à partir du lundi 14 décembre à 12h." });
    expect(checkBookPromo("pack", "AVENT26", end)).toEqual({ status: "refused", message: "Ce code n'est plus valable." });
    expect(bookPriceCents("pack", before, "AVENT26")).toBe(2490);
    expect(bookPriceCents("pack", end, "AVENT26")).toBe(2490);
  });
  it("ne s'applique pas au Book Tir seul", () => {
    expect(bookPriceCents("tir", start, "AVENT26")).toBe(1490);
    expect(checkBookPromo("tir", "AVENT26", start)).toEqual({ status: "refused", message: "Ce code est valable uniquement pour le Book RAMP ou le Pack Book RAMP + Book Tir, pas pour le Book Tir seul." });
    expect(bookPriceCents("tir", start)).toBe(1490);
    expect(bookPriceCents("pack", start)).toBe(2490);
  });
});
