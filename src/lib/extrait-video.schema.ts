import { z } from "zod";
import type { BookProduct } from "./pricing";

export function videoSource(value: unknown): "instagram" | "linkedin" | "facebook" | "autre" {
  return value === "instagram" || value === "linkedin" || value === "facebook" ? value : "autre";
}

export type ExtraitSearch = { src?: string; product?: BookProduct; session_id?: string };

export function validateExtraitSearch(search: Record<string, unknown>): ExtraitSearch {
  return {
    src: videoSource(search["src"]),
    ...(search["product"] === "tir" || search["product"] === "pack" || search["product"] === "ramp" ? { product: search["product"] } : {}),
    ...(typeof search["session_id"] === "string" ? { session_id: search["session_id"] } : {}),
  };
}

export const videoLeadSchema = z.object({
  book: z.enum(["tir", "ramp"]).default("tir"),
  email: z.string().trim().toLowerCase().max(200, "Ton email est trop long.").email("Entre une adresse email valide."),
  consent: z.literal(true, { errorMap: () => ({ message: "Coche la case de consentement pour voir l'extrait." }) }),
  src: z.enum(["instagram", "linkedin", "facebook", "autre"]),
});