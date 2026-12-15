import { useEffect, useState, type ReactNode } from "react";
import { useBookClock } from "@/hooks/use-book-clock";
import { Check, Download } from "lucide-react";
import { SiteNav } from "@/components/site-nav";
import { ReviewsSection } from "@/components/reviews-section";
import { SiteFooter } from "@/components/site-footer";
import { ExtraitVideoForm } from "@/components/extrait-video-form";
import { CheckoutForm, BookDownload } from "@/components/book-checkout";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { BOOKS, BOOK_PACK, bookPriceCents, formatBookPrice, TIR_PROMO_LABEL, isTirPromo, isBlackFriday, type BookKey } from "@/lib/pricing";
import { hasVideoAccess, consumeExcerptDownload } from "@/lib/extrait-video-access";
import type { ExtraitSearch } from "@/lib/extrait-video.schema";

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
  pdfUrl?: string;
  formLabel?: string;
  consentSubject?: string;
};

export function ExtraitVideoPage({ config, search }: { config: ExtraitVideoConfig; search: ExtraitSearch }) {
  const [unlocked, setUnlocked] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [pdfStatus, setPdfStatus] = useState<"idle" | "loading" | "started" | "failed">("idle");
  const now = useBookClock();
  const blackFriday = isBlackFriday(now);
  const promo = isTirPromo(now);
  const bookDiscount = blackFriday || (config.book === "tir" && promo);
  const returned = Boolean(search.session_id && search.product);
  const bookInfo = BOOKS[config.book];

  useEffect(() => {
    setUnlocked(hasVideoAccess(config.book));
    setHydrated(true);
  }, [config.book]);

  useEffect(() => {
    if (!unlocked || !config.pdfUrl || !consumeExcerptDownload(config.book)) return;
    setPdfStatus("loading");
    // A blob download keeps the video page open, including for cross-origin assets.
    void fetch(config.pdfUrl).then(async (response) => {
      if (!response.ok) throw new Error("PDF unavailable");
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = config.book === "tir" ? "Extrait-Book-Tir-Unlok.pdf" : "Echauffement-defensif-RAMP-Unlok.pdf";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      setPdfStatus("started");
    }).catch(() => setPdfStatus("failed"));
  }, [unlocked, config.book, config.pdfUrl]);

  return (
    <div className="min-h-screen bg-background font-body text-foreground antialiased selection:bg-primary/20">
      <SiteNav />
      <main>
        <section className="border-b border-border">
          <div className="mx-auto max-w-3xl px-5 py-12 md:px-6 md:py-16">
            <p className="flex items-center gap-2 font-mono text-xs uppercase text-primary"><Download className="size-4" /> {config.eyebrow}</p>
            <h1 className="mt-5 font-display text-4xl leading-none sm:text-5xl md:text-6xl">{config.heading}</h1>
            {!unlocked && !returned ? (
              <>
                <p className="mt-5 text-base leading-7 text-muted-foreground">{config.subtitle}</p>
                {!hydrated ? <p className="mt-8 text-sm text-muted-foreground">Chargement…</p> : (
                  <div className="mt-8"><ExtraitVideoForm book={config.book} source={search.src} onUnlocked={() => setUnlocked(true)} label={config.formLabel} consentSubject={config.consentSubject} /></div>
                )}
              </>
            ) : (
              <>
                <p className="mt-5 text-base text-muted-foreground">Ton extrait est prêt. Bonne séance !</p>
                {config.pdfUrl && (
                  <div className="mx-auto mt-6 w-full max-w-[420px] text-center">
                    <a href={config.pdfUrl} download={config.book === "tir" ? "Extrait-Book-Tir-Unlok.pdf" : "Echauffement-defensif-RAMP-Unlok.pdf"} className={cn(buttonVariants({ variant: "outline" }), "w-full whitespace-normal py-3")}>Télécharger le PDF de l’extrait</a>
                    <p role="status" className="mt-3 text-sm text-muted-foreground">{pdfStatus === "loading" ? "Ton PDF se prépare…" : pdfStatus === "started" ? "Si le téléchargement ne démarre pas, clique sur le bouton." : pdfStatus === "failed" ? "Utilise ce bouton pour récupérer ton PDF." : "Ton extrait PDF, à garder ou à imprimer."}</p>
                  </div>
                )}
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

        <ReviewsSection key={config.book} topic={config.book} includeBookReviews />

        {(unlocked || returned) && (
          <section className="border-b border-border">
            <div className="mx-auto max-w-5xl px-5 py-10 md:px-6 md:py-14">
              <p className="mx-auto max-w-2xl text-center text-lg leading-7">{config.afterVideoText}</p>
              <div className="mt-8 grid items-start gap-6 md:grid-cols-2">
                <div className="rounded-lg border border-border bg-card p-6 md:p-8">
                  <p className="font-mono text-xs uppercase text-muted-foreground">{bookInfo.label} · PDF</p>
                  <h2 className="mt-3 font-display text-3xl">{config.bookCard.title}</h2>
                  <div className="mt-5 flex flex-wrap items-end gap-3">
                    <span className="font-display text-5xl text-primary">{formatBookPrice(config.book, now)}</span>
                    {bookDiscount && <span className="pb-1 text-muted-foreground line-through">{bookInfo.regularPrice}</span>}
                  </div>
                  {bookDiscount ? (
                    <p className="mt-2 text-sm font-semibold text-primary">{blackFriday ? "Offre Black Friday jusqu’au 30 novembre" : TIR_PROMO_LABEL}</p>
                  ) : null}
                  <p className="mb-6 mt-4 text-sm leading-6 text-muted-foreground">{config.bookCard.description}</p>
                  {search.session_id && search.product === config.book ? <BookDownload product={config.book} sessionId={search.session_id} /> : <CheckoutForm product={config.book} currentBook={config.book} returnPath={config.returnPath} />}
                  {config.bookCard.footerNote && <p className="mt-4 text-xs text-muted-foreground">{config.bookCard.footerNote}</p>}
                </div>
                <div className="rounded-lg border border-primary/50 bg-card p-6 md:p-8">
                  <p className="font-mono text-xs uppercase text-primary">Les deux books · 2 PDF</p>
                  <h2 className="mt-3 font-display text-3xl">{config.packCard.title}</h2>
                  <div className="mt-5 flex flex-wrap items-end gap-3">
                    <span className="font-display text-5xl text-primary">{formatBookPrice("pack", now)}</span>
                    <span className="pb-1 text-muted-foreground line-through">{blackFriday || promo ? BOOK_PACK.formerPrice : "29,80 €"}</span>
                  </div>
                  {blackFriday ? (
                    <p className="mt-2 text-sm font-semibold text-primary">Offre Black Friday jusqu'au 30 novembre · 8 € de plus pour deux books</p>
                  ) : promo ? (
                    <p className="mt-2 text-sm font-semibold text-primary">{TIR_PROMO_LABEL}</p>
                  ) : (
                    <p className="mt-2 text-sm font-semibold text-primary">{((bookPriceCents("pack", now) - bookPriceCents(config.book, now)) / 100).toLocaleString("fr-FR")} € de plus pour deux books</p>
                  )}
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