import { getBfFollowUpGroups, type BfCustomer, type BfSegmentId } from "./bf-follow-up";
import { buildBfFollowUpEmail, createGmailRawMessage } from "./bf-follow-up-email";
import { oneClickUnsubscribeUrl, personalUnsubscribeUrl } from "./unsubscribe";

export class UnsubscribeReadError extends Error {
  constructor() {
    super("Lecture des désinscriptions impossible");
    this.name = "UnsubscribeReadError";
  }
}

/** Refus explicite de Gmail ou de Brevo : l'email n'est certainement pas parti. */
export function isGmailRefusal(err: unknown): boolean {
  return err instanceof Error && /^Échec (Gmail \[\d+\]|Brevo \[4\d\d\])/.test(err.message);
}

export type BfSendDeps = {
  /** Liste complète des désinscrits. Doit lever une erreur si la lecture échoue. */
  loadUnsubscribed: () => Promise<Set<string>>;
  /** Vérification unitaire juste avant chaque envoi. Doit lever une erreur si la lecture échoue. */
  isUnsubscribed: (email: string) => Promise<boolean>;
  tokenFor: (email: string) => Promise<string>;
  getSignature: () => Promise<string | null>;
  send: (raw: string) => Promise<unknown>;
  /** Envoi direct (Brevo) : remplace send quand il est fourni. */
  deliver?: (email: string, token: string) => Promise<unknown>;
  /** Réserve l'envoi avant de l'effectuer. false : cette adresse a déjà été servie. */
  claim?: (email: string) => Promise<boolean>;
  /** Libère la réservation quand Gmail a clairement refusé l'envoi. */
  release?: (email: string) => Promise<void>;
};

/** Message complet d'une relance pour un destinataire, avec son lien personnel et les en têtes de désinscription. */
export function buildBfRecipientMessage(params: { segment: BfSegmentId; to: string; token: string; signatureHtml?: string | null; now?: Date; subjectPrefix?: string }): string {
  const { subject, text, html } = buildBfFollowUpEmail(params.segment, params.signatureHtml, params.now ?? new Date(), personalUnsubscribeUrl(params.token));
  return createGmailRawMessage({
    to: params.to,
    subject: `${params.subjectPrefix ?? ""}${subject}`,
    text,
    html,
    unsubscribeUrl: oneClickUnsubscribeUrl(params.token),
  });
}

/**
 * Envoie une relance aux contacts encore éligibles.
 * Sans lecture fiable des désinscriptions, rien ne part : erreur avant le premier envoi,
 * ou arrêt immédiat (blocked) si la vérification échoue en cours de route.
 */
export async function runBfSegmentSend(params: { segment: BfSegmentId; selectedIds: string[]; customers: BfCustomer[]; now?: Date }, deps: BfSendDeps): Promise<{ sent: string[]; failed: number; skipped: number; blocked: boolean; already?: string[] }> {
  const now = params.now ?? new Date();
  let unsubscribed: Set<string>;
  try {
    unsubscribed = await deps.loadUnsubscribed();
  } catch {
    throw new UnsubscribeReadError();
  }

  const group = getBfFollowUpGroups(params.customers, now, unsubscribed).find((g) => g.id === params.segment);
  if (!group || !group.emails.length) return { sent: [], failed: 0, skipped: 0, blocked: false };
  const selected = new Set(params.selectedIds);
  const eligible = new Set(
    params.customers.filter((c) => selected.has(c.id) && group.ids.includes(c.id)).map((c) => c.email.trim().toLowerCase()),
  );
  const recipients = group.emails.filter((email) => eligible.has(email));
  if (!recipients.length) return { sent: [], failed: 0, skipped: 0, blocked: false };

  const signatureHtml = await deps.getSignature();
  const sent: string[] = [];
  let failed = 0;
  let skipped = 0;
  const already: string[] = [];
  for (let index = 0; index < recipients.length; index += 1) {
    const email = recipients[index]!;
    let stop: boolean;
    try {
      stop = await deps.isUnsubscribed(email);
    } catch {
      return { sent, failed: failed + (recipients.length - index), skipped, blocked: true };
    }
    if (stop) {
      skipped += 1;
      continue;
    }
    try {
      if (deps.claim && !(await deps.claim(email))) {
        already.push(email);
        continue;
      }
      const token = await deps.tokenFor(email);
      if (deps.deliver) await deps.deliver(email, token);
      else await deps.send(buildBfRecipientMessage({ segment: params.segment, to: email, token, signatureHtml, now }));
      sent.push(email);
    } catch (err) {
      console.error("BF follow up send error:", err instanceof Error ? err.message : err);
      // Sans refus clair de Gmail, l'email est peut être parti : on garde la réservation.
      if (isGmailRefusal(err)) await deps.release?.(email);
      failed += 1;
    }
  }
  return { sent, failed, skipped, blocked: false, ...(already.length ? { already } : {}) };
}
