import { Link } from "@tanstack/react-router";
import { EmbeddedCheckout, EmbeddedCheckoutProvider } from "@stripe/react-stripe-js";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { getStripe, getStripeEnvironment } from "@/lib/stripe";
import { checkBookPromoCode, createBookCheckout, getBookDownload } from "@/lib/books.functions";
import { packOffer, type BookKey, type BookProduct, type BookPromoResult } from "@/lib/pricing";
import { getVideoEmail, VIDEO_EMAIL_EVENT } from "@/lib/extrait-video-access";
import { visitSource } from "@/lib/visit-source";
import { claimPurchaseDownload, downloadPurchasedFiles } from "@/lib/purchased-downloads";

function formatCents(cents: number) {
  return `${(cents / 100).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
}

export function CheckoutForm({ product, currentBook, returnPath = "/coach" }: { product: BookProduct; currentBook: BookKey; returnPath?: "/coach" | "/extrait-tir" | "/extrait-ramp" | "/book-tir" | "/book-ramp" }) {
  const [email, setEmail] = useState("");
  const [emailEdited, setEmailEdited] = useState(false);
  const [cgv, setCgv] = useState(false);
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState("");
  const valid = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) && cgv;
  // Code promo : RAMP et Pack. Le serveur valide le code et renvoie le prix, le navigateur ne calcule rien.
  const hasPromoField = product === "ramp" || product === "pack";
  const checkPromo = useServerFn(checkBookPromoCode);
  const [promoInput, setPromoInput] = useState("");
  const [promo, setPromo] = useState<BookPromoResult>({ status: "none" });
  const [promoChecking, setPromoChecking] = useState(false);
  const [showPromo, setShowPromo] = useState(false);
  // Le code annoncé dans les vidéos et les emails est déjà ajouté : personne ne paie plus cher faute de l'avoir tapé.
  useEffect(() => {
    const offer = product === "pack" ? packOffer() : null;
    if (!offer?.code) return;
    setPromoInput(offer.code);
    setPromo({ status: "valid", code: offer.code, priceCents: offer.cents, regularPriceCents: offer.regularCents });
    setShowPromo(true);
  }, [product]);
  const appliedCode = hasPromoField && promo.status === "valid" ? promo.code : "";

  async function applyPromo(): Promise<BookPromoResult> {
    if (!promoInput.trim()) { setPromo({ status: "none" }); return { status: "none" }; }
    setPromoChecking(true);
    let result: BookPromoResult;
    try { result = await checkPromo({ data: { product, code: promoInput } }); }
    catch { result = { status: "refused", message: "Impossible de vérifier ce code pour le moment. Réessaie." }; }
    setPromo(result);
    setPromoChecking(false);
    return result;
  }

  useEffect(() => {
    const prefill = () => {
      if (!emailEdited) setEmail(getVideoEmail(currentBook));
    };
    prefill();
    window.addEventListener(VIDEO_EMAIL_EVENT, prefill);
    return () => window.removeEventListener(VIDEO_EMAIL_EVENT, prefill);
  }, [currentBook, emailEdited]);

  async function fetchClientSecret() {
    const result = await createBookCheckout({
      data: {
        product,
        email,
        promoCode: appliedCode,
        source: visitSource(new URLSearchParams(window.location.search).get("src")),
        returnUrl: `${window.location.origin}${returnPath}?book=${currentBook}&product=${product}&session_id={CHECKOUT_SESSION_ID}`,
        environment: getStripeEnvironment(),
      },
    });
    if ("error" in result) {
      // Code devenu invalide entre la saisie et le paiement : retour au formulaire avec le message du serveur.
      if (result.promoRefused) { setPromo({ status: "refused", message: result.error }); setOpen(false); }
      throw new Error(result.error);
    }
    return result.clientSecret;
  }

  if (open) {
    return (
      <div className="rounded-lg bg-card p-2">
        <EmbeddedCheckoutProvider stripe={getStripe()} options={{ fetchClientSecret }}>
          <EmbeddedCheckout />
        </EmbeddedCheckoutProvider>
      </div>
    );
  }

  return (
    <form onSubmit={async (event) => {
      event.preventDefault();
      // Un code saisi est toujours revérifié par le serveur juste avant le paiement.
      if (hasPromoField && promoInput.trim() && (await applyPromo()).status !== "valid") return;
      try { getStripeEnvironment(); setOpen(true); }
      catch { setErr("Le paiement n'est pas disponible ici. Écris à unlok.basketball@gmail.com."); }
    }} className="space-y-3">
      <label className="block text-sm text-muted-foreground">
        Ton email (pour le reçu)
        <input type="email" autoComplete="email" required value={email} onChange={(event) => { setEmailEdited(true); setEmail(event.target.value); }}
          className="mt-1 w-full rounded-md border border-foreground/30 bg-background px-3 py-3 text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none" />
      </label>
      {hasPromoField && !showPromo && <button type="button" onClick={() => setShowPromo(true)} className="py-1 text-sm text-muted-foreground underline underline-offset-4">J’ai un code promo</button>}
      {hasPromoField && showPromo && (
        <div>
          <label htmlFor={`promo-${product}-${returnPath}`} className="block text-sm text-muted-foreground">Code promo</label>
          <div className="mt-1 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
            <input id={`promo-${product}-${returnPath}`} type="text" autoComplete="off" autoCapitalize="characters" maxLength={40} value={promoInput}
              onChange={(event) => { setPromoInput(event.target.value); setPromo({ status: "none" }); }}
              onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); void applyPromo(); } }}
              className="w-full min-w-0 rounded-md border border-foreground/30 bg-background px-3 py-3 uppercase text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none" />
            <Button type="button" variant="outline" disabled={promoChecking || !promoInput.trim()} onClick={() => { void applyPromo(); }} className="h-auto shrink-0 px-4 py-3">
              {promoChecking ? "Vérification" : "Appliquer"}
            </Button>
          </div>
          <div role="status" aria-live="polite">
            {promo.status === "valid" && (
              <p className="mt-2 text-sm font-semibold text-primary">
                Code {promo.code} appliqué : {promo.regularPriceCents > promo.priceCents && <del className="mr-1 font-normal text-muted-foreground"><span className="sr-only">Tarif habituel : </span>{formatCents(promo.regularPriceCents)}</del>}
                <span className="text-lg"><span className="sr-only">Prix avec le code : </span>{formatCents(promo.priceCents)}</span>
              </p>
            )}
            {promo.status === "refused" && <p className="mt-2 text-sm text-destructive">{promo.message}</p>}
          </div>
        </div>
      )}
      <label className="flex items-start gap-2 text-sm text-muted-foreground">
        <input type="checkbox" checked={cgv} onChange={(event) => setCgv(event.target.checked)} className="mt-1" />
        <span>J'accepte les <Link to="/cgv" className="underline">CGV</Link> et je demande l'accès immédiat au contenu numérique, en renonçant à mon droit de rétractation.</span>
      </label>
      {err && <p className="text-sm text-destructive">{err}</p>}
      <Button disabled={!valid} className="inline-flex h-auto w-full items-center justify-center gap-2 whitespace-normal rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-glow transition-all hover:-translate-y-0.5 disabled:opacity-40">
        {product === "pack" ? "Acheter le pack" : "Acheter le book"} <span>→</span>
      </Button>
    </form>
  );
}

export function BookDownload({ product, sessionId }: { product: BookProduct; sessionId: string }) {
  const [downloads, setDownloads] = useState<Array<{ label: string; url: string; filename: string }>>([]);
  const [err, setErr] = useState(false);

  useEffect(() => {
    let active = true;
    setDownloads([]);
    setErr(false);
    try {
      getBookDownload({ data: { product, sessionId, environment: getStripeEnvironment() } })
        .then((result) => {
          if (!active) return;
          if (!("downloads" in result)) { setErr(true); return; }
          setDownloads(result.downloads);
          if (result.downloads.length && claimPurchaseDownload(sessionId)) {
            void downloadPurchasedFiles(result.downloads);
          }
        })
        .catch(() => { if (active) setErr(true); });
    } catch { setErr(true); }
    return () => { active = false; };
  }, [product, sessionId]);

  if (err) {
    return <p className="text-sm text-muted-foreground">Paiement introuvable. Écris à <a className="underline" href="mailto:unlok.basketball@gmail.com">unlok.basketball@gmail.com</a>, je t'envoie ton contenu.</p>;
  }

  return (
    <div className="rounded-lg border border-primary/40 bg-primary/10 p-5">
      <p className="font-display text-2xl uppercase">{downloads.length ? "Merci, paiement reçu !" : "Vérification du paiement…"}</p>
      <p className="mt-1 text-sm text-muted-foreground">{product === "pack" ? "Tes deux books sont prêts." : "Ton book est prêt."}</p>
      {downloads.length ? (
        <div className="mt-4 grid gap-2">
          {downloads.length > 1 && (
            <Button type="button" variant="outline" onClick={() => downloads.forEach((d, i) => setTimeout(() => {
              const a = document.createElement("a"); a.href = d.url; a.download = d.filename; a.target = "_blank"; a.rel = "noopener";
              document.body.appendChild(a); a.click(); a.remove();
            }, i * 800))}
              className="h-auto whitespace-normal rounded-lg border-2 border-primary px-5 py-3 text-center text-sm font-semibold uppercase text-primary shadow-glow">
              Tout télécharger · les {downloads.length} books
            </Button>
          )}
          {downloads.map((download) => (
            <a key={download.url} href={download.url} download={download.filename} target="_blank" rel="noopener"
              className="rounded-lg bg-primary px-5 py-3 text-center text-sm font-semibold uppercase text-primary-foreground shadow-glow">
              Télécharger · {download.label}
            </a>
          ))}
        </div>
      ) : <p className="mt-4 text-sm">Vérification du paiement…</p>}
      {downloads.length > 0 && (
        <div className="mt-6 border-t border-primary/40 pt-5">
          <p className="font-display text-2xl uppercase">Et maintenant, ta séance</p>
          <p className="mt-1 text-sm text-muted-foreground">Dans le Playbook Unlok, tu construis ta séance et tu la déroules au gymnase, chrono compris. Tu peux créer ton compte gratuitement.</p>
          <a href="https://playbook.unlokbasketball.com/auth?compte=nouveau" target="_blank" rel="noopener" className="mt-4 block rounded-lg border-2 border-primary px-5 py-3 text-center text-sm font-semibold uppercase text-primary">Créer mon compte Playbook</a>
        </div>
      )}
    </div>
  );
}

