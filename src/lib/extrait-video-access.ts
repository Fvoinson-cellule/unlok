import type { BookKey } from "./pricing";

const unlockedBooks = new Set<BookKey>();
const emails = new Map<BookKey, string>();
const pendingDownloads = new Set<BookKey>();
export const VIDEO_EMAIL_EVENT = "unlok:video-email";

export function rememberVideoEmail(book: BookKey, email: string) {
  emails.set(book, email);
  pendingDownloads.add(book);
  try { sessionStorage.setItem(`unlok:extrait-${book}:email`, email); } catch { /* In-memory fallback. */ }
  window.dispatchEvent(new Event(VIDEO_EMAIL_EVENT));
}

export function getVideoEmail(book: BookKey): string {
  const email = emails.get(book);
  if (email) return email;
  try { return sessionStorage.getItem(`unlok:extrait-${book}:email`) ?? ""; } catch { return ""; }
}

export function consumeExcerptDownload(book: BookKey): boolean {
  return pendingDownloads.delete(book);
}

export function rememberVideoAccess(book: BookKey) {
  unlockedBooks.add(book);
  try { localStorage.setItem(`unlok:extrait-${book}:unlocked`, "true"); } catch { /* Navigation interne possible sans stockage. */ }
}

export function hasVideoAccess(book: BookKey) {
  if (unlockedBooks.has(book)) return true;
  try { return localStorage.getItem(`unlok:extrait-${book}:unlocked`) === "true"; } catch { return false; }
}