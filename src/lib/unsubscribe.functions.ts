import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { isValidEmail, normalizeEmail } from "./unsubscribe";

const tokenInput = z.object({ token: z.string().max(1200) });

/** Dit seulement si le jeton est authentique, sans jamais renvoyer l'adresse. */
export const checkUnsubscribeToken = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => tokenInput.parse(input))
  .handler(async ({ data }): Promise<{ valid: boolean }> => {
    const { verifyUnsubscribeToken } = await import("./unsubscribe.server");
    return { valid: (await verifyUnsubscribeToken(data.token)) !== null };
  });

export type UnsubscribeResult = { ok: true } | { ok: false; reason: "invalid" | "format" | "error" };

export const unsubscribeWithToken = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => tokenInput.parse(input))
  .handler(async ({ data }): Promise<UnsubscribeResult> => {
    const { verifyUnsubscribeToken, recordUnsubscribe } = await import("./unsubscribe.server");
    const email = await verifyUnsubscribeToken(data.token);
    if (!email) return { ok: false, reason: "invalid" };
    try {
      await recordUnsubscribe(email);
      return { ok: true };
    } catch (err) {
      console.error("Unsubscribe by token failed:", err);
      return { ok: false, reason: "error" };
    }
  });

// La réponse est la même que l'adresse soit connue ou non : on ne révèle pas qui est dans la base.
export const unsubscribeWithEmail = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ email: z.string().max(400) }).parse(input))
  .handler(async ({ data }): Promise<UnsubscribeResult> => {
    const email = normalizeEmail(data.email);
    if (!isValidEmail(email)) return { ok: false, reason: "format" };
    try {
      const { recordUnsubscribe } = await import("./unsubscribe.server");
      await recordUnsubscribe(email);
      return { ok: true };
    } catch (err) {
      console.error("Unsubscribe by email failed:", err);
      return { ok: false, reason: "error" };
    }
  });
