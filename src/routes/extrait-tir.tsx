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
  heading: <>Regarde 3 exercices du <span className="text-primary">Book Tir</span> en action</>,
  subtitle: "Extrait gratuit en vidéo (moins de 3 minutes) et en PDF. Entre ton email, la vidéo s'ouvre tout de suite et le PDF est juste en dessous.",
  afterVideoText: <>Tu viens de voir 3 exercices. Le Book en contient <span className="font-semibold text-primary">30</span>, avec <span className="font-semibold text-primary">10 outils</span> pour les faire évoluer.</>,
  bookCard: {
    title: "30 exercices de tir",
    description: "34 pages, 3 catégories d'exercices et une boîte à outils.",
    footerNote: "Téléchargement immédiat après paiement.",
  },
  packCard: {
    title: "Book Tir + Book RAMP",
    items: ["30 exercices de tir", "40 échauffements RAMP"],
  },
  pdfUrl: pdfAsset.url,
  formLabel: "Recevoir l'extrait gratuit",
  consentSubject: "l'extrait (en vidéo et en PDF)",
};

export const Route = createFileRoute("/extrait-tir")({
  head: () => ({
    meta: [
      { title: "Extrait vidéo du Book Tir · Unlok" },
      { name: "description", content: "Regarde 3 exercices du Book Tir en vidéo et en PDF, puis découvre les 30 exercices du book et le pack RAMP + Tir." },
      { property: "og:title", content: "3 exercices du Book Tir en vidéo · Unlok" },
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