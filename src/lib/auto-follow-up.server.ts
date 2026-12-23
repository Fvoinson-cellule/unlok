import { AUTO_BATCH, AUTO_HOUR, parisHour, planAutoFollowUps, segmentCampaign } from "./auto-follow-up";
import { BF_TEST_RECIPIENT, bfTemplate } from "./bf-follow-up";
import { buildBfFollowUpEmail, createGmailRawMessage, escapeHtml } from "./bf-follow-up-email";
import { claimSend, readAutomation, readSends, releaseSend } from "./follow-up-log.server";
import { NOEL_CAMPAIGN } from "./noel-email";
import { TUNNEL_BY_SEGMENT, buildTunnelEmail } from "./tunnel-email";
import { planTunnelExtras } from "./tunnel-plan";
import { oneClickUnsubscribeUrl, personalUnsubscribeUrl } from "./unsubscribe";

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
  const { isBrevoReady, sendBrevoEmail, sendOnce } = await import("./brevo.server");
  const brevo = isBrevoReady();
  const unsubscribed = await readUnsubscribedEmails();
  const plan = planAutoFollowUps(customers, unsubscribed, await readSends(NOEL_CAMPAIGN), now);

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
        ...(brevo
          ? {
              deliver: (email: string, token: string) => {
                const id = TUNNEL_BY_SEGMENT[batch.segment];
                const link = personalUnsubscribeUrl(token);
                const message = id ? buildTunnelEmail(id, { unsubscribeUrl: link }) : buildBfFollowUpEmail(batch.segment, null, now, link);
                return sendBrevoEmail({ ...message, to: email, tag: id ?? campaign, unsubscribeUrl: oneClickUnsubscribeUrl(token) });
              },
            }
          : {}),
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

  // Dernier email aux prospects et invitation Playbook aux acheteurs : seulement par Brevo.
  if (brevo) {
    const [dernier, playbook] = await Promise.all([readSends("tunnel-dernier"), readSends("tunnel-playbook")]);
    const extras = planTunnelExtras(customers, unsubscribed, { dernier: new Set(dernier.keys()), playbook: new Set(playbook.keys()) }, now);
    for (const id of ["dernier", "playbook"] as const) {
      let count = 0;
      for (const email of extras[id].slice(0, AUTO_BATCH)) {
        if (await isEmailUnsubscribed(email)) continue;
        const token = await createUnsubscribeToken(email);
        const message = buildTunnelEmail(id, { unsubscribeUrl: personalUnsubscribeUrl(token) });
        if (await sendOnce(`tunnel-${id}`, { ...message, to: email, tag: id, unsubscribeUrl: oneClickUnsubscribeUrl(token) })) count += 1;
      }
      sent += count;
      if (count) lines.push(`${id === "dernier" ? "Dernier email" : "Invitation Playbook"} : ${count} envoyé(s)`);
    }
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
