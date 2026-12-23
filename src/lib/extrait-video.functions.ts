import { createServerFn } from "@tanstack/react-start";
import { videoLeadSchema } from "./extrait-video.schema";

const BOOK_LABELS = {
  tir: "Extrait vidéo Book Tir",
  ramp: "Extrait vidéo Book RAMP",
} as const;

export const unlockExtraitVideo = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => videoLeadSchema.parse(input))
  .handler(async ({ data }): Promise<{ success: true } | { error: string }> => {
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      // Les tables existantes n'ont pas de colonne de consentement : preuve datée dans detail.
      const detail = `${BOOK_LABELS[data.book]} · ${data.src} · Consentement emails Florian (Unlok) : oui · ${new Date().toISOString()}`;
      const { error } = await supabaseAdmin.from("customers").upsert({
        segment: "coach", email: data.email, detail, source_id: `video-${data.book}:${data.email}`,
      }, { onConflict: "source_id" });
      if (error) return { error: "L'envoi n'a pas fonctionné. Réessaie dans un instant." };
      // L'extrait part aussi par email. Un souci d'envoi ne bloque jamais le téléchargement.
      const { sendOnce } = await import("./brevo.server");
      const { buildTunnelEmail } = await import("./tunnel-email");
      const id = data.book === "tir" ? "extrait-tir" : "extrait-ramp";
      await sendOnce(`tunnel-${id}`, { ...buildTunnelEmail(id), to: data.email, tag: id });
      return { success: true };
    } catch {
      return { error: "L'envoi n'a pas fonctionné. Réessaie dans un instant." };
    }
  });

export const unlockTirVideo = unlockExtraitVideo;