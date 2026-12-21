import { BF_TEST_RECIPIENT } from "./bf-follow-up";
import { isGmailRefusal } from "./bf-follow-up-send.server";
import { claimSend, clearNoelRequest, readAutomation, readSends, releaseSend } from "./follow-up-log.server";
import { NOEL_CAMPAIGN, buildNoelMessage, getNoelRecipients, isNoelWindow } from "./noel-email";

export const NOEL_BATCH = 15;

/** Destinataires restants et nombre d'envois déjà faits. */
export async function loadNoel(): Promise<{ sent: number; recipients: string[] }> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: customers, error } = await supabaseAdmin.from("customers").select("*").order("created_at", { ascending: false }).limit(5000);
  if (error || !customers) throw new Error("Lecture impossible");
  const { readUnsubscribedEmails } = await import("./unsubscribe.server");
  const sends = await readSends(NOEL_CAMPAIGN);
  return { sent: sends.size, recipients: getNoelRecipients(customers, await readUnsubscribedEmails(), new Set(sends.keys())) };
}

/** Un seul email, à l'adresse de test de Florian. */
export async function runNoelTest(): Promise<{ ok: true; to: string }> {
  const { getGmailSignature, sendGmailMessage } = await import("./gmail.server");
  const { createUnsubscribeToken } = await import("./unsubscribe.server");
  await sendGmailMessage(
    buildNoelMessage({
      to: BF_TEST_RECIPIENT,
      token: await createUnsubscribeToken(BF_TEST_RECIPIENT),
      signatureHtml: await getGmailSignature(),
      subjectPrefix: "Test · ",
    }),
  );
  return { ok: true, to: BF_TEST_RECIPIENT };
}

/** Un lot de 15, à rappeler jusqu'à la fin. Reprise possible sans doublon. */
export async function runNoelBatch(now = new Date()): Promise<{ sent: number; remaining: number; stopped: boolean }> {
  if (!isNoelWindow(now)) return { sent: 0, remaining: 0, stopped: true };
  const { recipients } = await loadNoel();
  const { getGmailSignature, sendGmailMessage } = await import("./gmail.server");
  const { createUnsubscribeToken, isEmailUnsubscribed } = await import("./unsubscribe.server");
  const signatureHtml = await getGmailSignature();
  const lot = recipients.slice(0, NOEL_BATCH);
  let sent = 0;
  for (const email of lot) {
    if (await isEmailUnsubscribed(email)) continue;
    if (!(await claimSend(NOEL_CAMPAIGN, email))) continue;
    try {
      await sendGmailMessage(buildNoelMessage({ to: email, token: await createUnsubscribeToken(email), signatureHtml }));
      sent += 1;
    } catch (err) {
      console.error("Noel send error:", err instanceof Error ? err.message : err);
      // Sans refus clair de Gmail, l'email est peut être parti : on garde la réservation.
      if (isGmailRefusal(err)) await releaseSend(NOEL_CAMPAIGN, email);
      return { sent, remaining: recipients.length - sent, stopped: true };
    }
  }
  return { sent, remaining: recipients.length - lot.length, stopped: false };
}

/**
 * Passage du déclencheur de Noël. Sans demande écrite dans follow_up_settings, rien ne part.
 * "test" : un seul email à Florian. "envoi" : un lot par passage, jusqu'au dernier coach ou au premier refus.
 */
export async function runNoelRequest(now = new Date()): Promise<{ status: "idle" | "test" | "envoi"; sent: number; remaining?: number; stopped?: boolean }> {
  if (!isNoelWindow(now)) return { status: "idle", sent: 0 };
  const { noel_request: request } = await readAutomation();
  if (request === "test") {
    if (!(await clearNoelRequest("test"))) return { status: "idle", sent: 0 };
    await runNoelTest();
    return { status: "test", sent: 1 };
  }
  if (request === "envoi") {
    const result = await runNoelBatch(now);
    if (result.stopped || !result.remaining) await clearNoelRequest("envoi");
    return { status: "envoi", ...result };
  }
  return { status: "idle", sent: 0 };
}
