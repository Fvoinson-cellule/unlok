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
    // null = lecture impossible : l'accueil le signale, sans bloquer le reste.
    let noelSends: [string, string][] = [];
    let paused: boolean | null = null;
    try {
      const { readAutomation, readSends } = await import("./follow-up-log.server");
      const { NOEL_CAMPAIGN } = await import("./noel-email");
      const [automation, sends] = await Promise.all([readAutomation(), readSends(NOEL_CAMPAIGN)]);
      paused = automation.paused;
      noelSends = [...sends];
    } catch (err) {
      console.error("Follow up state read failed:", err);
    }
    return { customers: c.data ?? [], reviews: r.data ?? [], unsubscribed, noelSends, paused };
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

export const getFollowUpAutomation = createServerFn({ method: "POST" })
  .inputValidator((d: { code: string }) => d)
  .handler(async ({ data }) => {
    check(data.code);
    const { readAutomation } = await import("./follow-up-log.server");
    const { isNoelWindow } = await import("./noel-email");
    const { loadNoel } = await import("./noel-send.server");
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
    const { runNoelTest } = await import("./noel-send.server");
    return runNoelTest();
  });

/** Un lot de 15 : la page rappelle cette fonction jusqu'à la fin. */
export const sendNoelBatch = createServerFn({ method: "POST" })
  .inputValidator((d: { code: string }) => d)
  .handler(async ({ data }) => {
    check(data.code);
    const { runNoelBatch } = await import("./noel-send.server");
    return runNoelBatch();
  });
