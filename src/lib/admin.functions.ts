import { createServerFn } from "@tanstack/react-start";
import { getBfMarkIds, isBfSegmentId, type BfSegmentId } from "./bf-follow-up";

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
    const { error, count } = await supabaseAdmin.from("customers")
      .update({ followed_up_bf_at: new Date().toISOString() }, { count: "exact" })
      .in("id", ids).is("followed_up_bf_at", null);
    if (error) throw new Error("Enregistrement impossible");
    return { ok: true, count: count ?? 0 };
  });
