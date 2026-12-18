import { describe, expect, it, vi } from "vitest";
import { BF_SEGMENT_IDS, bfTemplate, getBfFollowUpGroups, getBfMarkIds, type BfCustomer } from "./bf-follow-up";
import { buildBfFollowUpEmail, createGmailRawMessage } from "./bf-follow-up-email";
import { buildBfRecipientMessage, runBfSegmentSend, UnsubscribeReadError, type BfSendDeps } from "./bf-follow-up-send.server";
import { getBookFollowUpGroups, getDueFollowUps } from "./follow-up";
import { UNSUBSCRIBE_PAGE_URL, isValidEmail, normalizeEmail, oneClickUnsubscribeUrl, personalUnsubscribeUrl, withGeneralUnsubscribe } from "./unsubscribe";
import { createUnsubscribeToken, verifyUnsubscribeToken } from "./unsubscribe.server";

const SECRET = "test-secret-for-unsubscribe-tokens-0123456789abcdef";
const NOW = new Date("2026-12-01T10:00:00+01:00");

function decodeRaw(raw: string): string {
  const padded = raw.replaceAll("-", "+").replaceAll("_", "/") + "=".repeat((4 - (raw.length % 4)) % 4);
  return new TextDecoder().decode(Uint8Array.from(atob(padded), (c) => c.charCodeAt(0)));
}

function row(id: string, email: string, overrides: Partial<BfCustomer> = {}): BfCustomer {
  return { id, email, segment: "coach", detail: "Extrait Tir", source_id: `video-tir:${email}`, amount_cents: null, followed_up_at: null, followed_up_bf_at: null, followed_up_step2_at: null, followed_up_review_at: null, created_at: "2026-11-29T21:00:00+01:00", ...overrides };
}
const rampExcerpt = { detail: "Extrait gratuit RAMP" };
// Un contact éligible par segment, avec deux adresses par segment : une désinscrite, une non.
function contactsFor(prefix: string): BfCustomer[] {
  const e = (n: number) => `${prefix}${n}@example.com`;
  return [
    row(`${prefix}1`, e(1)),
    row(`${prefix}2`, e(2), { ...rampExcerpt, source_id: `free-ramp:${e(2)}` }),
    row(`${prefix}5`, e(5), { created_at: "2026-11-26T10:00:00+01:00", followed_up_bf_at: "2026-11-28T10:00:00+01:00" }),
    row(`${prefix}6`, e(6), { ...rampExcerpt, source_id: `free-ramp:${e(6)}`, created_at: "2026-11-26T10:00:00+01:00", followed_up_bf_at: "2026-11-28T10:00:00+01:00" }),
    row(`${prefix}3`, e(3), { detail: "Book Tir", source_id: `stripe:${prefix}3`, amount_cents: 1490, created_at: "2026-11-29T10:00:00+01:00" }),
    row(`${prefix}4`, e(4), { detail: "Book RAMP", source_id: `stripe:${prefix}4`, amount_cents: 1490, created_at: "2026-11-29T10:00:00+01:00" }),
    row(`${prefix}7`, e(7), { detail: "Pack Book RAMP + Book Tir", source_id: `stripe:${prefix}7`, amount_cents: 2490, created_at: "2026-11-20T10:00:00+01:00" }),
  ];
}

describe("jeton de désinscription", () => {
  it("accepte un jeton valide, sans adresse en clair, quel que soit le format de saisie", async () => {
    const token = await createUnsubscribeToken("  Coach.Test@Example.com ", SECRET);
    expect(await verifyUnsubscribeToken(token, SECRET)).toBe("coach.test@example.com");
    expect(token.toLowerCase()).not.toContain("coach");
    expect(token).not.toContain("@");
    expect(token).not.toContain(Buffer.from("coach.test@example.com").toString("hex"));
    expect(token).not.toContain(Buffer.from("coach.test@example.com").toString("base64").replace(/=+$/, ""));
    expect(personalUnsubscribeUrl(token)).toBe(`${UNSUBSCRIBE_PAGE_URL}?t=${token}`);
  });

  it("n'expire pas : il reste valide des années plus tard", async () => {
    const token = await createUnsubscribeToken("coach@example.com", SECRET);
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date("2040-01-01T00:00:00Z"));
      expect(await verifyUnsubscribeToken(token, SECRET)).toBe("coach@example.com");
    } finally {
      vi.useRealTimers();
    }
  });

  it("refuse un jeton modifié, signé avec un autre secret, tronqué ou absent", async () => {
    const token = await createUnsubscribeToken("coach@example.com", SECRET);
    const [payload, signature] = token.split(".") as [string, string];
    const flip = (value: string, index: number) => value.slice(0, index) + (value[index] === "0" ? "1" : "0") + value.slice(index + 1);
    const other = await createUnsubscribeToken("autre@example.com", SECRET);
    const forged = [
      `${flip(payload, 0)}.${signature}`,
      `${flip(payload, payload.length - 1)}.${signature}`,
      `${payload}.${flip(signature, 0)}`,
      `${payload}.${flip(signature, signature.length - 1)}`,
      `${other.split(".")[0]}.${signature}`,
      `${payload}.${signature.slice(0, -2)}`,
      `${payload}.`,
      payload,
      `${token}.x`,
      "",
      "coach@example.com",
      "a".repeat(5000),
    ];
    for (const value of forged) expect(await verifyUnsubscribeToken(value, SECRET)).toBeNull();
    expect(await verifyUnsubscribeToken(token, `${SECRET}x`)).toBeNull();
    expect(await verifyUnsubscribeToken(null, SECRET)).toBeNull();
    expect(await verifyUnsubscribeToken(undefined, SECRET)).toBeNull();
  });

  it("normalise et valide les adresses", () => {
    expect(normalizeEmail("  Coach @Example.COM\n")).toBe("coach@example.com");
    expect(isValidEmail("coach@example.com")).toBe(true);
    for (const bad of ["", "coach", "coach@", "@example.com", "coach@example", "a b@example.com"]) expect(isValidEmail(bad)).toBe(false);
  });
});

describe("exclusion des désinscrits", () => {
  const kept = contactsFor("a");
  const gone = contactsFor("b");
  const all = [...kept, ...gone];
  const unsubscribed = new Set(gone.map((c) => c.email));

  it("chaque segment de 1 à 7 contient ses contacts tant que personne n'est désinscrit", () => {
    const groups = getBfFollowUpGroups(all, NOW);
    for (const id of BF_SEGMENT_IDS) {
      expect(groups.find((g) => g.id === id)?.emails).toEqual([`a${id}@example.com`, `b${id}@example.com`]);
    }
  });

  it("retire l'adresse désinscrite de chaque segment de 1 à 7, des compteurs, des identifiants et du Cci Gmail", () => {
    const groups = getBfFollowUpGroups(all, NOW, unsubscribed);
    for (const id of BF_SEGMENT_IDS) {
      const group = groups.find((g) => g.id === id)!;
      expect(group.emails).toEqual([`a${id}@example.com`]);
      expect(group.ids).toEqual([`a${id}`]);
      expect(new URL(group.gmailUrl!).searchParams.get("bcc")).toBe(`a${id}@example.com`);
      expect(getBfMarkIds(all, id, [`a${id}`, `b${id}`], NOW, unsubscribed)).toEqual([`a${id}`]);
    }
    const everyone = new Set(all.map((c) => c.email));
    for (const group of getBfFollowUpGroups(all, NOW, everyone)) {
      expect(group.emails).toEqual([]);
      expect(group.gmailUrl).toBeNull();
    }
  });

  it("reconnaît une adresse désinscrite malgré les majuscules et les espaces de la fiche contact", () => {
    const rows = [row("1", "  Coach@Example.com ")];
    expect(getBfFollowUpGroups(rows, NOW).find((g) => g.id === 1)?.emails).toEqual(["coach@example.com"]);
    expect(getBfFollowUpGroups(rows, NOW, new Set(["coach@example.com"])).find((g) => g.id === 1)?.emails).toEqual([]);
  });

  it("retire aussi l'adresse désinscrite de la relance J+2 historique et de ses listes Cci", () => {
    const rows = [row("1", "a@example.com"), row("2", "b@example.com")];
    expect(getDueFollowUps(rows, NOW).map((i) => i.customer.id)).toEqual(["1", "2"]);
    const due = getDueFollowUps(rows, NOW, new Set(["b@example.com"]));
    expect(due.map((i) => i.customer.id)).toEqual(["1"]);
    expect(getBookFollowUpGroups(due).find((g) => g.kind === "tir")?.emails).toEqual(["a@example.com"]);
  });
});

describe("lien de désinscription dans les emails", () => {
  it("figure en bas du HTML et du texte de chaque segment, sans changer le reste du message", async () => {
    const token = await createUnsubscribeToken("coach@example.com", SECRET);
    const url = personalUnsubscribeUrl(token);
    for (const id of BF_SEGMENT_IDS) {
      const plain = buildBfFollowUpEmail(id, null, NOW);
      const email = buildBfFollowUpEmail(id, null, NOW, url);
      expect(email.subject).toBe(plain.subject);
      expect(email.text).toBe(`${plain.text}\n\nTu ne veux plus recevoir ces emails ? Me désinscrire : ${url}`);
      expect(email.html).toContain("Tu ne veux plus recevoir ces emails ?");
      expect(email.html).toContain(`<a href="${url}" target="_blank" rel="noopener noreferrer" style="color:#666666;text-decoration:underline;">Me désinscrire</a>`);
      expect(email.html.indexOf("Me désinscrire")).toBeGreaterThan(email.html.indexOf("Sportivement,"));
      expect(email.html.replace(/<tr><td style="padding:28px 0 0 0;font-size:12px;.*?<\/tr>/, "")).toBe(plain.html);
      expect(email.text + email.html).not.toContain("coach@example.com");
    }
  });

  it("le texte d'un envoi manuel en Cci donne le lien général", () => {
    for (const group of getBfFollowUpGroups(contactsFor("a"), NOW)) {
      const expected = `${bfTemplate(group.id, NOW).body}\n\nTu ne veux plus recevoir ces emails ? Me désinscrire : https://unlokbasketball.com/desinscription`;
      expect(group.manualBody).toBe(expected);
      expect(group.body).toBe(bfTemplate(group.id, NOW).body);
      expect(new URL(group.gmailUrl!).searchParams.get("body")).toBe(expected);
    }
    expect(withGeneralUnsubscribe("Texte\n\n")).toBe("Texte\n\nTu ne veux plus recevoir ces emails ? Me désinscrire : https://unlokbasketball.com/desinscription");
  });
});

describe("en têtes de désinscription", () => {
  it("ajoute List-Unsubscribe en https et List-Unsubscribe-Post à chaque email envoyé", async () => {
    const token = await createUnsubscribeToken("coach@example.com", SECRET);
    for (const id of BF_SEGMENT_IDS) {
      const decoded = decodeRaw(buildBfRecipientMessage({ segment: id, to: "coach@example.com", token, now: NOW }));
      const headers = decoded.split("\r\n\r\n")[0]!.split("\r\n");
      expect(headers).toContain(`List-Unsubscribe: <https://unlokbasketball.com/api/public/unsubscribe?t=${token}>`);
      expect(headers).toContain("List-Unsubscribe-Post: List-Unsubscribe=One-Click");
      expect(headers).toContain("To: coach@example.com");
      expect(headers.filter((h) => h.includes("coach@example.com"))).toEqual(["To: coach@example.com"]);
    }
    expect(oneClickUnsubscribeUrl(token)).toMatch(/^https:\/\//);
  });

  it("refuse une adresse de désinscription non https ou contenant un saut de ligne", () => {
    const base = { to: "coach@example.com", subject: "s", text: "t", html: "<p>h</p>" };
    expect(() => createGmailRawMessage({ ...base, unsubscribeUrl: "http://unlokbasketball.com/x" })).toThrow();
    expect(() => createGmailRawMessage({ ...base, unsubscribeUrl: "https://unlokbasketball.com/x\r\nBcc: autre@example.com" })).toThrow();
    expect(decodeRaw(createGmailRawMessage(base))).not.toContain("List-Unsubscribe");
  });
});

describe("envoi automatique et désinscriptions", () => {
  const customers = contactsFor("a").concat(contactsFor("b"));
  function deps(overrides: Partial<BfSendDeps> = {}) {
    const send = vi.fn(async (_raw: string) => ({ id: "x" }));
    const getSignature = vi.fn(async () => null);
    const full: BfSendDeps = {
      loadUnsubscribed: async () => new Set<string>(),
      isUnsubscribed: async () => false,
      tokenFor: (email) => createUnsubscribeToken(email, SECRET),
      getSignature,
      send,
      ...overrides,
    };
    return { full, send, getSignature };
  }
  const ids = (segment: number) => [`a${segment}`, `b${segment}`];

  it("n'envoie rien si la lecture des désinscriptions échoue", async () => {
    for (const segment of BF_SEGMENT_IDS) {
      const { full, send, getSignature } = deps({ loadUnsubscribed: async () => { throw new Error("db down"); } });
      await expect(runBfSegmentSend({ segment, selectedIds: ids(segment), customers, now: NOW }, full)).rejects.toBeInstanceOf(UnsubscribeReadError);
      expect(send).not.toHaveBeenCalled();
      expect(getSignature).not.toHaveBeenCalled();
    }
  });

  it("s'arrête dès que la vérification juste avant un envoi échoue", async () => {
    let calls = 0;
    const { full, send } = deps({ isUnsubscribed: async () => { calls += 1; if (calls > 1) throw new Error("db down"); return false; } });
    const result = await runBfSegmentSend({ segment: 1, selectedIds: ids(1), customers, now: NOW }, full);
    expect(result).toEqual({ sent: ["a1@example.com"], failed: 1, skipped: 0, blocked: true });
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("n'écrit jamais à une adresse désinscrite, dans chaque segment", async () => {
    for (const segment of BF_SEGMENT_IDS) {
      const { full, send } = deps({ loadUnsubscribed: async () => new Set([`b${segment}@example.com`]) });
      const result = await runBfSegmentSend({ segment, selectedIds: ids(segment), customers, now: NOW }, full);
      expect(result).toEqual({ sent: [`a${segment}@example.com`], failed: 0, skipped: 0, blocked: false });
      expect(send).toHaveBeenCalledTimes(1);
      const decoded = decodeRaw(send.mock.calls[0]![0]);
      expect(decoded).toContain(`To: a${segment}@example.com`);
      expect(decoded).toContain("List-Unsubscribe-Post: List-Unsubscribe=One-Click");
      const token = /List-Unsubscribe: <https:\/\/unlokbasketball\.com\/api\/public\/unsubscribe\?t=([^>]+)>/.exec(decoded)?.[1];
      expect(await verifyUnsubscribeToken(token, SECRET)).toBe(`a${segment}@example.com`);
    }
  });

  it("écarte une adresse désinscrite entre l'affichage et l'envoi", async () => {
    const { full, send } = deps({ isUnsubscribed: async (email) => email === "a1@example.com" });
    const result = await runBfSegmentSend({ segment: 1, selectedIds: ids(1), customers, now: NOW }, full);
    expect(result).toEqual({ sent: ["b1@example.com"], failed: 0, skipped: 1, blocked: false });
    expect(send).toHaveBeenCalledTimes(1);
  });
});
