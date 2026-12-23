import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { CheckoutForm, BookDownload } from "@/components/book-checkout";
import { ExtraitVideoForm } from "@/components/extrait-video-form";
import { BLACK_FRIDAY_ENDS_AT, TIR_PROMO_LABEL, bookPriceCents, packOffer, isBlackFriday, isTirPromo, type BookKey, type BookProduct } from "@/lib/pricing";
import { hasVideoAccess } from "@/lib/extrait-video-access";
import { videoSource, type ExtraitSearch } from "@/lib/extrait-video.schema";
import { useBookClock } from "@/hooks/use-book-clock";
import { BOOK_REVIEW_TOPICS, bookReviewLabel, fetchApprovedReviews, type Review } from "@/lib/reviews";

const SalesContext = createContext<{ book: BookKey; search: ExtraitSearch; now: Date; purchase: (product: BookProduct) => void } | null>(null);

function salesDiscount(product: BookProduct, now: Date) {
  if (isBlackFriday(now)) return "blackFriday";
  if ((product === "tir" || product === "pack") && isTirPromo(now)) return "tirPromo";
  return null;
}
function salesAmount(cents: number) {
  return `${(cents / 100).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
}
function useSales() {
  const value = useContext(SalesContext);
  if (!value) throw new Error("Sales context missing");
  return value;
}

export function SalesExperience({ book, search, children }: { book: BookKey; search: ExtraitSearch; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const now = useBookClock();
  const [product, setProduct] = useState<BookProduct | null>(null);
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (entry.isIntersecting) { entry.target.classList.add("is-visible"); observer.unobserve(entry.target); }
    }), { threshold: 0.08 });
    root.current?.querySelectorAll(".sales-reveal").forEach((el) => observer.observe(el));
    root.current?.classList.add("sales-motion");
    return () => { observer.disconnect(); };
  }, [book]);
  useEffect(() => {
    if (search.session_id) document.getElementById("prix")?.scrollIntoView();
  }, [search.session_id]);
  const dialogProduct = product ?? book;
  const dialogTirPromo = (dialogProduct === "tir" || dialogProduct === "pack") && isTirPromo(now);
  const offer = packOffer(now);
  const dialogPrice = dialogProduct === "pack" ? offer.cents : bookPriceCents(dialogProduct, now);
  const packExtra = offer.cents - bookPriceCents(book, now);
  const dialogRegularPrice = bookPriceCents(dialogProduct, BLACK_FRIDAY_ENDS_AT);
  return <SalesContext.Provider value={{ book, search, now, purchase: setProduct }}>
    <div ref={root} className="book-sales"><SalesOffer banner />{children}</div>
    <Dialog open={product !== null} onOpenChange={(open) => { if (!open) setProduct(null); }}>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto bg-background text-foreground">
        <DialogTitle className="font-display text-3xl">{product === "pack" ? "Pack RAMP + Book de Tir" : book === "tir" ? "Book de Tir" : "Pack RAMP"} · {dialogTirPromo && <del className="mr-3 text-xl font-normal text-muted-foreground"><span className="sr-only">Tarif habituel : </span>{salesAmount(dialogRegularPrice)}</del>}{salesAmount(dialogPrice)}</DialogTitle>
        <DialogDescription>Paiement sécurisé. Téléchargement des PDF après confirmation.{dialogTirPromo && <span className="mt-2 block font-semibold text-primary">{TIR_PROMO_LABEL}</span>}</DialogDescription>
        {product === book && packExtra > 0 && (
          <button type="button" onClick={() => setProduct("pack")} className="rounded-lg border-2 border-primary p-4 text-left text-base leading-6">
            <strong>Prends les deux books pour {(packExtra / 100).toLocaleString("fr-FR")} € de plus.</strong> <span className="text-muted-foreground">{book === "tir" ? "Tu ajoutes les 40 échauffements RAMP." : "Tu ajoutes les 40 exercices de tir."}</span> <span className="font-semibold text-primary underline underline-offset-4">Choisir le pack</span>
          </button>
        )}
        {product && <CheckoutForm key={product} product={product} currentBook={book} returnPath={book === "tir" ? "/book-tir" : "/book-ramp"} />}
      </DialogContent>
    </Dialog>
  </SalesContext.Provider>;
}

export function SalesPrice({ pack = false, detailed = false }: { pack?: boolean; detailed?: boolean }) {
  const { book, now } = useSales();
  const product = pack ? "pack" : book;
  const offer = packOffer(now);
  const current = pack ? offer.cents : bookPriceCents(product, now);
  const regular = bookPriceCents(product, BLACK_FRIDAY_ENDS_AT);
  const discount = salesDiscount(product, now);
  const withCode = pack && offer.code !== null;
  const discounted = discount !== null || withCode;
  return <span className={detailed ? "sales-price sales-price-detail" : "sales-price"}>
    {discounted && <span className="sales-price-reference"><span className="sr-only">Tarif habituel : </span><del>{salesAmount(regular)}</del></span>}
    <span className={discounted ? "sales-price-current sales-price-discount" : "sales-price-current"}><span className="sr-only">{discount === "blackFriday" ? "Prix Black Friday : " : discount === "tirPromo" ? "Prix en offre limitée : " : "Prix : "}</span>{salesAmount(current)}</span>
    {discount === "blackFriday" && detailed && <span className="sales-price-note">Black Friday · {salesAmount(regular - current)} d’économie</span>}
    {discount === "tirPromo" && detailed && <span className="sales-price-note">{TIR_PROMO_LABEL}</span>}
    {withCode && detailed && <span className="sales-price-note">Code {offer.code} déjà ajouté</span>}
  </span>;
}
export function SalesPackDescription() {
  const { book, now } = useSales();
  const savings = bookPriceCents("tir", now) + bookPriceCents("ramp", now) - packOffer(now).cents;
  const introduction = book === "tir" ? "Les deux books : l’échauffement RAMP et le tir. " : "L’échauffement et le tir, les deux books. ";
  if (savings <= 0) return <>{introduction}{"Le pack reste au tarif normal de "}{salesAmount(bookPriceCents("pack", now))}{"."}</>;
  return <>{introduction}{salesAmount(savings)}{" de moins qu’en les achetant séparément."}</>;
}
export function SalesOffer({ banner = false }: { banner?: boolean }) {
  const { now } = useSales();
  if (isBlackFriday(now)) return <div className={banner ? "sales-offer-banner" : "sales-offer"}>
    <strong>Black Friday · Dernier jour</strong>
    <span>Tarifs remisés jusqu’au 30 novembre à 23h59</span>
  </div>;
  if (isTirPromo(now)) return <div className={banner ? "sales-offer-banner" : "sales-offer"}>
    <strong>Offre limitée sur le Book Tir et le Pack</strong>
    <span>{TIR_PROMO_LABEL}</span>
  </div>;
  return null;
}
export function SalesBuy({ pack = false, className, children }: { pack?: boolean; className?: string; children: ReactNode }) {
  const { book, purchase } = useSales();
  return <Button type="button" className={className} onClick={() => purchase(pack ? "pack" : book)}>{children}</Button>;
}
export function SalesReceipt() {
  const { search } = useSales();
  return search.session_id && search.product ? <div className="sales-receipt"><BookDownload product={search.product} sessionId={search.session_id} /></div> : null;
}
/** Une seule page après l'extrait, quel que soit le chemin : le PDF, puis le book et le pack. */
export function SalesExcerpt() {
  const { book, search } = useSales();
  const navigate = useNavigate();
  const [unlocked, setUnlocked] = useState(false);
  useEffect(() => { setUnlocked(hasVideoAccess(book)); }, [book]);
  const open = () => navigate({ to: book === "tir" ? "/extrait-tir" : "/extrait-ramp", search: { src: videoSource(search.src) } });
  return <div className="sales-excerpt-form">
    {unlocked ? <div className="sales-unlocked" key="ready">
      <p>Tu as déjà demandé cet extrait.</p>
      <Button type="button" className="btn btn-or" onClick={() => { void open(); }}>Retrouver mon extrait</Button>
    </div> : <ExtraitVideoForm book={book} source={search.src} label="Télécharger le PDF de l’extrait" consentSubject="l’extrait PDF" onUnlocked={open} />}
  </div>;
}
/** Avis approuvés des books, en lecture seule. Rien ne s'affiche tant qu'il n'y a aucun avis. */
export function SalesReviews() {
  const [reviews, setReviews] = useState<Review[]>([]);
  useEffect(() => {
    let active = true;
    fetchApprovedReviews(BOOK_REVIEW_TOPICS).then((rows) => { if (active) setReviews(rows); }).catch(() => {});
    return () => { active = false; };
  }, []);
  if (reviews.length === 0) return null;
  return (
    <section className="sec sales-reviews" id="avis">
      <div className="in">
        <div className="k sales-s26">Avis des coachs</div>
        <h2 className="h sales-s37">Ils utilisent les <span className="sales-s10">books</span></h2>
        <div className="sales-reviews-list">
          {reviews.map((r) => (
            <figure key={r.id} className="sales-review">
              <p className="k sales-review-topic">{bookReviewLabel(r.topic)}</p>
              <blockquote className="sales-review-text">« {r.message} »</blockquote>
              <figcaption className="sales-review-author">{r.name}{r.role && <span> · {r.role}</span>}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
