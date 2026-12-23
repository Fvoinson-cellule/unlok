import { afterEach, describe, expect, it, vi } from "vitest";
import type { BfCustomer } from "./bf-follow-up";
import { TUNNEL_BY_SEGMENT, TUNNEL_EMAILS, buildTunnelEmail, type TunnelEmailId } from "./tunnel-email";
import { planTunnelExtras } from "./tunnel-plan";
import { brevoPayload, isBrevoReady, sendBrevoEmail } from "./brevo.server";
import { runBfSegmentSend } from "./bf-follow-up-send.server";

const row = (email: string, created_at: string, extra: Partial<BfCustomer> = {}) => ({
  id: `${email}${created_at}`, segment: "coach", email, name: null, amount_cents: null, source_id: `video-tir:${email}`, created_at,
  detail: "Extrait vidéo Book Tir · instagram · Consentement emails Florian (Unlok) : oui · x",
  followed_up_at: null, followed_up_bf_at: null, followed_up_step2_at: null, followed_up_review_at: null, ...extra,
}) as unknown as BfCustomer;
const none = { dernier: new Set<string>(), playbook: new Set<string>() };
const now = new Date("2027-01-05T08:10:00+01:00");

describe("textes du tunnel", () => {
  it("aucun tiret de ponctuation, un seul prix par produit, désinscription présente", () => {
    for (const id of Object.keys(TUNNEL_EMAILS) as TunnelEmailId[]) {
      const email = buildTunnelEmail(id, { unsubscribeUrl: "https://unlokbasketball.com/desinscription?t=a&b" });
      expect(`${email.subject} ${email.text}`).not.toMatch(/[–—]| - |24,90/);
      expect(email.text).toContain("Me désinscrire : https://");
      expect(email.html).toContain("t=a&amp;b");
      expect(email.html).not.toContain("<img");
    }
  });
  it("première relance sans prix ni bouton, bouton seulement pour livrer un PDF", () => {
    for (const id of ["tir-2", "ramp-2"] as const) expect(buildTunnelEmail(id).text).not.toContain("€");
    expect(buildTunnelEmail("tir-2").html).not.toContain("background-color:#0A0A0A");
    expect(buildTunnelEmail("extrait-tir").html).toContain("background-color:#0A0A0A");
  });
  it("chaque relance de prospect a son texte", () => {
    expect(TUNNEL_BY_SEGMENT).toEqual({ 1: "tir-2", 2: "ramp-2", 5: "tir-5", 6: "ramp-5" });
  });
});

describe("dernier email et Playbook", () => {
  const step2 = { followed_up_step2_at: "2026-12-30T07:00:00Z" };
  it("9 jours après l'extrait, seulement si la deuxième relance est partie", () => {
    const rows = [row("ok@x.fr", "2026-12-26T10:00:00Z", step2), row("sans@x.fr", "2026-12-26T10:00:00Z"), row("tot@x.fr", "2026-12-28T10:00:00Z", step2)];
    expect(planTunnelExtras(rows, new Set(), none, now).dernier).toEqual(["ok@x.fr"]);
  });
  it("jamais aux désinscrits, aux anciens contacts, sans accord, déjà servis ou acheteurs", () => {
    const rows = [
      row("stop@x.fr", "2026-12-26T10:00:00Z", step2), row("ancien@x.fr", "2026-12-10T10:00:00Z", step2),
      row("non@x.fr", "2026-12-26T10:00:00Z", { ...step2, detail: "Extrait gratuit Book Tir" }), row("fait@x.fr", "2026-12-26T10:00:00Z", step2),
      row("client@x.fr", "2026-12-24T10:00:00Z", step2), row("client@x.fr", "2027-01-03T10:00:00Z", { amount_cents: 1990, detail: "Pack Book RAMP + Book Tir" }),
    ];
    expect(planTunnelExtras(rows, new Set(["stop@x.fr"]), { ...none, dernier: new Set(["fait@x.fr"]) }, now)).toEqual({ dernier: [], playbook: [] });
  });
  it("Playbook 7 jours après un achat de book, pas après une séance", () => {
    const rows = [row("a@x.fr", "2026-12-29T10:00:00Z", { amount_cents: 1490, detail: "Book Tir" }), row("p@x.fr", "2026-12-24T10:00:00Z", { segment: "joueur", amount_cents: 2500, detail: "essai · joueur" } as Partial<BfCustomer>)];
    expect(planTunnelExtras(rows, new Set(), none, now).playbook).toEqual(["a@x.fr"]);
  });
});

describe("envoi Brevo", () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
  const message = { ...buildTunnelEmail("tir-2"), to: "a@x.fr", tag: "tir-2", unsubscribeUrl: "https://u/x" };
  it("rien ne part tant que Brevo n'est pas relié", async () => {
    vi.stubEnv("BREVO_API_KEY", "");
    const fetchMock = vi.fn(); vi.stubGlobal("fetch", fetchMock);
    expect(isBrevoReady()).toBe(false);
    await expect(sendBrevoEmail(message)).rejects.toThrow("Brevo non relié");
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("un seul destinataire, réponses vers Gmail, désinscription en un clic", () => {
    const payload = brevoPayload(message);
    expect(payload.to).toEqual([{ email: "a@x.fr" }]);
    expect(payload.replyTo.email).toBe("unlok.basketball@gmail.com");
    expect(payload.sender.email).toBe("florian@mail.unlokbasketball.com");
    expect(payload.headers?.["List-Unsubscribe"]).toBe("<https://u/x>");
  });
  it("les relances passent par Brevo quand il est fourni, jamais en double par Gmail", async () => {
    const send = vi.fn(), deliver = vi.fn(async () => undefined);
    const rows = [row("a@x.fr", "2027-01-02T10:00:00Z")];
    const result = await runBfSegmentSend({ segment: 1, selectedIds: rows.map((r) => r.id), customers: rows, now }, {
      loadUnsubscribed: async () => new Set(), isUnsubscribed: async () => false, tokenFor: async () => "t", getSignature: async () => null, send, deliver,
    });
    expect(result.sent).toEqual(["a@x.fr"]);
    expect(deliver).toHaveBeenCalledTimes(1);
    expect(send).not.toHaveBeenCalled();
  });
});
