import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { canonicalHead } from "@/lib/seo";
import { formatBookPrice } from "@/lib/pricing";
import { useBookClock } from "@/hooks/use-book-clock";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { TerrainAnime } from "@/components/coachs/terrain-anime";
import { Entoure, Fleche, Plaquette, Souligne } from "@/components/coachs/tableau";
import { TirageRamp } from "@/components/coachs/tirage-ramp";
import { ModeTerrain } from "@/components/coachs/mode-terrain";
import { AvisBooks } from "@/components/coachs/avis-books";
import fiche04 from "@/assets/coachs/fiche-04.jpg";
import fiche05 from "@/assets/coachs/fiche-05.jpg";
import ficheFontaine from "@/assets/coachs/fiche-fontaine.jpg";
import ficheR6 from "@/assets/coachs/fiche-r6.jpg";
import ficheP10 from "@/assets/coachs/fiche-p10.jpg";
import ficheLoup from "@/assets/coachs/fiche-loup.jpg";
import portrait from "@/assets/coachs/florian.webp";

const TITRE = "Unlok · Exercices et séances pour coachs de basket";
const DESCRIPTION = "80 exercices de basket prêts à animer dans deux books, tir et échauffement RAMP, et le Playbook pour construire tes séances et les dérouler au gymnase.";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => ({
    links: canonicalHead("/").links,
    meta: [
      ...canonicalHead("/").meta,
      { title: TITRE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITRE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Accueil,
});

const NOMS = ["Contrat de tir", "Passeur opposé", "Fontaine de tir", "Le pari", "Loup ballon", "Degomball", "Rondo", "Flag", "Touche basse", "Bras de fer debout", "Slide aux plots", "Escrime ballon", "Chasseur et chassé", "Transition 2c1"];

type Fiche = { src: string; nom: string };

/** Trois fiches (gauche, droite, centre) qui s'ouvrent quand elles arrivent à l'écran. */
function Eventail({ fiches }: { fiches: [Fiche, Fiche, Fiche] }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ouvre = () => {
      const r = ref.current?.getBoundingClientRect();
      if (r) ref.current?.style.setProperty("--e", String(Math.max(0.15, Math.min(1, (window.innerHeight - r.top) / (r.height * 1.1)))));
    };
    ouvre();
    window.addEventListener("scroll", ouvre, { passive: true });
    return () => window.removeEventListener("scroll", ouvre);
  }, []);
  return (
    <div ref={ref} className="c-eventail">
      {fiches.map((fiche) => <img key={fiche.nom} src={fiche.src} alt={`Fiche ${fiche.nom}`} loading="lazy" />)}
    </div>
  );
}

function Accueil() {
  const now = useBookClock();
  return (
    <div className="min-h-screen bg-background antialiased selection:bg-primary/20">
      <SiteNav />
      <main className="coachs">
        <section className="c-tableau">
          <Plaquette />
          <div className="c-in c-pile" style={{ gap: 34 }}>
            <h1 className="c-h"><span>Tu ouvres. </span><span>Tu choisis. </span><span><Souligne direct>Tu fais.</Souligne></span></h1>
            <p className="c-gros c-doux">80 exercices de basket prêts à animer dans deux books, et une application pour construire tes séances et les dérouler au gymnase.</p>
            <div className="c-rang">
              <Link to="/coach" search={{ book: "tir" }} className="c-bt c-plein">Voir les books</Link>
              <a href="#playbook" className="c-bt">Découvrir le Playbook</a>
            </div>
          </div>
        </section>

        <div className="c-defile" aria-hidden="true"><div>{[...NOMS, ...NOMS].map((nom, i) => <span key={i}>{nom}</span>)}</div></div>

        <section className="c-band">
          <div className="c-in c-duo c-jouee">
            <div className="c-pile c-centre">
              <h2 className="c-h c-h2">Vois l'exercice <Souligne>en mouvement</Souligne></h2>
              <p className="c-gros c-doux">Le Passeur opposé, une des 40 fiches du Book Tir. Trois joueurs, deux ballons, et ça s'enchaîne.</p>
            </div>
            <TerrainAnime />
          </div>
        </section>

        <section className="c-clair">
          <div className="c-in c-pile" style={{ paddingBlock: "clamp(60px,9vw,120px) clamp(32px,4vw,56px)" }}>
            <h2 className="c-h c-h2 c-geant">Deux books, 80 fiches</h2>
            <p className="c-gros c-doux">Chaque fiche suit la même structure : le but, la durée, le matériel, les consignes et les évolutions. Tu trouves ce qu'il te faut en quelques secondes.</p>
          </div>
          <div className="c-pans">
            <article className="c-pan">
              <h3 className="c-h" aria-label="Book Tir">Tir</h3>
              <Eventail fiches={[{ src: fiche04, nom: "Contrat de tir" }, { src: ficheFontaine, nom: "Fontaine de tir" }, { src: fiche05, nom: "Passeur opposé" }]} />
              <p className="c-doux">40 exercices de tir pour tous les niveaux, jeunes et seniors, et une boîte à outils de 10 leviers pour les faire évoluer.</p>
              <div className="c-rang" style={{ gap: 22 }}><span className="c-prix">{formatBookPrice("tir", now)}</span><Link to="/coach" search={{ book: "tir" }} className="c-bt c-plein">Voir le Book Tir</Link></div>
            </article>
            <article className="c-pan c-nuit">
              <h3 className="c-h" aria-label="Book RAMP">Ramp</h3>
              <Eventail fiches={[{ src: ficheP10, nom: "Transition 2c1" }, { src: ficheLoup, nom: "Loup ballon" }, { src: ficheR6, nom: "Degomball" }]} />
              <p className="c-doux">40 échauffements, 10 pour chaque lettre. Tu en prends un par lettre et ton échauffement est prêt.</p>
              <div className="c-rang" style={{ gap: 22 }}><span className="c-prix">{formatBookPrice("ramp", now)}</span><Link to="/coach" search={{ book: "ramp" }} className="c-bt">Voir le Book RAMP</Link></div>
            </article>
          </div>
        </section>

        <section className="c-band c-clair">
          <div className="c-in">
            <div className="c-pile">
              <h2 className="c-h c-h2 c-geant">Tire ton échauffement</h2>
              <p className="c-gros c-doux">Un exercice par lettre, dans l'ordre R, A, M, P. Essaie avec quelques exercices du book.</p>
            </div>
            <TirageRamp />
          </div>
        </section>

        <section className="c-band" id="playbook">
          <div className="c-in c-duo">
            <div className="c-pile c-centre">
              <h2 className="c-h c-h2">Le Playbook, ta séance en <Souligne>mode terrain</Souligne></h2>
              <p className="c-gros c-doux">Tu construis ton entraînement phase par phase, puis tu le déroules au gymnase avec le chrono, même sans réseau.</p>
              <dl className="c-atouts">
                <div><dt>Bibliothèque</dt><dd>Chaque exercice créé se réinsère en un geste.</dd></div>
                <div><dt>Effectif</dt><dd>Tes joueurs, leurs fiches et la présence en un toucher.</dd></div>
                <div><dt>Planification</dt><dd>Tes cycles et tes objectifs de la saison sous les yeux.</dd></div>
              </dl>
              <div className="c-rang" style={{ gap: 20 }}>
                <a href="https://playbook.unlokbasketball.com/auth" className="c-bt c-plein">Créer mon compte coach</a>
                <span className="c-doux">14 jours d'essai, puis 9 € par mois</span>
              </div>
            </div>
            <div className="c-centre"><ModeTerrain /></div>
          </div>
        </section>

        <AvisBooks />

        <section className="c-band" style={{ overflow: "hidden" }}>
          <div className="c-in c-duo">
            <img src={portrait} alt="Florian Voinson, coach et créateur d'Unlok" className="c-portrait" loading="lazy" />
            <div className="c-pile c-centre">
              <h2 className="c-h c-h2">Fait par un <Entoure>coach</Entoure></h2>
              <p className="c-gros">Je m'appelle Florian Voinson. J'entraîne depuis mes 17 ans, des U5 jusqu'au niveau NF3.</p>
              <p className="c-doux">Les fiches sont tirées de mes séances. BPJEPS et DETB.</p>
            </div>
          </div>
        </section>

        <section className="c-band c-clair">
          <div className="c-in c-duo">
            <div className="c-pile c-centre">
              <h2 className="c-h c-h2">Teste avant d'acheter</h2>
              <p className="c-gros c-doux">Choisis ton extrait, entre ton email et télécharge le PDF.</p>
              <Fleche />
            </div>
            <div className="c-pile c-centre">
              <Link to="/extrait-tir" className="c-bt c-plein" style={{ justifyContent: "space-between", gap: 16 }}><span>Extrait Book Tir</span><span>3 exercices</span></Link>
              <Link to="/extrait-ramp" className="c-bt" style={{ justifyContent: "space-between", gap: 16 }}><span>Extrait Book RAMP</span><span>1 échauffement complet</span></Link>
            </div>
          </div>
        </section>

        <section className="c-band" style={{ paddingBlock: 56 }}>
          <div className="c-in c-rang" style={{ justifyContent: "space-between", gap: 24 }}>
            <div className="c-pile" style={{ gap: 8 }}>
              <h2 className="c-h c-h3">Tu es joueur ou parent ?</h2>
              <p className="c-doux">Coaching individuel en Alsace, de 1 à 4 joueurs. Séance d'essai de 60 minutes à 25 €.</p>
            </div>
            <Link to="/coaching" className="c-bt">Voir le coaching</Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
