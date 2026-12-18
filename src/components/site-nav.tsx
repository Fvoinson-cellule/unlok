import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import logoUrl from "@/assets/unlok-logo.png";
import { isBlackFriday } from "@/lib/pricing";

const PLAYBOOK_URL = "https://playbook.unlokbasketball.com";
const navLink = "whitespace-nowrap px-1 py-2 text-foreground transition-colors hover:text-primary";

function InstagramIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="17.5" cy="6.5" r="1.1" fill="currentColor" />
    </svg>
  );
}

function MailIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
      <path d="M4 7l8 6 8-6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function SiteNav() {
  const [blackFriday, setBlackFriday] = useState(() => isBlackFriday());
  useEffect(() => setBlackFriday(isBlackFriday()), []);

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
      {blackFriday && (
        <div className="bg-primary text-primary-foreground">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 py-2 text-center text-xs font-semibold sm:text-sm">
            <span className="font-mono uppercase tracking-[0.12em]">Black Friday · 27–30 nov.</span>
            <span>Books à 9,90 € · Pack à 17,90 €</span>
            <Link to="/coach" className="underline underline-offset-2 hover:opacity-80">
              Voir l'offre →
            </Link>
          </div>
        </div>
      )}
      <div className="mx-auto max-w-6xl px-6 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5 leading-none text-foreground">
          <img
            src={logoUrl}
            alt="Unlok"
            className="h-9 w-9 rounded-full object-cover"
          />
          <span className="font-display text-2xl tracking-tight">
            UNLOK<span className="text-primary">.</span>
          </span>
        </Link>
        <nav className="hidden lg:flex items-center gap-7 text-[15px] font-medium" aria-label="Menu principal">
          <Link to="/coach" search={{ book: "tir" }} activeOptions={{ includeSearch: false }} className={navLink} activeProps={{ className: "text-primary" }}>Les books</Link>
          <a href={PLAYBOOK_URL} className={navLink}>Le Playbook</a>
          <Link to="/coaching" className={navLink} activeProps={{ className: "text-primary" }}>Coaching joueur</Link>
          <Link to="/clubs" className={navLink} activeProps={{ className: "text-primary" }}>Clubs</Link>
        </nav>
        <div className="flex items-center gap-3">
          <a
            href="https://www.instagram.com/unlok.basketball/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Instagram Unlok"
            className="hidden lg:inline-flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground hover:text-primary hover:border-primary border border-transparent transition-colors"
          >
            <InstagramIcon className="h-5 w-5" />
          </a>
          <a
            href="mailto:unlok.basketball@gmail.com"
            aria-label="Écrire à Unlok"
            className="hidden lg:inline-flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground hover:text-primary hover:border-primary border border-transparent transition-colors"
          >
            <MailIcon className="h-5 w-5" />
          </a>
          <Link
            to="/coach"
            search={{ book: "tir" }}
            hash="extrait"
            className="inline-flex min-h-11 items-center rounded bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground transition-transform hover:-translate-y-0.5"
          >
            Extrait gratuit
          </Link>
        </div>
      </div>
      <nav className="flex gap-5 overflow-x-auto border-t border-border px-6 text-sm font-medium lg:hidden" aria-label="Menu principal">
        <Link to="/coach" search={{ book: "tir" }} activeOptions={{ includeSearch: false }} className={`${navLink} py-3`} activeProps={{ className: "text-primary" }}>Les books</Link>
        <a href={PLAYBOOK_URL} className={`${navLink} py-3`}>Le Playbook</a>
        <Link to="/coaching" className={`${navLink} py-3`} activeProps={{ className: "text-primary" }}>Coaching joueur</Link>
        <Link to="/clubs" className={`${navLink} py-3`} activeProps={{ className: "text-primary" }}>Clubs</Link>
      </nav>
    </header>
  );
}
