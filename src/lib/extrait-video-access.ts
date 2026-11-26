import type { BookKey } from "./pricing";

const unlockedBooks = new Set<BookKey>();

export function rememberVideoAccess(book: BookKey) {
  unlockedBooks.add(book);
  try { localStorage.setItem(`unlok:extrait-${book}:unlocked`, "true"); } catch { /* Navigation interne possible sans stockage. */ }
}

export function hasVideoAccess(book: BookKey) {
  if (unlockedBooks.has(book)) return true;
  try { return localStorage.getItem(`unlok:extrait-${book}:unlocked`) === "true"; } catch { return false; }
}