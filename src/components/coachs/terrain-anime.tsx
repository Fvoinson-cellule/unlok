import { useEffect, useRef, useState } from "react";

type Point = [number, number];
type Joueur = 1 | 2 | 3;
type Cote = 0 | 1;
const JOUEURS: Joueur[] = [1, 2, 3];
// Repères de chaque côté : place du porteur, panier et endroit du tir.
const COTES = [{ x: 84, panier: 42, tir: 182 }, { x: 516, panier: 558, tir: 418 }] as const;
// Course, passe, tir, rebond, pause (en millisecondes).
const DUREES = [1150, 480, 620, 560, 260];
const NOIR = "#0A0A0A";
const BLANC = "#FAF8F5";

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const courbe = (a: Point, b: Point, t: number, h: number): Point => [mix(a[0], b[0], t), mix(a[1], b[1], t) + h * 4 * t * (1 - t)];

/** L'exercice Passeur opposé (fiche 05 du Book Tir), joué en boucle. */
export function TerrainAnime() {
  const svg = useRef<SVGSVGElement>(null);
  const [joue, setJoue] = useState(true);
  const [texte, setTexte] = useState("Le 3 choisit un côté, attrape le ballon du 1, tire et prend son rebond.");
  const actif = useRef(true);
  const relance = useRef<() => void>(() => {});

  useEffect(() => {
    const racine = svg.current;
    if (!racine) return;
    const un = <T extends Element>(sel: string) => racine.querySelector<T>(sel)!;
    const pions: Record<Joueur, SVGGElement> = { 1: un('[data-j="1"]'), 2: un('[data-j="2"]'), 3: un('[data-j="3"]') };
    const ballons = [un<SVGCircleElement>('[data-b="0"]'), un<SVGCircleElement>('[data-b="1"]')] as const;
    const paniers = [un<SVGCircleElement>('[data-p="0"]'), un<SVGCircleElement>('[data-p="1"]')] as const;
    const trace = un<SVGPathElement>("[data-trace]");
    const pos: Record<Joueur, Point> = { 1: [COTES[0].x, 160], 2: [COTES[1].x, 160], 3: [300, 160] };
    const porteurs: [Joueur, Joueur] = [1, 2];
    let coureur: Joueur = 3;
    let cote: Cote = 0;
    let premier = true;
    let depart: Point = [300, 160];
    let phase = 0;
    let debut = 0;
    let image = 0;
    let visible = true;
    let ecoule = 0;

    const pose = (n: Joueur, x: number, y: number, court: boolean) => {
      pos[n] = [x, y];
      pions[n].setAttribute("transform", `translate(${x} ${y})`);
      pions[n].firstElementChild?.setAttribute("fill", court ? NOIR : BLANC);
      pions[n].lastElementChild?.setAttribute("fill", court ? BLANC : NOIR);
    };
    const ballon = (i: Cote, p: Point, r = 8) => {
      ballons[i].setAttribute("cx", String(p[0]));
      ballons[i].setAttribute("cy", String(p[1]));
      ballons[i].setAttribute("r", String(r));
    };
    const main = (n: Joueur): Point => [pos[n][0] + (pos[n][0] < 300 ? 17 : -17), pos[n][1] - 13];
    const dessine = (t: number) => {
      const s = COTES[cote];
      const autre: Cote = cote ? 0 : 1;
      const h = porteurs[cote];
      const e = ease(t);
      const cible: Point = [s.tir, 160];
      const haut = premier ? 0 : cote ? 95 : -95;
      for (const n of JOUEURS) if (n !== coureur) pose(n, pos[n][0], pos[n][1], false);
      ballon(autre, main(porteurs[autre]));
      if (phase === 0) {
        const p = courbe(depart, cible, e, haut);
        pose(coureur, p[0], p[1], true);
        ballon(cote, main(h));
        trace.setAttribute("d", `M${depart}` + Array.from({ length: 20 }, (_, i) => `L${courbe(depart, cible, (e * (i + 1)) / 20, haut)}`).join(""));
      } else if (phase === 1) {
        pose(coureur, cible[0], cible[1], true);
        const a = main(h);
        const b = main(coureur);
        ballon(cote, [mix(a[0], b[0], e), mix(a[1], b[1], e)]);
      } else if (phase === 2) {
        pose(coureur, cible[0], cible[1], true);
        ballon(cote, courbe(main(coureur), [s.panier, 160], t, 0), 8 + 9 * Math.sin(Math.PI * t));
      } else if (phase === 3) {
        trace.setAttribute("d", "");
        pose(h, s.x, mix(160, cote ? 96 : 224, e), false);
        pose(coureur, mix(cible[0], s.x, e), 160, true);
        const b = main(coureur);
        ballon(cote, [mix(s.panier, b[0], e), mix(160, b[1], e)]);
        paniers[cote].setAttribute("r", String(9 + 7 * Math.sin(Math.PI * t)));
      } else {
        pose(coureur, s.x, 160, true);
        ballon(cote, main(coureur));
      }
    };
    const suite = () => {
      phase += 1;
      if (phase < DUREES.length) return;
      phase = 0;
      const h = porteurs[cote];
      porteurs[cote] = coureur;
      coureur = h;
      depart = [pos[h][0], pos[h][1]];
      cote = cote ? 0 : 1;
      premier = false;
      setTexte(`Le ${coureur} court à l'opposé, attrape le ballon du ${porteurs[cote]}, tire et prend son rebond.`);
    };
    const boucle = (maintenant: number) => {
      image = 0;
      if (!actif.current || !visible) {
        ecoule = maintenant - debut;
        return;
      }
      let t = (maintenant - debut) / (DUREES[phase] ?? 1);
      if (t >= 1) {
        dessine(1);
        suite();
        debut = maintenant;
        t = 0;
      }
      dessine(Math.max(0, t));
      image = requestAnimationFrame(boucle);
    };
    const demarre = () => {
      if (image || !actif.current || !visible) return;
      debut = performance.now() - ecoule;
      image = requestAnimationFrame(boucle);
    };
    relance.current = demarre;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      actif.current = false;
      setJoue(false);
    }
    dessine(0);
    // Hors de l'écran, l'animation s'arrête pour économiser la batterie.
    const vue = new IntersectionObserver(([entree]) => {
      visible = entree?.isIntersecting ?? true;
      demarre();
    });
    vue.observe(racine);
    return () => {
      vue.disconnect();
      cancelAnimationFrame(image);
    };
  }, []);

  const bascule = () => {
    actif.current = !actif.current;
    setJoue(actif.current);
    relance.current();
  };

  return (
    <div className="c-fiche">
      <div className="c-tete"><b>05</b><h2 className="c-h c-h3">Passeur opposé</h2></div>
      <dl className="c-infos">
        <div><dt>Durée</dt><dd>8 minutes</dd></div>
        <div><dt>Joueurs</dt><dd>groupes de 3</dd></div>
        <div><dt>Matériel</dt><dd>2 ballons par groupe</dd></div>
      </dl>
      <svg ref={svg} viewBox="0 0 600 320" role="img" aria-label="Exercice Passeur opposé joué sur un terrain : trois joueurs et deux ballons" className="block h-auto w-full">
        <g fill="none" stroke="#8d8982" strokeWidth="1.5">
          <path d="M10 10H590V310H10ZM300 10V310M10 105H120V215H10M590 105H480V215H590M10 30H60A132 132 0 0 1 60 290H10M590 30H540A132 132 0 0 0 540 290H590" />
          <circle cx="300" cy="160" r="38" />
        </g>
        <path d="M30 138V182M570 138V182" stroke={NOIR} strokeWidth="4" />
        <g fill="none" stroke="#FD4005" strokeWidth="3">
          <circle data-p="0" cx="42" cy="160" r="9" />
          <circle data-p="1" cx="558" cy="160" r="9" />
          <path data-trace="" strokeLinecap="round" />
        </g>
        {JOUEURS.map((n) => (
          <g key={n} data-j={n} transform={`translate(${n === 1 ? 84 : n === 2 ? 516 : 300} 160)`}>
            <circle r="17" fill={n === 3 ? NOIR : BLANC} stroke={NOIR} strokeWidth="2.5" />
            <text textAnchor="middle" dominantBaseline="central" fontWeight="600" fontSize="16" fill={n === 3 ? BLANC : NOIR}>{n}</text>
          </g>
        ))}
        <circle data-b="0" cx="101" cy="147" r="8" fill="#FD4005" stroke={NOIR} strokeWidth="2" />
        <circle data-b="1" cx="499" cy="147" r="8" fill="#FD4005" stroke={NOIR} strokeWidth="2" />
      </svg>
      <div className="c-leg">
        <p>{texte}</p>
        <button type="button" className="c-pause" onClick={bascule} aria-label={joue ? "Mettre l'animation en pause" : "Lancer l'animation"}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d={joue ? "M2 1h4v14H2zM10 1h4v14h-4z" : "M3 1l12 7-12 7z"} /></svg>
        </button>
      </div>
    </div>
  );
}
