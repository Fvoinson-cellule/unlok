import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

describe("accès vidéo après saisie de l'email sur Coach", () => {
  it("retient l’email par book et ne déclenche le PDF qu’une fois", async () => {
    const values = new Map<string, string>();
    vi.stubGlobal("sessionStorage", { setItem: (key: string, value: string) => values.set(key, value), getItem: (key: string) => values.get(key) ?? null, removeItem: (key: string) => values.delete(key) });
    vi.stubGlobal("window", { dispatchEvent: vi.fn() });
    const { rememberVideoEmail, getVideoEmail, consumeExcerptDownload } = await import("./extrait-video-access");
    rememberVideoEmail("tir", "coach@example.com");
    expect(getVideoEmail("tir")).toBe("coach@example.com");
    expect(getVideoEmail("ramp")).toBe("");
    expect(consumeExcerptDownload("tir")).toBe(true);
    expect(consumeExcerptDownload("tir")).toBe(false);
    vi.resetModules();
    const restored = await import("./extrait-video-access");
    expect(restored.getVideoEmail("tir")).toBe("coach@example.com");
    expect(restored.consumeExcerptDownload("tir")).toBe(false);
  });

  it("déclenche le PDF RAMP après une navigation avec rechargement, une seule fois", async () => {
    const values = new Map<string, string>();
    vi.stubGlobal("sessionStorage", { setItem: (key: string, value: string) => values.set(key, value), getItem: (key: string) => values.get(key) ?? null, removeItem: (key: string) => values.delete(key) });
    vi.stubGlobal("window", { dispatchEvent: vi.fn() });
    const initial = await import("./extrait-video-access");
    initial.rememberVideoEmail("ramp", "ramp@example.com");
    vi.resetModules();
    const restored = await import("./extrait-video-access");
    expect(restored.consumeExcerptDownload("tir")).toBe(false);
    expect(restored.consumeExcerptDownload("ramp")).toBe(true);
    expect(restored.consumeExcerptDownload("ramp")).toBe(false);
  });

  it("retient l’email même si le stockage est bloqué", async () => {
    vi.stubGlobal("sessionStorage", { setItem: () => { throw new Error("blocked"); }, getItem: () => { throw new Error("blocked"); } });
    vi.stubGlobal("window", { dispatchEvent: vi.fn() });
    const { rememberVideoEmail, getVideoEmail } = await import("./extrait-video-access");
    rememberVideoEmail("ramp", "ramp@example.com");
    expect(getVideoEmail("ramp")).toBe("ramp@example.com");
  });

  it("mémorise le Tir pour ne pas redemander l'email sur la page vidéo", async () => {
    const values = new Map<string, string>();
    vi.stubGlobal("localStorage", { setItem: (key: string, value: string) => values.set(key, value), getItem: (key: string) => values.get(key) ?? null, removeItem: (key: string) => values.delete(key) });
    const { rememberVideoAccess, hasVideoAccess } = await import("./extrait-video-access");
    rememberVideoAccess("tir");
    expect(values.get("unlok:extrait-tir:unlocked")).toBe("true");
    expect(hasVideoAccess("tir")).toBe(true);
    expect(hasVideoAccess("ramp")).toBe(false);
  });

  it("mémorise séparément le RAMP", async () => {
    const values = new Map<string, string>();
    vi.stubGlobal("localStorage", { setItem: (key: string, value: string) => values.set(key, value), getItem: (key: string) => values.get(key) ?? null, removeItem: (key: string) => values.delete(key) });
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