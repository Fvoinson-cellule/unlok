import { z } from "zod";
import type { BookProduct } from "./pricing";

/** Provenances acceptées dans un lien, par exemple /extrait-tir?src=tiktok. */
export const VIDEO_SOURCES = ["instagram", "tiktok", "story", "facebook", "email", "linkedin", "autre"] as const;
export type VideoSource = (typeof VIDEO_SOURCES)[number];

export function videoSource(value: unknown): VideoSource {
  return VIDEO_SOURCES.find((source) => source === value) ?? "autre";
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
  src: z.enum(VIDEO_SOURCES),
});