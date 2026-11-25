import { describe, expect, it } from "vitest";
import { videoLeadSchema, videoSource } from "./extrait-video.schema";

describe("accès aux extraits vidéo Tir et RAMP", () => {
  it("refuse un email invalide", () => {
    expect(videoLeadSchema.safeParse({ book: "tir", email: "invalide", consent: true, src: "instagram" }).success).toBe(false);
    expect(videoLeadSchema.safeParse({ book: "ramp", email: "invalide", consent: true, src: "instagram" }).success).toBe(false);
  });
  it("exige le consentement explicite", () => {
    expect(videoLeadSchema.safeParse({ book: "tir", email: "coach@example.com", consent: false, src: "instagram" }).success).toBe(false);
    expect(videoLeadSchema.safeParse({ book: "ramp", email: "coach@example.com", consent: false, src: "instagram" }).success).toBe(false);
  });
  it("normalise l'email en minuscules", () => {
    expect(videoLeadSchema.parse({ book: "ramp", email: " Coach@Example.com ", consent: true, src: "linkedin" }).email).toBe("coach@example.com");
  });
  it("accepte les quatre sources autorisées et refuse les autres au serveur", () => {
    for (const src of ["instagram", "linkedin", "facebook", "autre"]) {
      expect(videoLeadSchema.safeParse({ book: "ramp", email: "coach@example.com", consent: true, src }).success).toBe(true);
    }
    expect(videoLeadSchema.safeParse({ book: "ramp", email: "coach@example.com", consent: true, src: "inconnu" }).success).toBe(false);
  });
  it("accepte uniquement les books tir et ramp", () => {
    expect(videoLeadSchema.parse({ email: "coach@example.com", consent: true, src: "autre" }).book).toBe("tir");
    expect(videoLeadSchema.parse({ book: "ramp", email: "coach@example.com", consent: true, src: "autre" }).book).toBe("ramp");
    expect(videoLeadSchema.safeParse({ book: "autre", email: "coach@example.com", consent: true, src: "autre" }).success).toBe(false);
  });
  it("transforme les sources inconnues de l'URL en autre", () => {
    expect(videoSource("inconnu")).toBe("autre");
    expect(videoSource(undefined)).toBe("autre");
    expect(videoSource("facebook")).toBe("facebook");
  });
});