// Card includes Apple Pay and Google Pay on eligible browsers in Stripe Checkout.
export function checkoutPaymentMethods(): ["card"] {
  return ["card"];
}

export function checkoutWalletOptions(): { link: { display: "never" } } {
  return { link: { display: "never" } };
}