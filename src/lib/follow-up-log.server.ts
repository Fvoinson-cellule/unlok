// Journal des envois : une ligne par adresse et par campagne, posée AVANT l'envoi.
// Deux passages simultanés ne peuvent donc jamais envoyer deux fois le même email.
export async function claimSend(campaign: string, email: string): Promise<boolean> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("follow_up_sends")
    .upsert({ campaign, email }, { onConflict: "campaign,email", ignoreDuplicates: true })
    .select("email");
  if (error || !data) throw new Error("Journal des envois indisponible");
  return data.length > 0;
}

export async function releaseSend(campaign: string, email: string): Promise<void> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.from("follow_up_sends").delete().eq("campaign", campaign).eq("email", email);
  if (error) console.error("Follow up release error:", error.message);
}

/** Adresses déjà servies pour une campagne, avec la date d'envoi. */
export async function readSends(campaign: string): Promise<Map<string, string>> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const sends = new Map<string, string>();
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabaseAdmin
      .from("follow_up_sends")
      .select("email, sent_at")
      .eq("campaign", campaign)
      .order("email")
      .range(from, from + 999);
    if (error || !data) throw new Error("Journal des envois indisponible");
    for (const row of data) sends.set(row.email, row.sent_at);
    if (data.length < 1000) return sends;
  }
}

export async function readAutomation(): Promise<{ paused: boolean; noel_request: string | null }> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.from("follow_up_settings").select("paused, noel_request").eq("id", 1).single();
  if (error || !data) throw new Error("Réglages des relances indisponibles");
  return data;
}

/** Efface la demande en cours. true : c'est bien ce passage qui l'a prise. */
export async function clearNoelRequest(request: "test" | "envoi"): Promise<boolean> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("follow_up_settings")
    .update({ noel_request: null })
    .eq("id", 1)
    .eq("noel_request", request)
    .select("id");
  if (error || !data) throw new Error("Réglages des relances indisponibles");
  return data.length > 0;
}
