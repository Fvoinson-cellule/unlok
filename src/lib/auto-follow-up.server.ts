import { AUTO_HOUR, parisHour, planAutoFollowUps, segmentCampaign } from "./auto-follow-up";
import { BF_TEST_RECIPIENT, bfTemplate } from "./bf-follow-up";
import { createGmailRawMessage, escapeHtml } from "./bf-follow-up-email";
import { claimSend, readAutomation, readSends, releaseSend } from "./follow-up-log.server";
import { NOEL_CAMPAIGN } from "./noel-email";

/** Un passage : au plus 20 emails. Le déclencheur repasse toutes les 5 minutes entre 8h et 9h, heure de Paris. */
export async function runAutoFollowUps(now = new Date()): Promise<{ status: "paused" | "outside" | "done"; sent: number; failed: number }> {
  if (parisHour(now) !== AUTO_HOUR) return { status: "outside", sent: 0, failed: 0 };
  if ((await readAutomation()).paused) return { status: "paused", sent: 0, failed: 0 };

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: customers, error } = await supabaseAdmin.from("customers").select("*").order("created_at", { ascending: false }).limit(5000);
  if (error || !customers) throw new Error("Lecture impossible");
  const { createUnsubscribeToken, isEmailUnsubscribed, readUnsubscribedEmails } = await import("./unsubscribe.server");
  const { getGmailSignature, sendGmailMessage } = await import("./gmail.server");
  const { runBfSegmentSend } = await import("./bf-follow-up-send.server");
  const { markSegmentSent } = await import("./follow-up-mark.server");
  const plan = planAutoFollowUps(customers, await readUnsubscribedEmails(), await readSends(NOEL_CAMPAIGN), now);

  const lines: string[] = [];
  let sent = 0;
  let failed = 0;
  for (const batch of plan) {
    const campaign = segmentCampaign(batch.segment);
    const result = await runBfSegmentSend(
      { segment: batch.segment, selectedIds: batch.ids, customers, now },
      {
        loadUnsubscribed: readUnsubscribedEmails,
        isUnsubscribed: isEmailUnsubscribed,
        tokenFor: (email) => createUnsubscribeToken(email),
        getSignature: () => getGmailSignature(),
        send: sendGmailMessage,
        claim: (email) => claimSend(campaign, email),
        release: (email) => releaseSend(campaign, email),
      },
    );
    await markSegmentSent(customers, batch.segment, [...result.sent, ...(result.already ?? [])]);
    sent += result.sent.length;
    failed += result.failed;
    if (result.sent.length || result.failed) {
      lines.push(`${bfTemplate(batch.segment, now).label} : ${result.sent.length} envoyé(s)${result.failed ? `, ${result.failed} en échec` : ""}`);
    }
    if (result.blocked) break;
  }

  if (lines.length) {
    const paragraphs = ["Relances automatiques du matin", ...lines, "Pour mettre en pause : https://unlokbasketball.com/admin?tab=relance"];
    try {
      await sendGmailMessage(
        createGmailRawMessage({
          to: BF_TEST_RECIPIENT,
          subject: `Relances Unlok : ${sent} envoyée(s)`,
          text: paragraphs.join("\n\n"),
          html: `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.6;color:#111111;">${paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join("")}</div>`,
        }),
      );
    } catch (err) {
      console.error("Follow up summary error:", err instanceof Error ? err.message : err);
    }
  }
  return { status: "done", sent, failed };
}
