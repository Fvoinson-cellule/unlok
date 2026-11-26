import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

describe("accès vidéo après saisie de l'email sur Coach", () => {
  it("mémorise le Tir pour ne pas redemander l'email sur la page vidéo", async () => {
    const values = new Map<string, string>();
    vi.stubGlobal("localStorage", { setItem: (key: string, value: string) => values.set(key, value), getItem: (key: string) => values.get(key) ?? null });
    const { rememberVideoAccess, hasVideoAccess } = await import("./extrait-video-access");
    rememberVideoAccess("tir");
    expect(values.get("unlok:extrait-tir:unlocked")).toBe("true");
    expect(hasVideoAccess("tir")).toBe(true);
    expect(hasVideoAccess("ramp")).toBe(false);
  });

  it("mémorise séparément le RAMP", async () => {
    const values = new Map<string, string>();
    vi.stubGlobal("localStorage", { setItem: (key: string, value: string) => values.set(key, value), getItem: (key: string) => values.get(key) ?? null });
    const { rememberVideoAccess, hasVideoAccess } = await import("./extrait-video-access");
    rememberVideoAccess("ramp");
    expect(values.get("unlok:extrait-ramp:unlocked")).toBe("true");
    expect(hasVideoAccess("ramp")).toBe(true);
    expect(hasVideoAccess("tir")).toBe(false);
  });

  it("ouvre la vidéo sans seconde saisie même quand le stockage est bloqué", async () => {
    vi.stubGlobal("localStorage", { setItem: () => { throw new Error("blocked"); }, getItem: () => { throw new Error("blocked"); } });
    const { rememberVideoAccess, hasVideoAccess } = await import("./extrait-video-access");
    expect(hasVideoAccess("ramp")).toBe(false);
    rememberVideoAccess("ramp");
    expect(hasVideoAccess("ramp")).toBe(true);
  });
});