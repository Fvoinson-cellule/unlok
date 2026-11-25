import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState, type ReactNode } from "react";
import { ArrowRight, Check, Play } from "lucide-react";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { CheckoutForm, BookDownload } from "@/components/book-checkout";
import { BOOKS, BOOK_PACK, isBookLaunch, type BookKey } from "@/lib/pricing";
import { unlockExtraitVideo } from "@/lib/extrait-video.functions";
import { videoLeadSchema, videoSource, type ExtraitSearch } from "@/lib/extrait-video.schema";

export type ExtraitVideoConfig = {
  book: BookKey;
  returnPath: "/extrait-tir" | "/extrait-ramp";
  unlockKey: string;
  videoUrl: string;
  videoAriaLabel: string;
  eyebrow: string;
  heading: ReactNode;
  subtitle: string;
  afterVideoText: ReactNode;
  bookCard: {
    title: string;
    description: string;
    footerNote?: string;
  };
  packCard: {
    title: string;
    items: readonly [string, string];
  };
};

export function ExtraitVideoPage({ config, search }: { config: ExtraitVideoConfig; search: ExtraitSearch }) {
  const saveLead = useServerFn(unlockExtraitVideo);
  const [unlocked, setUnlocked] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [launch, setLaunch] = useState(true);
  const returned = Boolean(search.session_id && search.product);
  const bookInfo = BOOKS[config.book];

  useEffect(() => {
    try { setUnlocked(localStorage.getItem(config.unlockKey) === "true"); } catch { /* L'accès fonctionne aussi sans stockage. */ }
    setLaunch(isBookLaunch());
    setHydrated(true);
  }, [config.unlockKey]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    const parsed = videoLeadSchema.safeParse({ book: config.book, email, consent, src: videoSource(search.src) });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Vérifie tes informations.");
      return;
    }
    setSending(true);
    try {
      const result = await saveLead({ data: parsed.data });
      if ("error" in result) { setError(result.error); return; }
      try { localStorage.setItem(config.unlockKey, "true"); } catch { /* Ne pas bloquer la vidéo. */ }
      setUnlocked(true);
    } catch {
      setError("L'envoi n'a pas fonctionné. Réessaie dans un instant.");
    } finally { setSending(false); }
  }

  return (
    <div className="min-h-screen bg-background font-body text-foreground antialiased selection:bg-primary/20">
      <SiteNav />
      <main>
        <section className="border-b border-border">
          <div className="mx-auto max-w-3xl px-5 py-12 md:px-6 md:py-16">
            <p className="flex items-center gap-2 font-mono text-xs uppercase text-primary"><Play className="size-4" /> {config.eyebrow}</p>
            <h1 className="mt-5 font-display text-4xl leading-none sm:text-5xl md:text-6xl">{config.heading}</h1>
            {!unlocked && !returned ? (
              <>
                <p className="mt-5 text-base leading-7 text-muted-foreground">{config.subtitle}</p>
                {!hydrated ? <p className="mt-8 text-sm text-muted-foreground">Chargement…</p> : (
                  <form onSubmit={submit} noValidate className="mt-8 max-w-xl space-y-5">
                    <div>
                      <label htmlFor="video-email" className="mb-2 block text-sm font-semibold">Ton email</label>
                      <input id="video-email" type="email" autoComplete="email" inputMode="email" maxLength={200} required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="toi@exemple.fr"
                        className="w-full rounded-lg border border-foreground/40 bg-card px-4 py-3 text-base text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary" aria-describedby={error ? "video-error" : undefined} />
                    </div>
                    <div className="flex items-start gap-3">
                      <input id="video-consent" type="checkbox" required checked={consent} onChange={(event) => setConsent(event.target.checked)} className="mt-1 size-5 shrink-0 accent-primary" />
                      <label htmlFor="video-consent" className="text-sm leading-6 text-muted-foreground">J'accepte de recevoir l'extrait vidéo et des emails de Florian (Unlok) sur le basket et ses books. Je peux me désinscrire à tout moment. <Link to="/mentions-legales" className="text-foreground underline underline-offset-4">Mentions légales</Link></label>
                    </div>
                    {error && <p id="video-error" role="alert" className="text-sm text-destructive">{error}</p>}
                    <Button type="submit" disabled={sending} className="h-auto w-full whitespace-normal py-3.5 text-base shadow-glow sm:w-auto sm:px-8">{sending ? "Ouverture…" : "Voir l'extrait"}<ArrowRight /></Button>
                  </form>
                )}
              </>
            ) : (
              <>
                <p className="mt-5 text-base text-muted-foreground">Ton extrait est prêt. Bon visionnage !</p>
                <div className="mx-auto mt-8 aspect-[9/16] w-full max-w-[420px] overflow-hidden rounded-lg border border-border bg-card">
                  {config.videoUrl ? (
                    // Ces options freinent le téléchargement, elles ne constituent pas une vraie protection.
                    <video src={config.videoUrl} className="h-full w-full object-contain" playsInline controls preload="metadata" controlsList="nodownload noplaybackrate" disablePictureInPicture onContextMenu={(event) => event.preventDefault()} aria-label={config.videoAriaLabel} />
                  ) : <div className="grid h-full place-items-center text-muted-foreground">Vidéo bientôt disponible</div>}
                </div>
              </>
            )}
          </div>
        </section>

        {(unlocked || returned) && (
          <section className="border-b border-border">
            <div className="mx-auto max-w-5xl px-5 py-10 md:px-6 md:py-14">
              <p className="mx-auto max-w-2xl text-center text-lg leading-7">{config.afterVideoText}</p>
              <div className="mt-8 grid items-start gap-6 md:grid-cols-2">
                <div className="rounded-lg border border-border bg-card p-6 md:p-8">
                  <p className="font-mono text-xs uppercase text-muted-foreground">{bookInfo.label} · PDF</p>
                  <h2 className="mt-3 font-display text-3xl">{config.bookCard.title}</h2>
                  <div className="mt-5 flex flex-wrap items-end gap-3">
                    <span className="font-display text-5xl text-primary">{launch ? bookInfo.launchPrice : bookInfo.regularPrice}</span>
                    {launch && <span className="pb-1 text-muted-foreground line-through">{bookInfo.regularPrice}</span>}
                  </div>
                  {launch && <p className="mt-2 text-sm text-muted-foreground">Prix de lancement jusqu'au 31 décembre</p>}
                  <p className="mb-6 mt-4 text-sm leading-6 text-muted-foreground">{config.bookCard.description}</p>
                  {search.session_id && search.product === config.book ? <BookDownload product={config.book} sessionId={search.session_id} /> : <CheckoutForm product={config.book} currentBook={config.book} returnPath={config.returnPath} />}
                  {config.bookCard.footerNote && <p className="mt-4 text-xs text-muted-foreground">{config.bookCard.footerNote}</p>}
                </div>
                <div className="rounded-lg border border-primary/50 bg-card p-6 md:p-8">
                  <p className="font-mono text-xs uppercase text-primary">Les deux books · 2 PDF</p>
                  <h2 className="mt-3 font-display text-3xl">{config.packCard.title}</h2>
                  <div className="mt-5 flex flex-wrap items-end gap-3">
                    <span className="font-display text-5xl text-primary">{BOOK_PACK.price}</span>
                    <span className="pb-1 text-muted-foreground line-through">{launch ? "29,80 €" : "49,80 €"}</span>
                  </div>
                  {launch && <p className="mt-2 text-sm font-semibold text-primary">10 € de plus pour deux books</p>}
                  <ul className="mb-6 mt-4 space-y-2 text-sm text-muted-foreground">
                    {config.packCard.items.map((item) => (
                      <li key={item} className="flex gap-2"><Check className="size-4 shrink-0 text-primary" />{item}</li>
                    ))}
                  </ul>
                  {search.session_id && search.product === "pack" ? <BookDownload product="pack" sessionId={search.session_id} /> : <CheckoutForm product="pack" currentBook={config.book} returnPath={config.returnPath} />}
                  <p className="mt-4 text-xs text-muted-foreground">Accès immédiat aux deux PDF après paiement.</p>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}