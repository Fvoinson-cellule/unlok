import { useEffect, useRef, useState } from "react";

const SEANCE = [
  { nom: "Échauffement RAMP", min: 20 },
  { nom: "Passe à 10 en 6 zones", min: 20 },
  { nom: "Transition évolutive", min: 15 },
  { nom: "Fontaine de tir", min: 20 },
];
const PAS = 80;

/** Illustration du mode terrain du Playbook : le chrono défile et la séance avance. */
export function ModeTerrain() {
  const cadre = useRef<HTMLDivElement>(null);
  const [pas, setPas] = useState(0);
  useEffect(() => {
    if (!cadre.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let visible = false;
    const vue = new IntersectionObserver(([entree]) => { visible = entree?.isIntersecting ?? false; });
    vue.observe(cadre.current);
    const id = window.setInterval(() => { if (visible && !document.hidden) setPas((p) => (p + 1) % (PAS * SEANCE.length)); }, 60);
    return () => { vue.disconnect(); window.clearInterval(id); };
  }, []);
  const etape = Math.floor(pas / PAS);
  const avance = (pas % PAS) / PAS;
  const reste = Math.round((SEANCE[etape]?.min ?? 0) * 60 * (1 - avance));
  return (
    <div ref={cadre} className="c-tel" role="img" aria-label="Illustration du mode terrain : le chrono et les exercices de la séance">
      <p className="c-h" style={{ fontSize: 30 }}>Séance offensive</p>
      <div className="c-chrono">{String(Math.floor(reste / 60)).padStart(2, "0")}:{String(reste % 60).padStart(2, "0")}</div>
      <div className="c-barre"><i style={{ width: `${avance * 100}%` }} /></div>
      <ul>{SEANCE.map((x, i) => <li key={x.nom} data-etat={i === etape ? "en cours" : i < etape ? "fini" : "à venir"}><span>{x.nom}</span><span>{x.min} min</span></li>)}</ul>
    </div>
  );
}
