// Désinscription des emails de relance : constantes et helpers sûrs côté navigateur.
export const UNSUBSCRIBE_PAGE_URL = "https://unlokbasketball.com/desinscription";
export const UNSUBSCRIBE_ONE_CLICK_URL = "https://unlokbasketball.com/api/public/unsubscribe";
export const UNSUBSCRIBE_QUESTION = "Tu ne veux plus recevoir ces emails ?";
export const UNSUBSCRIBE_ACTION = "Me désinscrire";

export function normalizeEmail(value: string): string {
  return value.replace(/\s+/g, "").toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return email.length >= 5 && email.length <= 254 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
}

/** Ligne de désinscription ajoutée en bas d'un email en texte brut. */
export function unsubscribeTextLine(url: string): string {
  return `${UNSUBSCRIBE_QUESTION} ${UNSUBSCRIBE_ACTION} : ${url}`;
}

/** Texte d'un envoi manuel en Cci : le lien personnel est impossible, on donne le lien général. */
export function withGeneralUnsubscribe(body: string): string {
  return `${body.replace(/\s+$/, "")}\n\n${unsubscribeTextLine(UNSUBSCRIBE_PAGE_URL)}`;
}

export function personalUnsubscribeUrl(token: string): string {
  return `${UNSUBSCRIBE_PAGE_URL}?t=${encodeURIComponent(token)}`;
}

export function oneClickUnsubscribeUrl(token: string): string {
  return `${UNSUBSCRIBE_ONE_CLICK_URL}?t=${encodeURIComponent(token)}`;
}
