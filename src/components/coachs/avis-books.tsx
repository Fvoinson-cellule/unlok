import { useEffect, useState } from "react";
import { BOOK_REVIEW_TOPICS, bookReviewLabel, fetchApprovedReviews, type Review } from "@/lib/reviews";

/** Avis approuvés des books, texte exact. Rien ne s'affiche s'il n'y en a aucun. */
export function AvisBooks() {
  const [avis, setAvis] = useState<Review[]>([]);
  useEffect(() => {
    let actif = true;
    fetchApprovedReviews(BOOK_REVIEW_TOPICS).then((lignes) => { if (actif) setAvis(lignes); }).catch(() => {});
    return () => { actif = false; };
  }, []);
  if (!avis.length) return null;
  return (
    <section className="c-band c-clair">
      <div className="c-in c-pile" style={{ gap: 48 }}>
        <h2 className="c-h c-h2">Des coachs l'utilisent déjà</h2>
        <div className="c-avis">
          {avis.map((r) => (
            <figure key={r.id}>
              <blockquote>« {r.message} »</blockquote>
              <figcaption><b>{r.name}</b>{r.role && `, ${r.role}`}, sur le {bookReviewLabel(r.topic)}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
