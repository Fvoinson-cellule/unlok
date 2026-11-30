import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { CheckoutForm, BookDownload } from "@/components/book-checkout";
import { ExtraitVideoForm } from "@/components/extrait-video-form";
import { BLACK_FRIDAY_ENDS_AT, bookPriceCents, isBlackFriday, type BookKey, type BookProduct } from "@/lib/pricing";
import { consumeExcerptDownload, hasVideoAccess } from "@/lib/extrait-video-access";
import { downloadPurchasedFiles } from "@/lib/purchased-downloads";
import type { ExtraitSearch } from "@/lib/extrait-video.schema";
import tirPdf from "@/assets/Extrait-Book-Tir-Unlok.pdf.asset.json";
import rampPdf from "@/assets/Echauffement-defensif-RAMP-Unlok.pdf.asset.json";

const SalesContext = createContext<{ book: BookKey; search: ExtraitSearch; now: Date; purchase: (product: BookProduct) => void } | null>(null);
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
  const [now, setNow] = useState(() => new Date());
  const [product, setProduct] = useState<BookProduct | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const interval = window.setInterval(tick, 1000);
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (entry.isIntersecting) { entry.target.classList.add("is-visible"); observer.unobserve(entry.target); }
    }), { threshold: 0.08 });
    root.current?.querySelectorAll(".sales-reveal").forEach((el) => observer.observe(el));
    root.current?.classList.add("sales-motion");
    return () => { window.clearInterval(interval); observer.disconnect(); };
  }, [book]);
  useEffect(() => {
    if (search.session_id) document.getElementById("prix")?.scrollIntoView();
  }, [search.session_id]);
  return <SalesContext.Provider value={{ book, search, now, purchase: setProduct }}>
    <div ref={root} className="book-sales"><SalesOffer banner />{children}</div>
    <Dialog open={product !== null} onOpenChange={(open) => { if (!open) setProduct(null); }}>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto bg-background text-foreground">
        <DialogTitle className="font-display text-3xl">{product === "pack" ? "Pack RAMP + Book de Tir" : book === "tir" ? "Book de Tir" : "Pack RAMP"} · {salesAmount(bookPriceCents(product ?? book, now))}</DialogTitle>
        <DialogDescription>Paiement sécurisé. Téléchargement des PDF après confirmation.</DialogDescription>
        {product && <CheckoutForm key={product} product={product} currentBook={book} returnPath={book === "tir" ? "/book-tir" : "/book-ramp"} />}
      </DialogContent>
    </Dialog>
  </SalesContext.Provider>;
}

export function SalesPrice({ pack = false, detailed = false }: { pack?: boolean; detailed?: boolean }) {
  const { book, now } = useSales();
  const product = pack ? "pack" : book;
  const current = bookPriceCents(product, now);
  const regular = bookPriceCents(product, BLACK_FRIDAY_ENDS_AT);
  const discounted = isBlackFriday(now);
  return <span className={detailed ? "sales-price sales-price-detail" : "sales-price"}>
    {discounted && <span className="sales-price-reference"><span className="sr-only">Tarif habituel : </span><del>{salesAmount(regular)}</del></span>}
    <span className={discounted ? "sales-price-current sales-price-discount" : "sales-price-current"}><span className="sr-only">{discounted ? "Prix Black Friday : " : "Prix : "}</span>{salesAmount(current)}</span>
    {discounted && detailed && <span className="sales-price-note">Black Friday · {salesAmount(regular - current)} d’économie</span>}
  </span>;
}
export function SalesSavings() {
  const { now } = useSales();
  return <>{salesAmount(bookPriceCents("tir", now) + bookPriceCents("ramp", now) - bookPriceCents("pack", now))}</>;
}
export function SalesOffer({ banner = false }: { banner?: boolean }) {
  const { now } = useSales();
  return isBlackFriday(now) ? <div className={banner ? "sales-offer-banner" : "sales-offer"}>
    <strong>Black Friday · Dernier jour</strong>
    <span>Tarifs remisés jusqu’au 30 novembre à 23h59</span>
  </div> : null;
}
export function SalesBuy({ pack = false, className, children }: { pack?: boolean; className?: string; children: ReactNode }) {
  const { book, purchase } = useSales();
  return <Button type="button" className={className} onClick={() => purchase(pack ? "pack" : book)}>{children}</Button>;
}
export function SalesReceipt() {
  const { search } = useSales();
  return search.session_id && search.product ? <div className="sales-receipt"><BookDownload product={search.product} sessionId={search.session_id} /></div> : null;
}
export function SalesExcerpt() {
  const { book, search } = useSales();
  const [unlocked, setUnlocked] = useState(false);
  const [status, setStatus] = useState("Ton extrait PDF est prêt.");
  const pdf = book === "tir" ? tirPdf : rampPdf;
  const filename = book === "tir" ? "Extrait-Book-Tir-Unlok.pdf" : "Echauffement-defensif-RAMP-Unlok.pdf";
  useEffect(() => { setUnlocked(hasVideoAccess(book)); }, [book]);
  useEffect(() => {
    if (!unlocked || !consumeExcerptDownload(book)) return;
    setStatus("Ton PDF se prépare…");
    void downloadPurchasedFiles([{ url: pdf.url, filename }]).then((ok) => setStatus(ok ? "Si le téléchargement ne démarre pas, utilise le bouton." : "Utilise le bouton pour télécharger ton PDF."));
  }, [unlocked, book, pdf.url, filename]);
  return <div className="sales-excerpt-form">
    {unlocked ? <div className="sales-unlocked" key="ready">
      <p role="status">{status}</p>
      <Button asChild className="btn btn-or"><a href={pdf.url} download={filename}>Télécharger le PDF de l’extrait</a></Button>
    </div> : <ExtraitVideoForm book={book} source={search.src} label="Télécharger le PDF de l’extrait" consentSubject="l’extrait PDF" onUnlocked={() => setUnlocked(true)} />}
  </div>;
}