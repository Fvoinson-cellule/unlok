import { createServerFn } from "@tanstack/react-start";
import { BF_TEST_RECIPIENT, getBfFollowUpGroups, getBfMarkIds, getFollowUpColumn, isBfSegmentId, type BfSegmentId } from "./bf-follow-up";
import { buildBfFollowUpEmail, createGmailRawMessage } from "./bf-follow-up-email";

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
    return { customers: c.data ?? [], reviews: r.data ?? [] };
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
    const ids = getBfMarkIds(customers ?? [], data.segment, data.ids);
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
    const group = getBfFollowUpGroups(rows).find((g) => g.id === data.segment);
    if (!group || !group.emails.length) return { ok: true, sent: 0, failed: 0 };

    const selected = new Set(data.ids);
    const eligibleEmails = new Set(
      rows
        .filter((c) => selected.has(c.id) && group.ids.includes(c.id))
        .map((c) => c.email.trim().toLowerCase()),
    );
    const recipients = group.emails.filter((email) => eligibleEmails.has(email));
    if (!recipients.length) return { ok: true, sent: 0, failed: 0 };

    const { getGmailSignature, sendGmailMessage } = await import("./gmail.server");
    const signatureHtml = await getGmailSignature();
    const { subject, text, html } = buildBfFollowUpEmail(data.segment, signatureHtml);

    const sentEmails = new Set<string>();
    let failed = 0;
    for (const email of recipients) {
      try {
        const raw = createGmailRawMessage({ to: email, subject, text, html });
        await sendGmailMessage(raw);
        sentEmails.add(email);
      } catch (err) {
        console.error(`BF follow up send error for ${email}:`, err);
        failed += 1;
      }
    }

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

    return { ok: true, sent: sentEmails.size, failed };
  });

export const sendBfFollowUpTest = createServerFn({ method: "POST" })
  .inputValidator((d: { code: string; segment: BfSegmentId }) => {
    if (!isBfSegmentId(d.segment)) throw new Error("segment");
    return d;
  })
  .handler(async ({ data }) => {
    check(data.code);
    const { getGmailSignature, sendGmailMessage } = await import("./gmail.server");
    const signatureHtml = await getGmailSignature();
    const { subject, text, html } = buildBfFollowUpEmail(data.segment, signatureHtml);
    const raw = createGmailRawMessage({
      to: BF_TEST_RECIPIENT,
      subject: `Test · ${subject}`,
      text,
      html,
    });
    await sendGmailMessage(raw);
    return { ok: true, to: BF_TEST_RECIPIENT };
  });
