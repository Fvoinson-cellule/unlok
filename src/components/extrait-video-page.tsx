import { useEffect, useState, type ReactNode } from "react";
import { useBookClock } from "@/hooks/use-book-clock";
import { Check, Download } from "lucide-react";
import { SiteNav } from "@/components/site-nav";
import { ReviewsSection } from "@/components/reviews-section";
import { SiteFooter } from "@/components/site-footer";
import { ExtraitVideoForm } from "@/components/extrait-video-form";
import { CheckoutForm, BookDownload } from "@/components/book-checkout";
import { Button, buttonVariants } from "@/components/ui/button";
import fiche04 from "@/assets/coachs/fiche-04.jpg";
import ficheFontaine from "@/assets/coachs/fiche-fontaine.jpg";
import ficheP10 from "@/assets/coachs/fiche-p10.jpg";
import ficheR6 from "@/assets/coachs/fiche-r6.jpg";
import { cn } from "@/lib/utils";
import { BOOKS, bookPriceCents, packOffer, type BookKey, type BookProduct } from "@/lib/pricing";
import { hasVideoAccess, consumeExcerptDownload } from "@/lib/extrait-video-access";
import type { ExtraitSearch } from "@/lib/extrait-video.schema";

const FICHES: Record<BookKey, readonly (readonly [string, string])[]> = {
  tir: [[fiche04, "Fiche Contrat de Tir"], [ficheFontaine, "Fiche Fontaine de Tir"]],
  ramp: [[ficheR6, "Fiche Degomball"], [ficheP10, "Fiche Transition 2c1"]],
};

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
  const returned = Boolean(search.session_id && search.product);
  const open = unlocked || returned;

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
            <h1 className="mt-5 font-display text-4xl leading-none sm:text-5xl md:text-6xl">{open ? <>Ton extrait est <span className="text-primary">prêt</span></> : config.heading}</h1>
            {!open ? (
              <>
                <p className="mt-5 text-base leading-7 text-muted-foreground">{config.subtitle}</p>
                {!hydrated ? <p className="mt-8 text-sm text-muted-foreground">Chargement…</p> : (
                  <div className="mt-8"><ExtraitVideoForm book={config.book} source={search.src} onUnlocked={() => setUnlocked(true)} label={config.formLabel} consentSubject={config.consentSubject} /></div>
                )}
              </>
            ) : (
              <>
                <p className="mt-5 text-lg text-foreground">Bonne séance ! Il se télécharge aussi avec ce bouton.</p>
                {config.pdfUrl && (
                  <div className="mt-6">
                    <a href={config.pdfUrl} download={config.book === "tir" ? "Extrait-Book-Tir-Unlok.pdf" : "Echauffement-defensif-RAMP-Unlok.pdf"} className={cn(buttonVariants({ variant: "outline" }), "h-auto w-full whitespace-normal py-3.5 text-base sm:w-auto sm:px-8")}>Télécharger le PDF de l’extrait</a>
                    <p role="status" className="mt-3 text-sm text-muted-foreground">{pdfStatus === "loading" ? "Ton PDF se prépare…" : pdfStatus === "started" ? "Si le téléchargement ne démarre pas, clique sur le bouton." : pdfStatus === "failed" ? "Utilise ce bouton pour récupérer ton PDF." : "Ton extrait PDF, à garder ou à imprimer."}</p>
                    <p className="mt-2 text-sm text-muted-foreground">Je te l’envoie aussi par email. Si tu ne le vois pas, regarde dans Promotions et glisse le dans ta boîte principale.</p>
                  </div>
                )}
              </>
            )}
          </div>
        </section>

        {open && <ExcerptOffer config={config} search={search} now={now} />}

        <ReviewsSection key={config.book} topic={config.book} includeBookReviews />

        {open && config.videoUrl && (
          <section className="border-b border-border">
            <div className="mx-auto max-w-3xl px-5 py-12 md:px-6">
              <h2 className="font-display text-3xl sm:text-4xl">L’extrait en vidéo</h2>
              {/* Ces options freinent le téléchargement, elles ne constituent pas une vraie protection. */}
              <div className="mt-6 aspect-[9/16] w-full max-w-[360px] overflow-hidden rounded-lg border border-border bg-card">
                <video src={config.videoUrl} className="h-full w-full object-contain" playsInline controls preload="none" controlsList="nodownload noplaybackrate" disablePictureInPicture onContextMenu={(event) => event.preventDefault()} aria-label={config.videoAriaLabel} />
              </div>
            </div>
          </section>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}

const euros = (cents: number) => `${(cents / 100).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;

/** Juste après l'extrait : le pack d'abord, le book seul ensuite. Le paiement s'ouvre dans la carte choisie. */
function ExcerptOffer({ config, search, now }: { config: ExtraitVideoConfig; search: ExtraitSearch; now: Date }) {
  const [chosen, setChosen] = useState<BookProduct | null>(null);
  const bought = search.session_id ? (search.product ?? null) : null;
  const pack = packOffer(now);
  const bookCents = bookPriceCents(config.book, now);
  const separately = bookPriceCents("tir", now) + bookPriceCents("ramp", now);
  const cards: { product: BookProduct; name: string; title: string; cents: number; note: string; items: readonly string[]; button: string }[] = [
    {
      product: "pack", name: "Le pack · le plus choisi", title: config.packCard.title, cents: pack.cents,
      note: `${((pack.cents - bookCents) / 100).toLocaleString("fr-FR")} € de plus que le book seul`, items: config.packCard.items, button: "Prendre le pack",
    },
    {
      product: config.book, name: "Le book seul", title: config.bookCard.title, cents: bookCents,
      note: "", items: [config.bookCard.description], button: `Prendre le ${BOOKS[config.book].label}`,
    },
  ];
  useEffect(() => {
    if (bought) document.getElementById("offre")?.scrollIntoView();
  }, [bought]);
  return (
    <section id="offre" className="border-b border-border">
      <div className="mx-auto max-w-5xl px-5 py-10 md:px-6 md:py-14">
        <h2 className="font-display text-4xl leading-none sm:text-5xl">La suite est dans le book</h2>
        <p className="mt-4 max-w-2xl text-lg leading-7">{config.afterVideoText}</p>
        <div className="mt-6 grid max-w-xl grid-cols-2 gap-3">
          {FICHES[config.book].map(([src, alt]) => <img key={src} src={src} alt={alt} loading="lazy" className="aspect-[3/4] w-full rounded border border-border object-cover object-top" />)}
        </div>
        <div className="mt-8 grid items-start gap-6 md:grid-cols-2">
          {cards.map((card) => (
            <div key={card.product} className={cn("rounded-lg border bg-card p-6 md:p-8", card.product === "pack" ? "border-2 border-primary" : "border-border")}>
              <p className={cn("text-sm font-semibold", card.product === "pack" ? "text-primary" : "text-muted-foreground")}>{card.name}</p>
              <h3 className="mt-2 font-display text-3xl">{card.title}</h3>
              <div className="mt-4 flex flex-wrap items-end gap-3">
                <span className="font-display text-5xl text-foreground">{euros(card.cents)}</span>
                {card.product === "pack" && <span className="pb-1 text-sm text-muted-foreground">au lieu de {euros(separately)} séparément</span>}
              </div>
              {card.note && <p className="mt-2 text-sm font-semibold">{card.note}</p>}
              <ul className="mt-4 space-y-2 text-base text-muted-foreground">
                {card.items.map((item) => <li key={item} className="flex gap-2"><Check className="mt-1 size-4 shrink-0 text-primary" />{item}</li>)}
              </ul>
              <div className="mt-6">
                {search.session_id && bought === card.product ? <BookDownload product={card.product} sessionId={search.session_id} />
                  : chosen === card.product ? <CheckoutForm product={card.product} currentBook={config.book} returnPath={config.returnPath} />
                  : <Button type="button" variant={card.product === "pack" ? "default" : "outline"} onClick={() => setChosen(card.product)} className="h-auto w-full whitespace-normal py-3.5 text-base">{card.button}, {euros(card.cents)}</Button>}
              </div>
              <p className="mt-4 text-sm text-muted-foreground">PDF à télécharger tout de suite après le paiement.</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
