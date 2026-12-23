import { BOOKS, BOOK_PACK, bookPriceCents, checkBookPromo, type BookProduct } from "@/lib/pricing";
import type { VideoSource } from "@/lib/extrait-video.schema";
import { checkoutPaymentMethods, checkoutWalletOptions } from "@/lib/payment-methods";

/**
 * Paramètres de la session Stripe d'un book, calculés à l'instant `now` fourni par le serveur.
 * Un code promo refusé renvoie le message à afficher plutôt qu'un paiement au tarif habituel.
 */
export function bookCheckoutParams(
  input: { product: BookProduct; email: string; returnUrl: string; promoCode: string | undefined; source?: VideoSource },
  now: Date,
) {
  const { product } = input;
  const promo = checkBookPromo(product, input.promoCode, now);
  if (promo.status === "refused") return { error: promo.message } as const;
  const name = product === "pack" ? BOOK_PACK.checkoutName : BOOKS[product].checkoutName;
  const unitAmount = promo.status === "valid" ? promo.priceCents : bookPriceCents(product, now);
  return {
    params: {
      line_items: [{
        price_data: { currency: "eur", product_data: { name }, unit_amount: unitAmount },
        quantity: 1,
      }],
      mode: "payment",
      payment_method_types: checkoutPaymentMethods(),
      wallet_options: checkoutWalletOptions(),
      ui_mode: "embedded_page",
      return_url: input.returnUrl,
      customer_email: input.email,
      payment_intent_data: { description: name },
      metadata: {
        product,
        ...(promo.status === "valid" ? { promo_code: promo.code } : {}),
        ...(input.source && input.source !== "autre" ? { source: input.source } : {}),
      },
    },
  } as const;
}
