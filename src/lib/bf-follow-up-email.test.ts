import { describe, expect, it } from "vitest";
import { BF_REVIEW_URL, BF_SEGMENT_IDS, bfTargetUrl, bfTemplate } from "./bf-follow-up";
import { BF_EMAIL_ORIGIN, bfVisuals, buildBfFollowUpEmail, createGmailRawMessage } from "./bf-follow-up-email";

function decodeBase64Url(input: string): string {
  const padded = input.replaceAll("-", "+").replaceAll("_", "/") + "=".repeat((4 - (input.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

const before = new Date("2026-12-24T23:59:59+01:00");
const after = new Date("2026-12-25T00:00:00+01:00");

describe("Step automated HTML emails", () => {
  it("annonce le pack à 24,90 € jusqu'au 24/12, puis à 19,90 € dès le 25/12, dans le texte et le visuel", () => {
    for (const id of [1, 2, 5, 6] as const) {
      const old = buildBfFollowUpEmail(id, null, before);
      expect(old.text).toContain("Pack Tir + RAMP : 24,90 € (le plus populaire)");
      expect(old.html).toContain("4-tarifs-prix-normal.png");
      expect(old.html).not.toContain("4-tarifs-pack-1990.png");
      const current = buildBfFollowUpEmail(id, null, after);
      expect(current.text).toContain("Pack Tir + RAMP : 19,90 € (le plus populaire)");
      expect(current.text).not.toContain("24,90");
      expect(current.html).toContain("4-tarifs-pack-1990.png");
      expect(current.html).not.toContain("4-tarifs-prix-normal.png");
      expect(bfVisuals(id, after)).toHaveLength(4);
    }
  });
  it("builds HTML and plain text with HTTPS visuals, links and no dashes for all 7 steps", () => {
    for (const id of BF_SEGMENT_IDS) {
      const email = buildBfFollowUpEmail(id, null, before);
      const template = bfTemplate(id, before);
      expect(email.subject).toBe(template.subject);
      expect(email.text).toBe(template.body);
      expect(email.text).not.toContain("{PRIX_PACK}");
      expect(template.step).not.toMatch(/[-—–]/);
      expect(template.label).not.toMatch(/[-—–]/);
      expect(template.audience).not.toMatch(/[-—–]/);
      expect(email.subject).not.toMatch(/[-—–]/);
      expect(email.text).not.toMatch(/[-—–]/);
      expect(email.text).not.toContain("{LIEN_OFFRE}");
      expect(email.html).toContain(`href="${bfTargetUrl(id).replaceAll("&", "&amp;")}"`);
      expect(email.html).not.toMatch(/&(?!amp;|lt;|gt;|quot;|#39;|nbsp;)/);
      for (const asset of bfVisuals(id, before)) {
        expect(email.html).toContain(`${BF_EMAIL_ORIGIN}${asset.url}`);
      }
    }
    expect(bfVisuals(1, before)).toHaveLength(4);
    expect(bfVisuals(2, before)).toHaveLength(4);
    expect(bfVisuals(5, before)).toHaveLength(4);
    expect(bfVisuals(6, before)).toHaveLength(4);
    expect(bfVisuals(3, before)).toHaveLength(3);
    expect(bfVisuals(4, before)).toHaveLength(3);
    expect(bfVisuals(7, before)).toHaveLength(0);
  });

  it("opens the tab of the book each follow up talks about, in text and HTML", () => {
    const tir = "https://unlokbasketball.com/coach?book=tir&src=autre";
    const ramp = "https://unlokbasketball.com/coach?book=ramp&src=autre";
    const expected = { 1: tir, 4: tir, 6: tir, 2: ramp, 3: ramp, 5: ramp, 7: "https://unlokbasketball.com/coach#avis" } as const;
    for (const id of BF_SEGMENT_IDS) {
      const url = expected[id];
      const email = buildBfFollowUpEmail(id);
      expect(bfTargetUrl(id)).toBe(url);
      expect(email.text).toContain(`ici : ${url}\n`);
      expect(email.html.split(`href="${url.replaceAll("&", "&amp;")}"`).length - 1).toBe(2);
      expect(email.text + email.html).not.toContain("coach?src=autre");
      if (id !== 7) expect(email.html).not.toContain(url);
    }
  });

  it("encodes a valid multipart/alternative Gmail MIME payload with UTF-8 accents and euro sign", () => {
    const email = buildBfFollowUpEmail(1);
    const raw = createGmailRawMessage({ to: "coach@example.com", ...email });
    expect(raw).not.toMatch(/[+/=]/);
    const decoded = decodeBase64Url(raw);
    expect(decoded).toContain("To: coach@example.com");
    expect(decoded).toContain("Subject: =?UTF-8?B?");
    expect(decoded).toContain("Content-Type: multipart/alternative;");
    expect(decoded).toContain('Content-Type: text/plain; charset="UTF-8"');
    expect(decoded).toContain('Content-Type: text/html; charset="UTF-8"');
    const parts = decoded.split(/\r\n\r\n/);
    const htmlBase64 = parts.find((part) => part.startsWith("PCF"));
    expect(htmlBase64).toBeDefined();
    const decodedHtml = decodeBase64Url(htmlBase64!.replace(/\r\n/g, "").replace(/--unlok_.*$/, ""));
    expect(decodedHtml).toContain("Tu as téléchargé l'extrait du Book Tir");
    expect(decodedHtml).toContain("unlokbasketball.com/coach?book=tir&amp;src=autre");
  });

  it("embeds the Gmail Unlok signature without duplicating Sportivement, removing text dashes while keeping image URLs intact", () => {
    const gmailSig =
      '<div dir="ltr">Sportivement,<div><br></div><div>VOINSON Florian - Unlok</div><div><br></div><div><b><img width="420" height="121" src="https://ci3.googleusercontent.com/mail-sig/test-image-id"><br></b></div></div>';

    for (const segment of [1, 7] as const) {
      const email = buildBfFollowUpEmail(segment, gmailSig);
      expect(email.html).toContain("VOINSON Florian Unlok");
      expect(email.html).toContain('src="https://ci3.googleusercontent.com/mail-sig/test-image-id"');
      expect(email.html.match(/Sportivement,/g)).toHaveLength(1);
      expect(email.text).toContain("VOINSON Florian Unlok");
      expect(email.text.match(/Sportivement,/g)).toHaveLength(1);
      expect(email.text).not.toMatch(/[-—–]/);
    }

    const customSig = '<div dir="ltr"><div>VOINSON Florian — Unlok</div></div>';
    const withCustomSig = buildBfFollowUpEmail(2, customSig);
    expect(withCustomSig.html.match(/Sportivement,/g)).toHaveLength(1);
    expect(withCustomSig.html).toContain("VOINSON Florian Unlok");
    expect(withCustomSig.text).toContain("Sportivement,\n\nVOINSON Florian Unlok");
    expect(withCustomSig.text).not.toMatch(/[-—–]/);
  });
});