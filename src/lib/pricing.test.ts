import { describe, expect, it } from "vitest";
import { bookPriceCents, isBlackFriday, isRampLaunch, orderTotal, pricePerPerson } from "./pricing";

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
  it("book RAMP : lancement jusqu'au 31 décembre", () => {
    expect(isRampLaunch(new Date("2026-12-31T22:00:00+01:00"))).toBe(true);
    expect(isRampLaunch(new Date("2027-01-01T00:30:00+01:00"))).toBe(false);
  });
  it("book Tir : 14,90 € pendant le lancement puis 24,90 €", () => {
    expect(bookPriceCents("tir", new Date("2026-12-31T22:00:00+01:00"))).toBe(1490);
    expect(bookPriceCents("tir", new Date("2027-01-01T00:30:00+01:00"))).toBe(2490);
  });
  it("pack des deux books : 24,90 € même après le lancement", () => {
    expect(bookPriceCents("pack", new Date("2026-11-18T10:00:00+01:00"))).toBe(2490);
    expect(bookPriceCents("pack", new Date("2027-01-01T00:30:00+01:00"))).toBe(2490);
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
