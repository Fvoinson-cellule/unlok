import { Link } from "@tanstack/react-router";

export function SiteFooter() {
  return (
    <footer className="bg-background border-t border-border">
      <div className="mx-auto max-w-6xl px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-3 gap-10">
          <div>
            <Link to="/" className="font-display text-3xl tracking-tight text-foreground">
              UNLOK<span className="text-primary">.</span>
            </Link>
            <p className="mt-4 text-sm text-muted-foreground max-w-[30ch]">
              Des books d'exercices et un Playbook pour les coachs de basket. Coaching individuel en Alsace.
            </p>
          </div>
          <div>
            <div className="font-mono text-xs uppercase tracking-[0.15em] text-primary">Contact</div>
            <div className="mt-4 space-y-1 text-sm">
              <p className="font-medium text-foreground">Florian Voinson, EI</p>
              <p className="text-muted-foreground">06 89 18 04 09</p>
              <a href="mailto:unlok.basketball@gmail.com" className="block text-muted-foreground hover:text-foreground transition-colors">
                unlok.basketball@gmail.com
              </a>
              <p className="text-muted-foreground">Alsace, France</p>
              <a href="https://www.instagram.com/unlok.basketball/" target="_blank" rel="noopener noreferrer" className="block text-muted-foreground hover:text-foreground transition-colors">
                @unlok.basketball
              </a>
            </div>
          </div>
          <div>
            <div className="font-mono text-xs uppercase tracking-[0.15em] text-primary">Pages</div>
            <div className="mt-4 space-y-1 text-sm text-muted-foreground">
              <Link to="/coach" className="block hover:text-foreground transition-colors">Books RAMP et Tir</Link>
              <a href="https://playbook.unlokbasketball.com" className="block hover:text-foreground transition-colors">Le Playbook</a>
              <Link to="/coaching" className="block hover:text-foreground transition-colors">Coaching joueur</Link>
              <Link to="/methode" className="block hover:text-foreground transition-colors">La méthode</Link>
              <Link to="/tarifs" className="block hover:text-foreground transition-colors">Tarifs et inscription</Link>
              <Link to="/clubs" className="block hover:text-foreground transition-colors">Clubs · Guide gratuit</Link>
            </div>
            <div className="mt-8 font-mono text-xs uppercase tracking-[0.15em] text-primary">Mentions</div>
            <div className="mt-4 space-y-1 text-sm text-muted-foreground">
              <Link to="/mentions-legales" className="block hover:text-foreground transition-colors">Mentions légales</Link>
              <Link to="/cgv" className="block hover:text-foreground transition-colors">CGV</Link>
              <a href="https://billing.stripe.com/p/login/bJe9AT7DRcsNaLw0hU6sw00" className="block hover:text-foreground transition-colors">Mes paiements</a>
              <p>Micro-entreprise · RGPD</p>
              <p>Consentement parental</p>
              <Link to="/desinscription" className="block hover:text-foreground transition-colors">Se désinscrire des emails</Link>
            </div>
          </div>
        </div>
        <div className="mt-12 pt-6 border-t border-border text-xs text-muted-foreground flex flex-wrap gap-4">
          <span>© 2026 Unlok</span>
          <span>BPJEPS · DETB</span>
        </div>
      </div>
    </footer>
  );
}
