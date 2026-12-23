import { VIDEO_SOURCES, videoSource, type VideoSource } from "./extrait-video.schema";

/** Texte enregistré avec une vente. Le code reste à la fin : l'admin le lit à cet endroit. */
export function saleDetail(product: string, source: unknown, promoCode: unknown): string {
  const known = videoSource(source);
  const code = String(promoCode ?? "");
  return [product, known === "autre" ? "" : `source ${known}`, /^[A-Z0-9]{3,20}$/.test(code) ? `code ${code}` : ""].filter(Boolean).join(" · ");
}

/** Provenance d'une vente, ou null si elle est inconnue. */
export function saleSource(detail: string | null | undefined): VideoSource | null {
  const written = /· source ([a-z]+)(?: ·|$)/.exec(detail ?? "")?.[1];
  return VIDEO_SOURCES.find((source) => source === written && source !== "autre") ?? null;
}

/** Provenance de la demande d'extrait la plus récente de cet acheteur. */
export function leadSource(details: readonly (string | null)[]): VideoSource {
  for (const detail of details) {
    if (!detail?.startsWith("Extrait")) continue;
    const source = videoSource(detail.split("·")[1]?.trim());
    if (source !== "autre") return source;
  }
  return "autre";
}
