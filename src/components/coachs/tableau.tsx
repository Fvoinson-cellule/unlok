import { useEffect, useRef, type ReactNode } from "react";

/** Un trait : son tracé, puis le moment où il commence (en secondes). */
type Trait = readonly [trace: string, debut?: number];

/** Dessin à la main qui se trace quand il arrive à l'écran, ou dès l'affichage de la page avec `direct`. Décoratif. */
function Dessin({ traits, viewBox, className, etire = false, direct = false }: { traits: readonly Trait[]; viewBox: string; className: string; etire?: boolean; direct?: boolean }) {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || direct) return;
    const vue = new IntersectionObserver(([entree]) => {
      if (!entree?.isIntersecting) return;
      el.classList.add("c-vu");
      vue.disconnect();
    }, { threshold: 0.5 });
    vue.observe(el);
    return () => vue.disconnect();
  }, [direct]);
  return (
    <svg ref={ref} viewBox={viewBox} className={`c-main ${direct ? "c-direct" : "c-attend"} ${className}`} preserveAspectRatio={etire ? "none" : "xMidYMid meet"} aria-hidden="true">
      {traits.map(([d, debut = 0]) => <path key={d} d={d} pathLength={1} style={direct ? { animationDelay: `${debut}s` } : { transitionDelay: `${debut}s` }} />)}
    </svg>
  );
}

/** Souligne un ou deux mots d'un titre. */
export function Souligne({ children, direct = false }: { children: ReactNode; direct?: boolean }) {
  return <span className="c-mot">{children}<Dessin className="c-souligne" viewBox="0 0 400 30" etire direct={direct} traits={[["M4 18C90 6 180 8 250 12S360 20 396 8", 0.2]]} /></span>;
}

/** Entoure un mot, une lettre ou un prix. */
export function Entoure({ children }: { children?: ReactNode }) {
  return <span className="c-mot">{children}<Dessin className="c-entoure" viewBox="0 0 110 100" etire traits={[["M60 5C20 0-2 30 4 58C12 98 78 106 100 70C118 36 88 2 48 8", 0.2]]} /></span>;
}

/** Flèche qui part du texte vers ce qu'il y a à faire. */
export function Fleche() {
  return <Dessin className="c-fleche" viewBox="0 0 220 90" traits={[["M8 70C50 20 110 14 204 44", 0.2], ["M172 18L206 45L168 68", 0.9]]} />;
}

const LIGNES: readonly Trait[] = [
  ["M1425 262C1300 256 1180 259 1042 255C1037 380 1045 500 1040 612C1170 606 1300 613 1428 608"],
  ["M1426 62C1340 58 1180 70 1050 160C900 265 850 420 905 590C960 740 1150 822 1428 810", 0.3],
];
const PIONS: readonly Trait[] = [
  ["M1388 372C1391 410 1386 450 1389 494", 0.5],
  ["M1380 430C1378 406 1336 404 1332 430C1330 458 1376 460 1380 432", 0.6],
  ["M962 196L1022 262", 0.8], ["M1024 198L960 260", 0.9], ["M1136 642L1194 706", 1], ["M1196 640L1134 704", 1.1],
  ["M846 700C808 696 796 742 828 762C864 782 898 742 878 714C870 702 856 698 842 702", 1.2],
  ["M1180 120C1142 116 1130 162 1162 182C1198 202 1232 162 1212 134C1204 122 1190 118 1176 122", 1.3],
  // La course du joueur du haut, en pointillés.
  ["M1164 200L1159 218", 1.5], ["M1152 238L1144 256", 1.55], ["M1136 276L1129 294", 1.6], ["M1121 314L1115 332", 1.65], ["M1109 352L1104 370", 1.7], ["M1100 390L1097 408", 1.75],
];
const PASSE: readonly Trait[] = [["M888 706C960 640 980 560 1050 500C1130 432 1220 470 1302 440", 2], ["M1266 412L1306 438L1274 474", 2.7]];

/** Le système dessiné sur la plaquette, derrière le titre de l'accueil. */
export function Plaquette() {
  const cadre = "796 40 640 790";
  return (
    <div className="c-plaquette" aria-hidden="true">
      <Dessin className="c-lignes" viewBox={cadre} direct traits={LIGNES} />
      <Dessin className="c-pions" viewBox={cadre} direct traits={PIONS} />
      <Dessin className="c-passe" viewBox={cadre} direct traits={PASSE} />
    </div>
  );
}
