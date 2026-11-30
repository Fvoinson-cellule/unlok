import { describe, expect, it } from "vitest";
import { checkoutPaymentMethods, checkoutWalletOptions } from "./payment-methods";

describe("checkout payment methods", () => {
  it("keeps only cards and their supported wallets, excluding secondary methods", () => {
    expect(checkoutPaymentMethods()).toEqual(["card"]);
  });
  it("hides Link so only cards and eligible Apple Pay or Google Pay wallets remain", () => {
    expect(checkoutWalletOptions()).toEqual({ link: { display: "never" } });
  });
});