import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); vi.resetModules(); vi.useRealTimers(); });

describe("téléchargement après paiement confirmé", () => {
  it("ne lance qu'une fois par commande, même après rechargement", async () => {
    const values = new Map<string, string>();
    vi.stubGlobal("sessionStorage", { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => values.set(key, value) });
    const { claimPurchaseDownload } = await import("./purchased-downloads");
    expect(claimPurchaseDownload("paid-pack")).toBe(true);
    expect(claimPurchaseDownload("paid-pack")).toBe(false);
    vi.resetModules();
    const restored = await import("./purchased-downloads");
    expect(restored.claimPurchaseDownload("paid-pack")).toBe(false);
    expect(restored.claimPurchaseDownload("paid-tir")).toBe(true);
  });

  it("évite les doublons même si le stockage est bloqué", async () => {
    vi.stubGlobal("sessionStorage", { getItem: () => { throw new Error("blocked"); } });
    const { claimPurchaseDownload } = await import("./purchased-downloads");
    expect(claimPurchaseDownload("paid-ramp")).toBe(true);
    expect(claimPurchaseDownload("paid-ramp")).toBe(false);
  });

  it.each([
    [[{ url: "/tir.pdf", filename: "Book-Tir-Unlok.pdf" }], ["Book-Tir-Unlok.pdf"]],
    [[{ url: "/ramp.pdf", filename: "Pack-RAMP-Unlok.pdf" }, { url: "/tir.pdf", filename: "Book-Tir-Unlok.pdf" }], ["Pack-RAMP-Unlok.pdf", "Book-Tir-Unlok.pdf"]],
  ])("déclenche les PDF achetés sans quitter la page", async (files, expected) => {
    vi.useFakeTimers();
    const clicked: string[] = [];
    vi.stubGlobal("fetch", vi.fn(async () => new Response("%PDF-1.7 content", { headers: { "Content-Type": "application/pdf" } })));
    vi.stubGlobal("document", { body: { appendChild: vi.fn() }, createElement: () => {
      const anchor = { href: "", download: "", click: () => clicked.push(anchor.download), remove: vi.fn() };
      return anchor;
    } });
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:pdf");
    const revoke = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
    const { downloadPurchasedFiles } = await import("./purchased-downloads");
    expect(await downloadPurchasedFiles(files)).toBe(true);
    expect(clicked).toEqual(expected);
    expect(revoke).not.toHaveBeenCalled();
    vi.advanceTimersByTime(30_000);
    expect(revoke).toHaveBeenCalledTimes(files.length);
  });

  it("ne télécharge pas une réponse d'erreur ou une page HTML", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(new Response("Unavailable", { status: 403 })).mockResolvedValueOnce(new Response("<html>error</html>", { headers: { "Content-Type": "text/html" } }));
    vi.stubGlobal("fetch", fetchMock);
    const create = vi.spyOn(URL, "createObjectURL");
    const { downloadPurchasedFiles } = await import("./purchased-downloads");
    expect(await downloadPurchasedFiles([{ url: "/ramp.pdf", filename: "ramp.pdf" }, { url: "/tir.pdf", filename: "tir.pdf" }])).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(create).not.toHaveBeenCalled();
  });
});