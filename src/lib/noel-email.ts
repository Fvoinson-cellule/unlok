// Email spécial Noël 2026 : le pack à 19,90 € avec NOEL26, puis prix normal dès le 25/12. Envoyé une seule fois par adresse.
import fichesRamp from "@/assets/Fiches-RAMP.jpg.asset.json";
import fichesTir from "@/assets/Fiches-Tir.jpg.asset.json";
import type { BfCustomer } from "./bf-follow-up";
import { BF_EMAIL_ORIGIN, buildClosing, createGmailRawMessage, escapeHtml } from "./bf-follow-up-email";
import { NOEL_CODE, NOEL_ENDS_AT, NOEL_STARTS_AT } from "./pricing";
import { UNSUBSCRIBE_ACTION, UNSUBSCRIBE_QUESTION, oneClickUnsubscribeUrl, personalUnsubscribeUrl, unsubscribeTextLine } from "./unsubscribe";

export const NOEL_CAMPAIGN = "noel-2026";
export const NOEL_SUBJECT = "Pour ta reprise de janvier";
export const NOEL_URL = "https://unlokbasketball.com/coach?book=tir&src=autre#pack";
export const NOEL_PARAGRAPHS = [
  "Salut,",
  "Tu as téléchargé un extrait de mes books. J'ai une bonne nouvelle : le pack Tir + RAMP passe de 24,90 € à 19,90 €.",
  "Dedans, tu as 40 exercices de tir et 40 échauffements, prêts à poser en séance. De quoi préparer ta reprise de janvier tranquillement.",
  `Tu peux déjà l'avoir à ce prix avec le code ${NOEL_CODE}, à entrer au moment de payer. À partir du 25 décembre, ce sera le prix normal, sans code.`,
] as const;
export const NOEL_QUESTION = "Une question ? Réponds simplement à ce mail, je lis tout.";
export const NOEL_WISHES = "Passe de bonnes fêtes.";

export function isNoelWindow(now: Date): boolean {
  return now >= NOEL_STARTS_AT && now < NOEL_ENDS_AT;
}

/** Accord pour recevoir des emails, enregistré avec sa date à la demande d'un extrait. */
export function hasEmailConsent(detail: string | null | undefined): boolean {
  return /Consentement emails[^·]*: oui/i.test(detail ?? "");
}

/** Contacts qui ont accepté les emails, sans aucun achat, non désinscrits et pas encore servis. */
export function getNoelRecipients(customers: BfCustomer[], unsubscribed: ReadonlySet<string>, alreadySent: ReadonlySet<string>): string[] {
  const buyers = new Set<string>();
  const consenting = new Set<string>();
  for (const customer of customers) {
    const email = customer.email.trim().toLowerCase();
    if (!email) continue;
    if (customer.amount_cents != null) buyers.add(email);
    if (hasEmailConsent(customer.detail)) consenting.add(email);
  }
  return [...consenting].filter((email) => !buyers.has(email) && !unsubscribed.has(email) && !alreadySent.has(email)).sort();
}

export function buildNoelEmail(signatureHtml: string | null | undefined, unsubscribeUrl: string): { subject: string; text: string; html: string } {
  const closing = buildClosing([...NOEL_PARAGRAPHS, `Voir le pack : ${NOEL_URL}`, NOEL_QUESTION, NOEL_WISHES, "Sportivement,"].join("\n\n"), signatureHtml);
  const href = escapeHtml(NOEL_URL);
  const row = (text: string) => `<tr><td style="padding:0 0 16px 0;font-size:16px;line-height:1.6;color:#111111;">${escapeHtml(text).replace(NOEL_CODE, `<strong>${NOEL_CODE}</strong>`)}</td></tr>`;
  const image = (url: string, alt: string) => `<tr><td style="padding:4px 0 16px 0;"><img src="${BF_EMAIL_ORIGIN}${url}" alt="${alt}" width="600" style="display:block;width:100%;max-width:600px;height:auto;border:0;border-radius:6px;" /></td></tr>`;
  const html = [
    `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width,initial-scale=1.0" /></head>`,
    `<body style="margin:0;padding:0;background-color:#ffffff;font-family:Arial,Helvetica,sans-serif;color:#111111;">`,
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#ffffff;"><tr><td align="center" style="padding:20px 12px;">`,
    `<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;border-collapse:collapse;">`,
    ...NOEL_PARAGRAPHS.slice(0, 3).map(row),
    image(fichesTir.url, "Fiches du Book Tir"),
    image(fichesRamp.url, "Fiches du Book RAMP"),
    row(NOEL_PARAGRAPHS[3]),
    `<tr><td align="center" style="padding:8px 0 28px 0;"><a href="${href}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background-color:#FD4005;color:#ffffff;font-size:16px;font-weight:700;text-decoration:none;padding:14px 28px;border-radius:6px;">Voir le pack</a></td></tr>`,
    row(NOEL_QUESTION),
    row(NOEL_WISHES),
    closing.htmlRows,
    `<tr><td style="padding:28px 0 0 0;font-size:12px;line-height:1.5;color:#666666;">${escapeHtml(UNSUBSCRIBE_QUESTION)} <a href="${escapeHtml(unsubscribeUrl)}" target="_blank" rel="noopener noreferrer" style="color:#666666;text-decoration:underline;">${escapeHtml(UNSUBSCRIBE_ACTION)}</a></td></tr>`,
    `</table></td></tr></table></body></html>`,
  ].join("");
  return { subject: NOEL_SUBJECT, text: `${closing.text}\n\n${unsubscribeTextLine(unsubscribeUrl)}`, html };
}

export function buildNoelMessage(params: { to: string; token: string; signatureHtml?: string | null; subjectPrefix?: string }): string {
  const email = buildNoelEmail(params.signatureHtml, personalUnsubscribeUrl(params.token));
  return createGmailRawMessage({ ...email, to: params.to, subject: `${params.subjectPrefix ?? ""}${email.subject}`, unsubscribeUrl: oneClickUnsubscribeUrl(params.token) });
}
