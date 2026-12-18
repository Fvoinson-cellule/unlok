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

// Transition 2c1 (fiche P10 du Book RAMP), mêmes positions et mêmes courses que sur la fiche.
const LIGNES: readonly Trait[] = [
  ["M113 697C380 694 660 699 928 695C930 840 926 990 929 1133C650 1136 380 1130 111 1134C114 990 110 840 113 694"],
  ["M520 697C522 840 518 990 521 1132", 0.2],
  ["M468 915C466 846 572 842 573 914C574 986 470 986 468 910", 0.3],
  ["M112 722L199 721C405 770 406 1060 200 1107L113 1106", 0.4],
  ["M928 722L841 721C635 770 634 1060 840 1107L927 1106", 0.4],
  ["M112 844C170 841 225 845 281 842C279 890 283 940 280 986C225 988 170 984 112 987", 0.5],
  ["M928 844C870 841 815 845 759 842C761 890 757 940 760 986C815 988 870 984 928 987", 0.5],
  ["M281 862C350 862 352 966 281 967", 0.6],
  ["M759 862C690 862 688 966 759 967", 0.6],
];
const PIONS: readonly Trait[] = [
  ["M148 889C150 906 146 924 149 941", 0.6], ["M165 914C164 904 151 905 152 915C153 925 166 923 165 912", 0.65],
  ["M892 889C890 906 894 924 891 941", 0.6], ["M889 914C888 904 875 905 876 915C877 925 890 923 889 912", 0.65],
  // Les deux attaquants, le nouvel attaquant, puis le défenseur en croix.
  ["M259 825C257 806 226 808 228 829C230 849 262 846 260 823", 0.8],
  ["M259 1000C257 981 226 983 228 1004C230 1024 262 1021 260 998", 0.9],
  ["M297 1085C295 1066 264 1068 266 1089C268 1109 300 1106 298 1083", 1],
  ["M308 900L336 929", 1.1], ["M337 900L307 928", 1.15],
  // La passe, en pointillés.
  ["M258 848V862", 1.3], ["M258 874V888", 1.35], ["M257 900V914", 1.4], ["M258 926V940", 1.45], ["M258 952V976", 1.5], ["M250 968L258 979L266 968", 1.6],
  // Le défenseur et le nouvel attaquant repartent à deux.
  ["M347 900C520 872 750 850 850 899", 1.8], ["M834 884L852 900L830 906", 2.4],
  ["M300 1074C450 1032 610 990 766 959", 1.9], ["M748 950L768 958L754 974", 2.5],
];
// Le dernier attaquant revient défendre.
const RETOUR: readonly Trait[] = [["M257 1019C400 975 550 948 708 927", 2.1], ["M692 916L711 926L697 941", 2.7]];

/** Un vrai exercice, dessiné à la main derrière le titre de l'accueil. */
export function Plaquette() {
  const cadre = "100 684 840 461";
  return (
    <div className="c-plaquette" aria-hidden="true">
      <Dessin className="c-lignes" viewBox={cadre} direct traits={LIGNES} />
      <Dessin className="c-pions" viewBox={cadre} direct traits={PIONS} />
      <Dessin className="c-retour" viewBox={cadre} direct traits={RETOUR} />
    </div>
  );
}
