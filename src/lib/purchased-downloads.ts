export type PurchasedDownload = { url: string; filename: string };

const attemptedSessions = new Set<string>();

// Called only after the existing server-side payment verification succeeds.
export function claimPurchaseDownload(sessionId: string): boolean {
  if (attemptedSessions.has(sessionId)) return false;
  const key = `unlok:purchase-download:${sessionId}`;
  try {
    if (sessionStorage.getItem(key) === "started") return false;
    sessionStorage.setItem(key, "started");
  } catch { /* Keep the in-memory guard when storage is unavailable. */ }
  attemptedSessions.add(sessionId);
  return true;
}

export async function downloadPurchasedFiles(downloads: PurchasedDownload[]): Promise<boolean> {
  let complete = true;
  for (const download of downloads) {
    try {
      const response = await fetch(download.url);
      if (!response.ok) throw new Error("Download unavailable");
      const blob = await response.blob();
      if (!blob.size || !blob.type.toLowerCase().includes("application/pdf")) {
        throw new Error("Invalid PDF");
      }
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = download.filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
    } catch {
      complete = false;
    }
  }
  return complete;
}