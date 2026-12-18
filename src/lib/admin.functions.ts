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
        },
      );
    } catch (err) {
      // Sans la liste des désinscrits, aucun email ne part.
      if (err instanceof UnsubscribeReadError) return { ok: false as const, sent: 0, failed: 0, skipped: 0, blocked: true };
      throw err;
    }
    const sentEmails = new Set(result.sent);

    if (sentEmails.size) {
      const idsToMark = rows
        .filter((c) => sentEmails.has(c.email.trim().toLowerCase()))
        .map((c) => c.id);
      if (idsToMark.length) {
        const column = getFollowUpColumn(data.segment);
        const now = new Date().toISOString();
        const patch =
          column === "followed_up_step2_at"
            ? { followed_up_step2_at: now }
            : column === "followed_up_review_at"
              ? { followed_up_review_at: now }
              : { followed_up_bf_at: now };
        const { error: markError } = await supabaseAdmin
          .from("customers")
          .update(patch)
          .in("id", idsToMark)
          .is(column, null);
        if (markError) console.error("BF follow up mark error:", markError);
      }
    }

    return { ok: true as const, sent: sentEmails.size, failed: result.failed, skipped: result.skipped, blocked: result.blocked };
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
