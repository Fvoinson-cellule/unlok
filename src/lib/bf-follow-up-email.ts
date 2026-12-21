import { BF_REVIEW_URL, bfTargetUrl, bfTemplate, type BfSegmentId } from "./bf-follow-up";
import { NOEL_CODE, PACK_PRICE_CHANGES_AT, checkBookPromo } from "./pricing";
import { UNSUBSCRIBE_ACTION, UNSUBSCRIBE_QUESTION, unsubscribeTextLine } from "./unsubscribe";
import bannerTir from "@/assets/Banniere-1-relance-Tir.png.asset.json";
import bannerRamp from "@/assets/Banniere-2-relance-RAMP.png.asset.json";
import bannerCrossRamp from "@/assets/Banniere-3-RAMP-pour-ceux-du-Tir.png.asset.json";
import bannerCrossTir from "@/assets/Banniere-4-Tir-pour-ceux-du-RAMP.png.asset.json";
import fichesTir from "@/assets/Fiches-Tir.jpg.asset.json";
import fichesRamp from "@/assets/Fiches-RAMP.jpg.asset.json";
import tarifs from "@/assets/4-tarifs-prix-normal.png.asset.json";
import tarifsPack1990 from "@/assets/4-tarifs-pack-1990.png.asset.json";
import voirBooks from "@/assets/3-bouton-voir-les-books_1.png.asset.json";

export const BF_EMAIL_ORIGIN = "https://unlokbasketball.com";

export type BfVisualAsset = { url: string; label: string; filename: string };

const tir: BfVisualAsset = { url: fichesTir.url, label: "Fiches Tir", filename: "Fiches-Tir.jpg" };
const ramp: BfVisualAsset = { url: fichesRamp.url, label: "Fiches RAMP", filename: "Fiches-RAMP.jpg" };
const prices: BfVisualAsset = { url: tarifs.url, label: "Tarifs habituels", filename: "4-tarifs-prix-normal.png" };
// Visuel des tarifs à partir du 25/12/2026 : pack à 19,90 €.
const pricesPack1990: BfVisualAsset = { url: tarifsPack1990.url, label: "Tarifs habituels", filename: "4-tarifs-pack-1990.png" };
const cta: BfVisualAsset = { url: voirBooks.url, label: "Voir les books", filename: "3-bouton-voir-les-books.png" };

const VISUALS: Record<BfSegmentId, BfVisualAsset[]> = {
  1: [{ url: bannerTir.url, label: "Bannière Tir", filename: "Banniere-1-relance-Tir.png" }, tir, prices, cta],
  2: [{ url: bannerRamp.url, label: "Bannière RAMP", filename: "Banniere-2-relance-RAMP.png" }, ramp, prices, cta],
  5: [{ url: bannerCrossRamp.url, label: "Bannière échauffement", filename: "Banniere-3-RAMP-pour-ceux-du-Tir.png" }, ramp, prices, cta],
  6: [{ url: bannerCrossTir.url, label: "Bannière séances de tir", filename: "Banniere-4-Tir-pour-ceux-du-RAMP.png" }, tir, prices, cta],
  3: [{ url: bannerCrossRamp.url, label: "Bannière échauffement", filename: "Banniere-3-RAMP-pour-ceux-du-Tir.png" }, ramp, cta],
  4: [{ url: bannerCrossTir.url, label: "Bannière séances de tir", filename: "Banniere-4-Tir-pour-ceux-du-RAMP.png" }, tir, cta],
  7: [],
};

const EMAIL_COPY: Record<BfSegmentId, { intro: string; body: string; priceLine?: string }> = {
  1: {
    intro: "Tu as téléchargé l'extrait du Book Tir. Je voulais savoir si tu as pu le tester avec tes joueurs.",
    body: "Le Book complet, c'est 40 exercices de tir prêts à poser en séance, avec le but, la consigne et les variantes. Tu ouvres, tu choisis, tu fais.",
  },
  2: {
    intro: "Tu as téléchargé l'extrait du Book RAMP. Je voulais savoir si tu as pu l'utiliser pour préparer tes échauffements.",
    body: "Le Book complet, c'est 40 échauffements, 10 par lettre R A M P. Chacun assemble le sien comme il faut.",
  },
  5: {
    intro: "Tu as téléchargé l'extrait du Book Tir récemment. Si tu veux aussi structurer tes débuts de séance sans perdre de temps, j'ai conçu un deuxième book dédié à l'échauffement.",
    body: "Le Book RAMP, c'est 40 échauffements en 4 familles (10 par lettre R A M P) que j'utilise avec mes équipes. Tu pioches et tu assembles ta séance en quelques minutes.",
  },
  6: {
    intro: "Tu as téléchargé l'extrait du Book RAMP récemment. Si tu veux aussi renouveler ton travail sur le tir avec tes joueurs, j'ai conçu un deuxième book dédié au tir.",
    body: "Le Book Tir, c'est 40 exercices de tir prêts à poser en séance, avec le but, la consigne et les variantes. Tu ouvres, tu choisis, tu fais.",
  },
  3: {
    intro: "Merci d'avoir pris le Book Tir. Tes séances de tir sont prêtes, et pour l'échauffement ?",
    body: "Le Book RAMP, c'est 40 échauffements en 4 familles, que j'utilise avec mes équipes. Tu assembles celui qu'il te faut avant chaque séance.",
    priceLine: "Book RAMP : 14,90 €",
  },
  4: {
    intro: "Merci d'avoir pris le Book RAMP. Tes échauffements sont prêts, et pour le tir ?",
    body: "Le Book Tir, c'est 40 exercices de tir prêts à poser en séance, avec le but, la consigne et les variantes.",
    priceLine: "Book Tir : 14,90 €",
  },
  7: {
    intro: "Merci encore pour ta confiance sur les books Unlok. J'espère que tu as déjà pu tester des exercices avec ton équipe.",
    body: "Si tu as deux minutes, ton retour sur le terrain aide énormément d'autres coachs à découvrir la méthode.",
  },
};

/** Visuels d'une relance, avec l'image des tarifs correspondant au prix du pack à la date donnée. */
export function bfVisuals(segment: BfSegmentId, now: Date = new Date()): BfVisualAsset[] {
  return VISUALS[segment].map((asset) => (asset === prices && now >= PACK_PRICE_CHANGES_AT ? pricesPack1990 : asset));
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function absoluteAssetUrl(path: string): string {
  return path.startsWith("http") ? path : `${BF_EMAIL_ORIGIN}${path}`;
}

function sanitizeSignatureHtml(rawHtml: string): string {
  return rawHtml
    .trim()
    .split(/(<[^>]+>)/g)
    .map((part) => (part.startsWith("<") ? part : part.replace(/\s*[-—–]\s*/g, " ").replace(/ {2,}/g, " ")))
    .join("");
}

function signatureHtmlToText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(?:div|p|tr|li)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function buildClosing(baseText: string, signatureHtml?: string | null): { text: string; htmlRows: string } {
  const cleanHtml = signatureHtml?.trim() ? sanitizeSignatureHtml(signatureHtml) : "";
  if (!cleanHtml) {
    return {
      text: baseText,
      htmlRows: `<tr><td style="padding:0;font-size:16px;line-height:1.6;color:#111111;">Sportivement,</td></tr>`,
    };
  }

  const signatureText = signatureHtmlToText(cleanHtml);
  const hasClosing = /sportivement/i.test(signatureText);
  const text = hasClosing
    ? baseText.replace(/\n*Sportivement,\s*$/i, signatureText ? `\n\n${signatureText}` : "")
    : signatureText
      ? `${baseText}\n\n${signatureText}`
      : baseText;

  const signatureRow = `<tr><td style="padding:${hasClosing ? "4px" : "12px"} 0 0 0;font-size:16px;line-height:1.6;color:#111111;">${cleanHtml}</td></tr>`;
  const htmlRows = hasClosing
    ? signatureRow
    : `<tr><td style="padding:0;font-size:16px;line-height:1.6;color:#111111;">Sportivement,</td></tr>${signatureRow}`;

  return { text, htmlRows };
}

/**
 * unsubscribeUrl : lien personnel de désinscription du destinataire, affiché en petit en bas
 * du HTML et du texte. Tout envoi automatique le fournit (voir bf-follow-up-send.server).
 */
export function buildBfFollowUpEmail(segment: BfSegmentId, signatureHtml?: string | null, now: Date = new Date(), unsubscribeUrl?: string): { subject: string; text: string; html: string } {
  const template = bfTemplate(segment, now);
  const copy = EMAIL_COPY[segment];
  const signed = buildClosing(template.body, signatureHtml);
  const closing = unsubscribeUrl
    ? {
        text: `${signed.text}\n\n${unsubscribeTextLine(unsubscribeUrl)}`,
        htmlRows: `${signed.htmlRows}<tr><td style="padding:28px 0 0 0;font-size:12px;line-height:1.5;color:#666666;">${escapeHtml(UNSUBSCRIBE_QUESTION)} <a href="${escapeHtml(unsubscribeUrl)}" target="_blank" rel="noopener noreferrer" style="color:#666666;text-decoration:underline;">${escapeHtml(UNSUBSCRIBE_ACTION)}</a></td></tr>`,
      }
    : signed;

  if (segment === 7) {
    const html = [
      `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width,initial-scale=1.0" /></head>`,
      `<body style="margin:0;padding:0;background-color:#ffffff;font-family:Arial,Helvetica,sans-serif;color:#111111;">`,
      `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#ffffff;">`,
      `<tr><td align="center" style="padding:20px 12px;">`,
      `<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;border-collapse:collapse;">`,
      `<tr><td style="padding:0 0 14px 0;font-size:16px;line-height:1.6;color:#111111;">Salut,</td></tr>`,
      `<tr><td style="padding:0 0 14px 0;font-size:16px;line-height:1.6;color:#111111;">${escapeHtml(copy.intro)}</td></tr>`,
      `<tr><td style="padding:0 0 24px 0;font-size:16px;line-height:1.6;color:#111111;">${escapeHtml(copy.body)}</td></tr>`,
      `<tr><td align="center" style="padding:4px 0 16px 0;"><a href="${BF_REVIEW_URL}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background-color:#FD4005;color:#ffffff;font-size:16px;font-weight:700;text-decoration:none;padding:14px 28px;border-radius:6px;">Poster mon avis sur Unlok</a></td></tr>`,
      `<tr><td align="center" style="padding:0 0 24px 0;font-size:14px;line-height:1.5;"><a href="${BF_REVIEW_URL}" target="_blank" rel="noopener noreferrer" style="color:#FD4005;font-weight:700;text-decoration:underline;">Accéder à la page d'avis sur unlokbasketball.com</a></td></tr>`,
      `<tr><td style="padding:0 0 14px 0;font-size:16px;line-height:1.6;color:#111111;">Merci d'avance et bonne séance,</td></tr>`,
      closing.htmlRows,
      `</table></td></tr></table></body></html>`,
    ].join("");
    return { subject: template.subject, text: closing.text, html };
  }

  const offerHref = escapeHtml(bfTargetUrl(segment));
  const assets = bfVisuals(segment, now);
  const banner = assets[0]!;
  const fiches = assets[1]!;
  const hasPrices = assets.length === 4;
  const pricesAsset = hasPrices ? assets[2] : undefined;
  const ctaAsset = assets[assets.length - 1]!;

  const imgBlock = (asset: BfVisualAsset, paddingBottom = 20) =>
    `<tr><td style="padding:0 0 ${paddingBottom}px 0;"><img src="${absoluteAssetUrl(asset.url)}" alt="${escapeHtml(asset.label)}" width="600" style="display:block;width:100%;max-width:600px;height:auto;border:0;border-radius:6px;" /></td></tr>`;

  // Pendant l'offre de Noël, l'image des tarifs (pack à 24,90 €) laisse la place au prix avec le code.
  const noelPrices = checkBookPromo("pack", NOEL_CODE, now).status === "valid"
    ? template.body.split("\n").filter((line) => /^(Book|Pack) .+ : /.test(line)).map(escapeHtml).join("<br />")
    : "";
  const priceBlock = pricesAsset && noelPrices
    ? `<tr><td style="padding:4px 0 20px 0;font-size:16px;line-height:1.6;font-weight:700;color:#111111;">${noelPrices}</td></tr>`
    : pricesAsset
    ? imgBlock(pricesAsset, 24)
    : copy.priceLine
      ? `<tr><td style="padding:4px 0 20px 0;font-size:16px;font-weight:700;color:#111111;">${escapeHtml(copy.priceLine)}</td></tr>`
      : "";

  const html = [
    `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width,initial-scale=1.0" /></head>`,
    `<body style="margin:0;padding:0;background-color:#ffffff;font-family:Arial,Helvetica,sans-serif;color:#111111;">`,
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#ffffff;">`,
    `<tr><td align="center" style="padding:20px 12px;">`,
    `<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;border-collapse:collapse;">`,
    imgBlock(banner, 24),
    `<tr><td style="padding:0 0 14px 0;font-size:16px;line-height:1.6;color:#111111;">Salut,</td></tr>`,
    `<tr><td style="padding:0 0 14px 0;font-size:16px;line-height:1.6;color:#111111;">${escapeHtml(copy.intro)}</td></tr>`,
    `<tr><td style="padding:0 0 20px 0;font-size:16px;line-height:1.6;color:#111111;">${escapeHtml(copy.body)}</td></tr>`,
    imgBlock(fiches, 20),
    priceBlock,
    `<tr><td align="center" style="padding:4px 0 12px 0;"><a href="${offerHref}" target="_blank" rel="noopener noreferrer" style="display:inline-block;text-decoration:none;"><img src="${absoluteAssetUrl(ctaAsset.url)}" alt="${escapeHtml(ctaAsset.label)}" width="280" style="display:block;width:100%;max-width:280px;height:auto;border:0;" /></a></td></tr>`,
    `<tr><td align="center" style="padding:0 0 24px 0;font-size:14px;line-height:1.5;"><a href="${offerHref}" target="_blank" rel="noopener noreferrer" style="color:#FD4005;font-weight:700;text-decoration:underline;">Voir les books sur unlokbasketball.com</a></td></tr>`,
    `<tr><td style="padding:0 0 14px 0;font-size:16px;line-height:1.6;color:#111111;">Une question ? Réponds simplement à ce mail, je lis tout.</td></tr>`,
    closing.htmlRows,
    `</table></td></tr></table></body></html>`,
  ].join("");

  return { subject: template.subject, text: closing.text, html };
}

function utf8ToBase64(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function wrapBase64(b64: string): string {
  return b64.match(/.{1,76}/g)?.join("\r\n") ?? "";
}

function encodeHeader(value: string): string {
  return /^[\x20-\x7E]*$/.test(value) ? value : `=?UTF-8?B?${utf8ToBase64(value)}?=`;
}

export function createGmailRawMessage(params: { to: string; subject: string; text: string; html: string; unsubscribeUrl?: string }): string {
  if (params.unsubscribeUrl && !/^https:\/\/[\x21-\x7E]+$/.test(params.unsubscribeUrl)) throw new Error("unsubscribeUrl");
  const boundary = `unlok_${crypto.randomUUID().replaceAll("-", "")}`;
  const mime = [
    `To: ${params.to}`,
    `Subject: ${encodeHeader(params.subject)}`,
    ...(params.unsubscribeUrl
      ? [`List-Unsubscribe: <${params.unsubscribeUrl}>`, "List-Unsubscribe-Post: List-Unsubscribe=One-Click"]
      : []),
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    "",
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    wrapBase64(utf8ToBase64(params.text)),
    "",
    `--${boundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    wrapBase64(utf8ToBase64(params.html)),
    "",
    `--${boundary}--`,
    "",
  ].join("\r\n");

  return utf8ToBase64(mime).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}