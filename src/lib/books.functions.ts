import { createServerFn } from "@tanstack/react-start";
import { getCookie, setCookie } from "@tanstack/react-start/server";
import { type StripeEnv, createStripeClient, getStripeErrorMessage } from "@/lib/stripe.server";
import { checkBookPromo, isBookProduct, normalizePromoCode, type BookProduct, type BookPromoResult } from "@/lib/pricing";
import { bookCheckoutParams } from "@/lib/book-checkout.server";
import { videoSource } from "@/lib/extrait-video.schema";

type Download = { label: string; url: string; filename: string };

function cookieName(product: BookProduct) {
  return `book_${product}_cs`;
}

// Le serveur décide seul si un code promo est valable et à quel prix : le navigateur affiche ce résultat.
export const checkBookPromoCode = createServerFn({ method: "POST" })
  .inputValidator((data: { product: string; code: string }) => {
    if (!isBookProduct(data.product)) throw new Error("Invalid product");
    return { product: data.product, code: normalizePromoCode(data.code).slice(0, 40) };
  })
  .handler(async ({ data }): Promise<BookPromoResult> => checkBookPromo(data.product, data.code, new Date()));

export const createBookCheckout = createServerFn({ method: "POST" })
  .inputValidator((data: { product: string; email: string; returnUrl: string; environment: StripeEnv; promoCode?: string; source?: string }) => {
    if (!isBookProduct(data.product)) throw new Error("Invalid product");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email)) throw new Error("Invalid email");
    if (!/^https?:\/\//.test(data.returnUrl)) throw new Error("Invalid returnUrl");
    if (data.environment !== "sandbox" && data.environment !== "live") throw new Error("Invalid env");
    return { ...data, product: data.product, email: data.email.trim().toLowerCase().slice(0, 100), promoCode: normalizePromoCode(data.promoCode).slice(0, 40), source: videoSource(data.source) };
  })
  .handler(async ({ data }): Promise<{ clientSecret: string } | { error: string; promoRefused?: boolean }> => {
    const { assertSameOrigin } = await import("@/lib/return-url.server");
    assertSameOrigin(data.returnUrl);
    try {
      const product = data.product;
      // Un code refusé arrête la commande : le prix affiché et le prix débité restent identiques.
      const checkout = bookCheckoutParams({ product, email: data.email, returnUrl: data.returnUrl, promoCode: data.promoCode, source: data.source }, new Date());
      if ("error" in checkout) return { error: checkout.error, promoRefused: true };
      const stripe = createStripeClient(data.environment);
      const session = await stripe.checkout.sessions.create(checkout.params as unknown as Parameters<typeof stripe.checkout.sessions.create>[0]);
      // Lie ce paiement au navigateur de l'acheteur avant d'autoriser le téléchargement.
      setCookie(cookieName(product), session.id, { httpOnly: true, secure: true, sameSite: "none", path: "/", maxAge: 60 * 60 * 24 * 30 });
      return { clientSecret: session.client_secret ?? "" };
    } catch (error) {
      return { error: getStripeErrorMessage(error) };
    }
  });

// Les PDF complets ne sont renvoyés qu'après vérification du paiement et du cookie de l'acheteur.
export const getBookDownload = createServerFn({ method: "POST" })
  .inputValidator((data: { product: string; sessionId: string; environment: StripeEnv }) => {
    if (!isBookProduct(data.product)) throw new Error("Invalid product");
    if (!/^cs_[A-Za-z0-9_-]{10,}$/.test(data.sessionId)) throw new Error("Invalid sessionId");
    if (data.environment !== "sandbox" && data.environment !== "live") throw new Error("Invalid env");
    return { ...data, product: data.product };
  })
  .handler(async ({ data }): Promise<{ downloads: Download[] } | { error: string }> => {
    try {
      const product = data.product;
      // ramp_cs permet aux anciens liens de retour du Book RAMP de continuer à fonctionner.
      const boundSession = getCookie(cookieName(product)) ?? (product === "ramp" ? getCookie("ramp_cs") : undefined);
      const stripe = createStripeClient(data.environment);
      const session = await stripe.checkout.sessions.retrieve(data.sessionId);
      // Sans cookie (aperçu intégré, navigateur qui bloque les cookies), on accepte un paiement récent de moins de 48 h.
      const recent = Date.now() / 1000 - session.created < 60 * 60 * 48;
      if (boundSession !== data.sessionId && !recent) return { error: "forbidden" };
      if (session.metadata?.["product"] !== product) return { error: "wrong_product" };
      if (session.payment_status === "unpaid") return { error: "unpaid" };

      const downloads: Download[] = [];
      if (product === "ramp" || product === "pack") {
        const asset = (await import("@/assets/Pack-RAMP-Unlok.pdf.asset.json")).default;
        downloads.push({ label: "Book RAMP · 40 échauffements", url: asset.url, filename: "Pack-RAMP-Unlok.pdf" });
      }
      if (product === "tir" || product === "pack") {
        const asset = (await import("@/assets/Book-Tir-Unlok.pdf.asset.json")).default;
        downloads.push({ label: "Book Tir · 40 exercices", url: asset.url, filename: "Book-Tir-Unlok.pdf" });
      }
      return { downloads };
    } catch (error) {
      return { error: getStripeErrorMessage(error) };
    }
  });
