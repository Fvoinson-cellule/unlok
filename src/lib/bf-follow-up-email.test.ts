import { describe, expect, it } from "vitest";
import { BF_OFFER_URL, BF_REVIEW_URL, BF_SEGMENT_IDS, BF_TEMPLATES } from "./bf-follow-up";
import { BF_EMAIL_ORIGIN, BF_VISUALS, buildBfFollowUpEmail, createGmailRawMessage } from "./bf-follow-up-email";

function decodeBase64Url(input: string): string {
  const padded = input.replaceAll("-", "+").replaceAll("_", "/") + "=".repeat((4 - (input.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

describe("Step automated HTML emails", () => {
  it("builds HTML and plain text with HTTPS visuals, links and no dashes for all 7 steps", () => {
    for (const id of BF_SEGMENT_IDS) {
      const email = buildBfFollowUpEmail(id);
      expect(email.subject).toBe(BF_TEMPLATES[id].subject);
      expect(email.text).toBe(BF_TEMPLATES[id].body);
      expect(BF_TEMPLATES[id].step).not.toMatch(/[-—–]/);
      expect(BF_TEMPLATES[id].label).not.toMatch(/[-—–]/);
      expect(BF_TEMPLATES[id].audience).not.toMatch(/[-—–]/);
      expect(email.subject).not.toMatch(/[-—–]/);
      expect(email.text).not.toMatch(/[-—–]/);
      expect(email.html).toContain(id === 7 ? BF_REVIEW_URL : BF_OFFER_URL);
      for (const asset of BF_VISUALS[id]) {
        expect(email.html).toContain(`${BF_EMAIL_ORIGIN}${asset.url}`);
      }
    }
    expect(BF_VISUALS[1]).toHaveLength(4);
    expect(BF_VISUALS[2]).toHaveLength(4);
    expect(BF_VISUALS[5]).toHaveLength(4);
    expect(BF_VISUALS[6]).toHaveLength(4);
    expect(BF_VISUALS[3]).toHaveLength(3);
    expect(BF_VISUALS[4]).toHaveLength(3);
    expect(BF_VISUALS[7]).toHaveLength(0);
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
    expect(decodedHtml).toContain("unlokbasketball.com/coach?src=autre");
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