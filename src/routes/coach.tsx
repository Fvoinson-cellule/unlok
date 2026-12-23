import { canonicalHead, bookCatalogStructuredData } from "@/lib/seo";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useBookClock } from "@/hooks/use-book-clock";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { ExtraitVideoForm } from "@/components/extrait-video-form";
import { JeuFiches } from "@/components/coachs/jeu-fiches";
import { Entoure } from "@/components/coachs/tableau";
import { ReviewsSection } from "@/components/reviews-section";
import { CheckoutForm, BookDownload } from "@/components/book-checkout";
import { videoSource } from "@/lib/extrait-video.schema";
import { BOOKS, BOOK_PACK, formatBookPrice, packOffer, TIR_PROMO_LABEL, isTirPromo, isBlackFriday, type BookKey, type BookProduct } from "@/lib/pricing";
import fiche04 from "@/assets/coachs/fiche-04.jpg";
import fiche05 from "@/assets/coachs/fiche-05.jpg";
import ficheFontaine from "@/assets/coachs/fiche-fontaine.jpg";
import ficheP10 from "@/assets/coachs/fiche-p10.jpg";
import ficheR6 from "@/assets/coachs/fiche-r6.jpg";
import ficheLoup from "@/assets/coachs/fiche-loup.jpg";
import telTir from "@/assets/coachs/tel-tir.jpg";
import telRamp from "@/assets/coachs/tel-ramp.jpg";

type CoachSearch = { book?: BookKey | undefined; product?: BookProduct | undefined; session_id?: string | undefined; src?: string | undefined };

export const Route = createFileRoute("/coach")({
  staticData: { sitemap: true },
  head: () => ({
    links: canonicalHead("/coach").links,
    scripts: [{ type: "application/ld+json", children: JSON.stringify(bookCatalogStructuredData()) }],
    meta: [
      ...canonicalHead("/coach").meta,
      { title: "Books pour coachs · RAMP, Tir et pack · Unlok" },
      { name: "description", content: "Books RAMP et Tir pour préparer tes entraînements : extraits PDF gratuits et vidéos, Book Tir, Book RAMP et pack des deux books." },
      { property: "og:title", content: "Books RAMP et Tir pour coachs · Unlok" },
      { property: "og:description", content: "80 exercices prêts à l'emploi, deux extraits gratuits et un pack des deux books." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): CoachSearch => ({
    src: videoSource(search["src"]),
    book: search["book"] === "tir" ? "tir" : search["book"] === "ramp" ? "ramp" : undefined,
    product: search["product"] === "pack" || search["product"] === "tir" || search["product"] === "ramp" ? search["product"] : undefined,
    session_id: typeof search["session_id"] === "string" ? search["session_id"] : undefined,
  }),
  component: Coach,
});

const CONTENT = {
  tir: {
    title: "40 exercices de tir",
    description: "Des fiches prêtes à animer, tirées de mes séances. Pour tous les niveaux, jeunes et seniors.",
    offer: "40 exercices de tir et la boîte à outils de 10 leviers. PDF de 44 pages.",
    excerpt: "3 exercices en PDF pour tes séances, avec leur vidéo.",
    photo: telTir,
    photoAlt: "La fiche Passeur opposé ouverte sur un téléphone au gymnase",
    sheets: [
      { src: fiche05, alt: "Fiche Passeur opposé" },
      { src: fiche04, alt: "Fiche Contrat de tir" },
      { src: ficheFontaine, alt: "Fiche Fontaine de tir" },
    ],
    steps: [
      ["Précision et rythme", "14 exercices pour travailler la gestuelle, la répétition et le rythme, seul ou à deux."],
      ["Tir sous opposition", "15 exercices pour lire son défenseur et tirer sous pression."],
      ["Tir en équipe et jeux", "11 jeux compétitifs pour tirer sous la pression du score et des coéquipiers."],
      ["Boîte à outils", "10 leviers pour faire évoluer chaque exercice."],
    ],
  },
  ramp: {
    title: "40 échauffements RAMP",
    description: "Ton échauffement prêt à l'emploi : des fiches tirées de mes séances, pour toutes les catégories.",
    offer: "40 exercices d'échauffement, 10 pour chaque lettre R, A, M, P. PDF de 40 pages.",
    excerpt: "Un échauffement défensif complet en PDF, avec sa vidéo.",
    photo: telRamp,
    photoAlt: "La fiche Degomball ouverte sur un téléphone au gymnase",
    sheets: [
      { src: ficheP10, alt: "Fiche Transition 2c1" },
      { src: ficheR6, alt: "Fiche Degomball" },
      { src: ficheLoup, alt: "Fiche Loup ballon" },
    ],
    steps: [
      ["R, élever", "Faire monter la température, le rythme cardiaque et l'attention."],
      ["A, activer", "Réveiller les muscles qui vont travailler pendant la séance."],
      ["M, mobiliser", "Rendre de l'amplitude aux hanches, aux chevilles et aux épaules."],
      ["P, préparer au jeu", "Monter en intensité avec des gestes proches du jeu."],
    ],
  },
} as const;

const formatEuros = (cents: number) => `${(cents / 100).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;

function Coach() {
  const navigate = useNavigate();
  const search = Route.useSearch();
  const book = search.book ?? "ramp";
  const content = CONTENT[book];
  const returnedProduct = search.product ?? book;
  const now = useBookClock();
  const blackFriday = isBlackFriday(now);
  const promo = isTirPromo(now);
  const packDiscount = blackFriday || promo;
  const bookDiscount = blackFriday || (book === "tir" && promo);
  const offerLabel = blackFriday ? "Offre Black Friday jusqu’au 30 novembre" : TIR_PROMO_LABEL;

  // Retour de paiement : on montre tout de suite le téléchargement.
  useEffect(() => {
    if (search.session_id) document.getElementById(returnedProduct === "pack" ? "pack" : "acheter")?.scrollIntoView();
  }, [search.session_id, returnedProduct]);

  return (
    <div className="min-h-screen bg-background font-body text-foreground antialiased selection:bg-primary/20">
      <SiteNav />
      <main className="coachs">
        <section className="c-in c-hero">
          <div className="c-pile" style={{ gap: 26 }}>
            <div className="c-onglets" role="tablist" aria-label="Choisir un book">
              {(["tir", "ramp"] as const).map((key) => (
                <Link key={key} to="/coach" search={{ book: key, src: search.src }} resetScroll={false} role="tab" aria-selected={book === key}>{BOOKS[key].label}</Link>
              ))}
            </div>
            <h1 className="c-h c-h1">{content.title}</h1>
            <p className="c-gros c-doux">{content.description}</p>
            <div className="c-rang">
              <a href="#acheter" className="c-bt c-plein">Acheter le {BOOKS[book].label}, {formatBookPrice(book, now)}</a>
              <a href="#extrait" className="c-bt">Extrait gratuit</a>
            </div>
          </div>
          <img src={content.photo} alt={content.photoAlt} className="w-full rounded object-cover" style={{ maxHeight: 620 }} />
        </section>

        <section className="c-band c-clair">
          <div className="c-in c-duo c-vitrine">
            <JeuFiches key={book} fiches={content.sheets} />
            <div className="c-pile c-centre">
              <h2 className="c-h c-h2 c-geant">Regarde les fiches</h2>
              <ul className="c-liste">{content.steps.map(([name, text]) => <li key={name}><b>{name}</b><span className="c-doux">{text}</span></li>)}</ul>
            </div>
          </div>
        </section>

        <section className="c-band">
          <div className="c-in c-pile" style={{ gap: 40 }}>
            <h2 className="c-h c-h2">Choisis ta formule</h2>
            <div className="c-offres">
              <div className="c-offre" id="acheter">
                <h3 className="c-h c-h3">{BOOKS[book].label}</h3>
                <div><span className="c-prix">{formatBookPrice(book, now)}</span> {bookDiscount && <del>{BOOKS[book].regularPrice}</del>}</div>
                {bookDiscount && <p className="font-semibold text-primary">{offerLabel}</p>}
                <p className="c-doux">{content.offer}</p>
                {search.session_id && returnedProduct === book
                  ? <BookDownload product={book} sessionId={search.session_id} />
                  : <CheckoutForm key={book} product={book} currentBook={book} />}
              </div>
              <div className="c-offre c-fort" id="pack">
                <h3 className="c-h c-h3">Pack Tir + RAMP</h3>
                <div><span className="c-prix"><Entoure>{formatEuros(packOffer(now).cents)}</Entoure></span> <del>{packDiscount ? BOOK_PACK.formerPrice : "29,80 €"}</del></div>
                {packOffer(now).code && <p className="font-semibold text-primary">Code {packOffer(now).code} déjà ajouté</p>}
                {packDiscount && <p className="font-semibold text-primary">{offerLabel}</p>}
                <p className="c-doux">Les deux books, 80 fiches en PDF. 29,80 € achetés séparément.</p>
                {search.session_id && returnedProduct === "pack"
                  ? <BookDownload product="pack" sessionId={search.session_id} />
                  : <CheckoutForm product="pack" currentBook={book} />}
              </div>
            </div>
            <p className="c-doux">PDF à télécharger tout de suite après le paiement.</p>
          </div>
        </section>

        <section className="c-band c-filet" id="extrait">
          <div className="c-in c-duo">
            <div className="c-pile c-centre">
              <h2 className="c-h c-h2">Teste avant d'acheter</h2>
              <p className="c-gros c-doux">{content.excerpt}</p>
            </div>
            <ExtraitVideoForm key={book} book={book} source={search.src} label="Télécharger le PDF de l’extrait" consentSubject="l’extrait PDF et sa vidéo" onUnlocked={() => navigate({ to: book === "tir" ? "/extrait-tir" : "/extrait-ramp", search: { src: videoSource(search.src) } })} />
          </div>
        </section>
      </main>
      <ReviewsSection key={book} topic={book} includeBookReviews />
      <SiteFooter />
    </div>
  );
}
