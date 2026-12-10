import { canonicalHead } from "@/lib/seo";
import { createFileRoute } from "@tanstack/react-router";
import { ExtraitVideoPage, type ExtraitVideoConfig } from "@/components/extrait-video-page";
import { validateExtraitSearch } from "@/lib/extrait-video.schema";
import videoAsset from "@/assets/extrait-tir.mp4.asset.json";
import pdfAsset from "@/assets/Extrait-Book-Tir-Unlok.pdf.asset.json";

const TIR_CONFIG: ExtraitVideoConfig = {
  book: "tir",
  returnPath: "/extrait-tir",
  unlockKey: "unlok:extrait-tir:unlocked",
  videoUrl: videoAsset.url,
  videoAriaLabel: "Extrait vidéo du Book Tir",
  eyebrow: "Book Tir · Extrait gratuit",
  heading: <>Télécharge l’extrait PDF du <span className="text-primary">Book Tir</span></>,
  subtitle: "Entre ton email pour télécharger gratuitement l’extrait PDF. La vidéo des exercices est aussi disponible sur cette page.",
  afterVideoText: <>Tu viens de voir 3 exercices. Le Book en contient <span className="font-semibold text-primary">40</span>, avec <span className="font-semibold text-primary">10 outils</span> pour les faire évoluer.</>,
  bookCard: {
    title: "40 exercices de tir",
    description: "44 pages, 3 catégories d'exercices et une boîte à outils.",
    footerNote: "Téléchargement immédiat après paiement.",
  },
  packCard: {
    title: "Book Tir + Book RAMP",
    items: ["40 exercices de tir", "40 échauffements RAMP"],
  },
  pdfUrl: pdfAsset.url,
  formLabel: "Télécharger le PDF de l’extrait",
  consentSubject: "l'extrait (en vidéo et en PDF)",
};

export const Route = createFileRoute("/extrait-tir")({
  staticData: { sitemap: false },
  head: () => ({
    links: canonicalHead("/extrait-tir").links,
    meta: [
      ...canonicalHead("/extrait-tir").meta,
      { title: "Extrait PDF gratuit du Book Tir · Unlok" },
      { name: "description", content: "Télécharge l’extrait PDF gratuit du Book Tir et retrouve les exercices en vidéo, puis découvre le book complet et le pack RAMP + Tir." },
      { property: "og:title", content: "Extrait PDF du Book Tir · Unlok" },
      { property: "og:description", content: "Ton extrait gratuit du Book Tir en vidéo et en PDF, avec accès immédiat après inscription." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  validateSearch: validateExtraitSearch,
  component: ExtraitTir,
});

function ExtraitTir() {
  return <ExtraitVideoPage config={TIR_CONFIG} search={Route.useSearch()} />;
}