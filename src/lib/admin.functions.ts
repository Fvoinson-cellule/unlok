import { createServerFn } from "@tanstack/react-start";
import { BF_TEST_RECIPIENT, getBfMarkIds, getFollowUpColumn, isBfSegmentId, type BfSegmentId } from "./bf-follow-up";

function check(code: unknown) {
  const expected = process.env["ADMIN_CODE"];
  if (!expected || typeof code !== "string" || code !== expected) throw new Error("Code incorrect");
}

export const getAdminData = createServerFn({ method: "POST" })
  .inputValidator((d: { code: string }) => d)
  .handler(async ({ data }) => {
    check(data.code);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [c, r] = await Promise.all([
      supabaseAdmin.from("customers").select("*").order("created_at", { ascending: false }).limit(5000),
      supabaseAdmin.from("reviews").select("*").order("created_at", { ascending: false }).limit(500),
    ]);
    // null = lecture impossible : l'admin bloque alors les relances au lieu de risquer un envoi à un désinscrit.
    let unsubscribed: string[] | null = null;
    try {
      const { readUnsubscribedEmails } = await import("./unsubscribe.server");
      unsubscribed = [...(await readUnsubscribedEmails())];
    } catch (err) {
      console.error("Unsubscribes read failed:", err);
    }
    return { customers: c.data ?? [], reviews: r.data ?? [], unsubscribed };
  });

export const moderateReview = createServerFn({ method: "POST" })
  .inputValidator((d: { code: string; id: string; action: "approve" | "hide" | "delete" }) => {
    if (!/^[0-9a-f-]{36}$/i.test(d.id)) throw new Error("id");
    return d;
  })
  .handler(async ({ data }) => {
    check(data.code);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const q = supabaseAdmin.from("reviews");
    const { error } = data.action === "delete"
      ? await q.delete().eq("id", data.id)
      : await q.update({ approved: data.action === "approve" }).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteCustomers = createServerFn({ method: "POST" })
  .inputValidator((d: { code: string; ids: string[] }) => {
    if (!Array.isArray(d.ids) || d.ids.length > 1000 || !d.ids.every((i) => /^[0-9a-f-]{36}$/i.test(i))) throw new Error("ids");
    return d;
  })
  .handler(async ({ data }) => {
    check(data.code);
    if (!data.ids.length) return { ok: true };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("customers").delete().in("id", data.ids);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const markCustomerFollowedUp = createServerFn({ method: "POST" })
  .inputValidator((d: { code: string; id: string }) => {
    if (!/^[0-9a-f-]{36}$/i.test(d.id)) throw new Error("id");
    return d;
  })
  .handler(async ({ data }) => {
    check(data.code);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("customers")
      .update({ followed_up_at: new Date().toISOString() })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const markBfFollowedUp = createServerFn({ method: "POST" })
  .inputValidator((d: { code: string; segment: BfSegmentId; ids: string[] }) => {
    if (!isBfSegmentId(d.segment) || !Array.isArray(d.ids) || d.ids.length > 5000 || !d.ids.every((id) => /^[0-9a-f-]{36}$/i.test(id))) throw new Error("ids");
    return d;
  })
  .handler(async ({ data }) => {
    check(data.code);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: customers, error: readError } = await supabaseAdmin.from("customers").select("*").order("created_at", { ascending: false }).limit(5000);
    if (readError) throw new Error("Lecture impossible");
    const { readUnsubscribedEmails } = await import("./unsubscribe.server");
    const unsubscribed = await readUnsubscribedEmails();
    const ids = getBfMarkIds(customers ?? [], data.segment, data.ids, new Date(), unsubscribed);
    if (!ids.length) return { ok: true, count: 0 };
    const column = getFollowUpColumn(data.segment);
    const now = new Date().toISOString();
    const patch =
      column === "followed_up_step2_at"
        ? { followed_up_step2_at: now }
        : column === "followed_up_review_at"
          ? { followed_up_review_at: now }
          : { followed_up_bf_at: now };
    const { error, count } = await supabaseAdmin.from("customers")
      .update(patch, { count: "exact" })
      .in("id", ids).is(column, null);
    if (error) throw new Error("Enregistrement impossible");
    return { ok: true, count: count ?? 0 };
  });

export const sendBfFollowUpSegment = createServerFn({ method: "POST" })
  .inputValidator((d: { code: string; segment: BfSegmentId; ids: string[] }) => {
    if (!isBfSegmentId(d.segment) || !Array.isArray(d.ids) || d.ids.length > 5000 || !d.ids.every((id) => /^[0-9a-f-]{36}$/i.test(id))) throw new Error("ids");
    return d;
  })
  .handler(async ({ data }) => {
    check(data.code);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: customers, error: readError } = await supabaseAdmin
      .from("customers")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(5000);
    if (readError) throw new Error("Lecture impossible");

    const rows = customers ?? [];
    const { getGmailSignature, sendGmailMessage } = await import("./gmail.server");
    const { createUnsubscribeToken, isEmailUnsubscribed, readUnsubscribedEmails } = await import("./unsubscribe.server");
    const { runBfSegmentSend, UnsubscribeReadError } = await import("./bf-follow-up-send.server");
    const { claimSend, releaseSend } = await import("./follow-up-log.server");
    const { segmentCampaign } = await import("./auto-follow-up");
    let result: Awaited<ReturnType<typeof runBfSegmentSend>>;
    try {
      result = await runBfSegmentSend(
        { segment: data.segment, selectedIds: data.ids, customers: rows },
        {
          loadUnsubscribed: readUnsubscribedEmails,
          isUnsubscribed: isEmailUnsubscribed,
          tokenFor: (email) => createUnsubscribeToken(email),
          getSignature: () => getGmailSignature(),
          send: sendGmailMessage,
          claim: (email) => claimSend(segmentCampaign(data.segment), email),
          release: (email) => releaseSend(segmentCampaign(data.segment), email),
        },
      );
    } catch (err) {
      // Sans la liste des désinscrits, aucun email ne part.
      if (err instanceof UnsubscribeReadError) return { ok: false as const, sent: 0, failed: 0, skipped: 0, blocked: true };
      throw err;
    }
    const { markSegmentSent } = await import("./follow-up-mark.server");
    await markSegmentSent(rows, data.segment, [...result.sent, ...(result.already ?? [])]);

    return { ok: true as const, sent: result.sent.length, failed: result.failed, skipped: result.skipped, blocked: result.blocked };
  });

export const sendBfFollowUpTest = createServerFn({ method: "POST" })
  .inputValidator((d: { code: string; segment: BfSegmentId }) => {
    if (!isBfSegmentId(d.segment)) throw new Error("segment");
    return d;
  })
  .handler(async ({ data }) => {
    check(data.code);
    const { getGmailSignature, sendGmailMessage } = await import("./gmail.server");
    const { createUnsubscribeToken } = await import("./unsubscribe.server");
    const { buildBfRecipientMessage } = await import("./bf-follow-up-send.server");
    const raw = buildBfRecipientMessage({
      segment: data.segment,
      to: BF_TEST_RECIPIENT,
      token: await createUnsubscribeToken(BF_TEST_RECIPIENT),
      signatureHtml: await getGmailSignature(),
      subjectPrefix: "Test · ",
    });
    await sendGmailMessage(raw);
    return { ok: true, to: BF_TEST_RECIPIENT };
  });

/** Contexte commun de l'email de Noël : destinataires restants et envois déjà faits. */
async function loadNoel() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: customers, error } = await supabaseAdmin.from("customers").select("*").order("created_at", { ascending: false }).limit(5000);
  if (error || !customers) throw new Error("Lecture impossible");
  const { readUnsubscribedEmails } = await import("./unsubscribe.server");
  const { readSends } = await import("./follow-up-log.server");
  const { NOEL_CAMPAIGN, getNoelRecipients } = await import("./noel-email");
  const sends = await readSends(NOEL_CAMPAIGN);
  return { sent: sends.size, recipients: getNoelRecipients(customers, await readUnsubscribedEmails(), new Set(sends.keys())) };
}

export const getFollowUpAutomation = createServerFn({ method: "POST" })
  .inputValidator((d: { code: string }) => d)
  .handler(async ({ data }) => {
    check(data.code);
    const { readAutomation } = await import("./follow-up-log.server");
    const { isNoelWindow } = await import("./noel-email");
    const [{ paused }, noel] = await Promise.all([readAutomation(), loadNoel()]);
    return { paused, noel: { open: isNoelWindow(new Date()), sent: noel.sent, remaining: noel.recipients.length } };
  });

export const setFollowUpsPaused = createServerFn({ method: "POST" })
  .inputValidator((d: { code: string; paused: boolean }) => {
    if (typeof d.paused !== "boolean") throw new Error("paused");
    return d;
  })
  .handler(async ({ data }) => {
    check(data.code);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("follow_up_settings").update({ paused: data.paused }).eq("id", 1);
    if (error) throw new Error("Enregistrement impossible");
    return { ok: true };
  });

export const sendNoelTest = createServerFn({ method: "POST" })
  .inputValidator((d: { code: string }) => d)
  .handler(async ({ data }) => {
    check(data.code);
    const { getGmailSignature, sendGmailMessage } = await import("./gmail.server");
    const { createUnsubscribeToken } = await import("./unsubscribe.server");
    const { buildNoelMessage } = await import("./noel-email");
    await sendGmailMessage(buildNoelMessage({
      to: BF_TEST_RECIPIENT,
      token: await createUnsubscribeToken(BF_TEST_RECIPIENT),
      signatureHtml: await getGmailSignature(),
      subjectPrefix: "Test · ",
    }));
    return { ok: true, to: BF_TEST_RECIPIENT };
  });

/** Un lot de 15 : la page rappelle cette fonction jusqu'à la fin. Reprise possible sans doublon. */
export const sendNoelBatch = createServerFn({ method: "POST" })
  .inputValidator((d: { code: string }) => d)
  .handler(async ({ data }) => {
    check(data.code);
    const { NOEL_CAMPAIGN, buildNoelMessage, isNoelWindow } = await import("./noel-email");
    if (!isNoelWindow(new Date())) return { sent: 0, remaining: 0, stopped: true };
    const { recipients } = await loadNoel();
    const { getGmailSignature, sendGmailMessage } = await import("./gmail.server");
    const { createUnsubscribeToken, isEmailUnsubscribed } = await import("./unsubscribe.server");
    const { claimSend, releaseSend } = await import("./follow-up-log.server");
    const { isGmailRefusal } = await import("./bf-follow-up-send.server");
    const signatureHtml = await getGmailSignature();
    const lot = recipients.slice(0, 15);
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
  });
