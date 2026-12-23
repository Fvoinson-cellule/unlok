import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useId, useState } from "react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { unlockExtraitVideo } from "@/lib/extrait-video.functions";
import { videoLeadSchema } from "@/lib/extrait-video.schema";
import { visitSource } from "@/lib/visit-source";
import { rememberVideoAccess, rememberVideoEmail } from "@/lib/extrait-video-access";
import type { BookKey } from "@/lib/pricing";

export function ExtraitVideoForm({ book, source, onUnlocked, label = "Voir l'extrait", consentSubject = "l'extrait vidéo" }: {
  book: BookKey;
  source?: string | undefined;
  onUnlocked: () => void | Promise<void>;
  label?: string | undefined;
  consentSubject?: string | undefined;
}) {
  const id = useId();
  const saveLead = useServerFn(unlockExtraitVideo);
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    const parsed = videoLeadSchema.safeParse({ book, email, consent, src: visitSource(source) });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Vérifie tes informations.");
      return;
    }
    setSending(true);
    try {
      const result = await saveLead({ data: parsed.data });
      if ("error" in result) { setError(result.error); return; }
      rememberVideoAccess(book);
      rememberVideoEmail(book, parsed.data.email);
      await onUnlocked();
    } catch {
      setError("L'envoi n'a pas fonctionné. Réessaie dans un instant.");
    } finally { setSending(false); }
  }

  return (
    <form onSubmit={submit} noValidate className="max-w-xl space-y-5">
      <div>
        <label htmlFor={`${id}-email`} className="mb-2 block text-sm font-semibold">Ton email</label>
        <input id={`${id}-email`} type="email" autoComplete="email" inputMode="email" maxLength={200} required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="toi@exemple.fr"
          className="w-full rounded-lg border border-foreground/40 bg-card px-4 py-3 text-base text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary" aria-describedby={error ? `${id}-error` : undefined} />
      </div>
      <div className="flex items-start gap-3">
        <input id={`${id}-consent`} type="checkbox" required checked={consent} onChange={(event) => setConsent(event.target.checked)} className="mt-1 size-5 shrink-0 accent-primary" />
        <label htmlFor={`${id}-consent`} className="text-sm leading-6 text-muted-foreground">J'accepte de recevoir {consentSubject} et des emails de Florian (Unlok) sur le basket et ses books. Je peux me désinscrire à tout moment. <Link to="/mentions-legales" className="text-foreground underline underline-offset-4">Mentions légales</Link></label>
      </div>
      {error && <p id={`${id}-error`} role="alert" className="text-sm text-destructive">{error}</p>}
      <Button type="submit" disabled={sending} className="h-auto w-full whitespace-normal py-3.5 text-base shadow-glow sm:w-auto sm:px-8">{sending ? "Ouverture…" : label}<ArrowRight /></Button>
    </form>
  );
}