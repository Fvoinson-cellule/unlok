import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import planche from "@/assets/coachs/panier-planche.webp";
import affiche from "@/assets/coachs/panier-affiche.webp";

// Planche de 30 images (6 colonnes, 5 lignes) tirée de la vidéo de Florian.
const COLONNES = 6;
const IMAGES = 30;
const LARGEUR = 480;
const HAUTEUR = 852;
/** Image où le ballon est dans le filet. */
const DEDANS = 9;

/** Le ballon avance avec le défilement de la page et rentre dans le panier. */
export function PanierDefile() {
  const zone = useRef<HTMLElement>(null);
  const toile = useRef<HTMLCanvasElement>(null);
  const [rentre, setRentre] = useState(false);

  useEffect(() => {
    const el = zone.current;
    const ctx = toile.current?.getContext("2d");
    if (!el || !ctx) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const image = new Image();
    let prete = false;
    let derniere = -1;
    let attente = 0;
    const dessine = () => {
      attente = 0;
      if (!prete) return;
      const r = el.getBoundingClientRect();
      const course = r.height - window.innerHeight;
      const avance = course > 0 ? Math.max(0, Math.min(1, -r.top / course)) : 1;
      // Un petit temps avant le tir et après le panier, pour laisser lire.
      const n = Math.round(Math.max(0, Math.min(1, (avance - 0.06) / 0.84)) * (IMAGES - 1));
      if (n === derniere) return;
      derniere = n;
      ctx.drawImage(image, (n % COLONNES) * LARGEUR, Math.floor(n / COLONNES) * HAUTEUR, LARGEUR, HAUTEUR, 0, 0, LARGEUR, HAUTEUR);
      setRentre(n >= DEDANS);
    };
    const demande = () => { if (!attente) attente = requestAnimationFrame(dessine); };
    // Les images ne sont chargées qu'à l'approche de la section.
    const vue = new IntersectionObserver(([entree]) => {
      if (!entree?.isIntersecting) return;
      vue.disconnect();
      image.onload = () => { prete = true; demande(); };
      image.src = planche;
    }, { rootMargin: "1200px 0px" });
    vue.observe(el);
    window.addEventListener("scroll", demande, { passive: true });
    window.addEventListener("resize", demande);
    return () => {
      vue.disconnect();
      image.onload = null;
      cancelAnimationFrame(attente);
      window.removeEventListener("scroll", demande);
      window.removeEventListener("resize", demande);
    };
  }, []);

  return (
    <section ref={zone} className="c-panier">
      <div className="c-panier-fixe">
        <div className="c-in c-panier-grille">
          <div className="c-pile">
            <h2 className="c-h c-h1" aria-label="Fais défiler, ça rentre">
              <span aria-hidden="true">Fais défiler.</span>
              <span aria-hidden="true" className={rentre ? "c-rentre c-oui" : "c-rentre"}>Ça rentre.</span>
            </h2>
            <p className="c-gros c-doux">40 exercices de tir prêts à animer, seul, à deux ou en équipe.</p>
            <Link to="/coach" search={{ book: "tir" }} className="c-bt c-plein" style={{ width: "fit-content" }}>Voir le Book Tir</Link>
          </div>
          <canvas ref={toile} width={LARGEUR} height={HAUTEUR} role="img" aria-label="Un ballon de basket rentre dans le panier quand on fait défiler la page" style={{ backgroundImage: `url(${affiche})` }} />
        </div>
      </div>
    </section>
  );
}
