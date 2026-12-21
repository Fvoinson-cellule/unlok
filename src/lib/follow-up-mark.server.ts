import { getFollowUpColumn, type BfCustomer, type BfSegmentId } from "./bf-follow-up";

/** Note l'étape comme envoyée sur toutes les lignes des adresses servies. */
export async function markSegmentSent(customers: BfCustomer[], segment: BfSegmentId, emails: string[]): Promise<void> {
  const served = new Set(emails);
  const ids = customers.filter((c) => served.has(c.email.trim().toLowerCase())).map((c) => c.id);
  if (!ids.length) return;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const column = getFollowUpColumn(segment);
  const now = new Date().toISOString();
  const patch =
    column === "followed_up_step2_at"
      ? { followed_up_step2_at: now }
      : column === "followed_up_review_at"
        ? { followed_up_review_at: now }
        : { followed_up_bf_at: now };
  const { error } = await supabaseAdmin.from("customers").update(patch).in("id", ids).is(column, null);
  if (error) console.error("BF follow up mark error:", error);
}
