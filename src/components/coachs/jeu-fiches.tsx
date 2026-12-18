import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

type Fiche = { src: string; alt: string };

/** Les fiches du book, une par une et en entier. On glisse, on clique ou on utilise les flèches. */
export function JeuFiches({ fiches }: { fiches: readonly Fiche[] }) {
  const [active, setActive] = useState(0);
  const [glisse, setGlisse] = useState(0);
  const depart = useRef<number | null>(null);
  const bouge = useRef(false);
  const total = fiches.length;
  const va = (n: number) => setActive(((n % total) + total) % total);

  const prend = (e: PointerEvent) => { depart.current = e.clientX; bouge.current = false; };
  const suit = (e: PointerEvent) => {
    if (depart.current === null) return;
    const ecart = e.clientX - depart.current;
    if (Math.abs(ecart) > 6) bouge.current = true;
    setGlisse(ecart);
  };
  const lache = () => {
    if (depart.current === null) return;
    if (glisse < -45) va(active + 1);
    if (glisse > 45) va(active - 1);
    depart.current = null;
    setGlisse(0);
  };
  const touche = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") { e.preventDefault(); va(active + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); va(active - 1); }
  };

  return (
    <div className="c-jeu" role="group" aria-roledescription="carrousel" aria-label="Fiches du book" tabIndex={0} onKeyDown={touche}>
      <div className={depart.current === null ? "c-jeu-pile" : "c-jeu-pile c-en-main"} onPointerDown={prend} onPointerMove={suit} onPointerUp={lache} onPointerLeave={lache} onPointerCancel={lache}>
        {fiches.map((fiche, i) => {
          // Place par rapport à la fiche active : 0 devant, -1 à gauche, 1 à droite.
          let place = (i - active + total) % total;
          if (place > total / 2) place -= total;
          const devant = place === 0;
          const x = place * 38;
          return (
            <img
              key={fiche.src}
              src={fiche.src}
              alt={devant ? fiche.alt : ""}
              aria-hidden={!devant}
              draggable={false}
              onClick={() => { if (!devant && !bouge.current) va(i); }}
              style={{
                zIndex: 10 - Math.abs(place),
                transform: `translateX(calc(${x}% + ${devant ? glisse : glisse * 0.3}px)) rotate(${place * 4 + (devant ? glisse * 0.015 : 0)}deg) scale(${devant ? 1 : 0.86})`,
                cursor: devant ? "grab" : "pointer",
              }}
            />
          );
        })}
      </div>
      <div className="c-jeu-bas">
        <button type="button" onClick={() => va(active - 1)} aria-label="Fiche précédente"><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><path d="M12.5 4 6.5 10l6 6" /></svg></button>
        <p aria-live="polite"><b>{(fiches[active]?.alt ?? "").replace("Fiche ", "")}</b><span>{active + 1} sur {total}</span></p>
        <button type="button" onClick={() => va(active + 1)} aria-label="Fiche suivante"><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><path d="m7.5 4 6 6-6 6" /></svg></button>
      </div>
    </div>
  );
}
