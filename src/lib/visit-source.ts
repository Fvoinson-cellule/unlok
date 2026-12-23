import { videoSource, type VideoSource } from "./extrait-video.schema";

const KEY = "unlok:source";
let memory: VideoSource = "autre";

/** Retient la provenance du lien d'arrivée (?src=…) pendant la visite, même si le coach change de page. */
export function rememberVisitSource(search: string): void {
  const source = videoSource(new URLSearchParams(search).get("src"));
  if (source === "autre") return;
  memory = source;
  try { sessionStorage.setItem(KEY, source); } catch { /* La mémoire de la page suffit. */ }
}

/** La source du lien d'abord, sinon celle retenue pendant la visite. */
export function visitSource(current?: unknown): VideoSource {
  const direct = videoSource(current);
  if (direct !== "autre") return direct;
  try { return videoSource(sessionStorage.getItem(KEY) ?? memory); } catch { return memory; }
}
