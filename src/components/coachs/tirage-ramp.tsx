import { useEffect, useRef, useState } from "react";
import { Entoure } from "@/components/coachs/tableau";

const PHASES = [
  { lettre: "R", nom: "Élever", exercices: ["Loup ballon", "Degomball", "Rondo", "Flag"] },
  { lettre: "A", nom: "Activer", exercices: ["Touche basse", "Bras de fer debout", "Pompe pompe"] },
  { lettre: "M", nom: "Mobiliser", exercices: ["Slide aux plots", "Escrime ballon"] },
  { lettre: "P", nom: "Préparer au jeu", exercices: ["Chasseur et chassé", "Transition 2c1"] },
];

/** Tire un exercice par lettre parmi quelques exercices du Book RAMP. */
export function TirageRamp() {
  const [choix, setChoix] = useState(() => PHASES.map((p) => p.exercices[0] ?? ""));
  const [roule, setRoule] = useState(() => PHASES.map(() => false));
  const [sortie, setSortie] = useState(0);
  const minuteurs = useRef<number[]>([]);
  useEffect(() => () => minuteurs.current.forEach((id) => { window.clearInterval(id); window.clearTimeout(id); }), []);

  const tirer = () => {
    minuteurs.current = [];
    const calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    PHASES.forEach((phase, i) => {
      const autres = phase.exercices.filter((nom) => nom !== choix[i]);
      const final = autres[Math.floor(Math.random() * autres.length)] ?? "";
      const ecrire = (nom: string) => setChoix((avant) => avant.map((v, k) => (k === i ? nom : v)));
      if (calme) {
        ecrire(final);
        return;
      }
      setRoule((avant) => avant.map((v, k) => (k === i ? true : v)));
      let tour = 0;
      const rouleau = window.setInterval(() => {
        ecrire(phase.exercices[tour % phase.exercices.length] ?? "");
        tour += 1;
      }, 90);
      const fin = window.setTimeout(() => {
        window.clearInterval(rouleau);
        ecrire(final);
        setSortie(i);
        setRoule((avant) => avant.map((v, k) => (k === i ? false : v)));
      }, 600 + i * 380);
      minuteurs.current.push(rouleau, fin);
    });
  };

  return (
    <>
      <div className="c-ramp">
        {PHASES.map((p, i) => (
          <div key={p.lettre}><b>{sortie === i ? <Entoure>{p.lettre}</Entoure> : p.lettre}</b><small>{p.nom}</small><strong className={roule[i] ? "c-tire" : undefined}>{choix[i]}</strong></div>
        ))}
      </div>
      <button type="button" className="c-bt c-plein" onClick={tirer} disabled={roule.some(Boolean)}>Tirer un échauffement</button>
    </>
  );
}
