import { canonicalHead } from "@/lib/seo";
import { createFileRoute } from "@tanstack/react-router";
import { ExtraitVideoPage, type ExtraitVideoConfig } from "@/components/extrait-video-page";
import { validateExtraitSearch } from "@/lib/extrait-video.schema";
import pdfAsset from "@/assets/Echauffement-defensif-RAMP-Unlok.pdf.asset.json";
import videoAsset from "@/assets/extrait-ramp.mp4.asset.json";

const RAMP_CONFIG: ExtraitVideoConfig = {
  book: "ramp",
  returnPath: "/extrait-ramp",
  unlockKey: "unlok:extrait-ramp:unlocked",
  videoUrl: videoAsset.url,
  videoAriaLabel: "Extrait vidéo du Book RAMP",
  eyebrow: "Book RAMP · Extrait gratuit",
  heading: <>Télécharge l’extrait PDF du <span className="text-primary">Book RAMP</span></>,
  subtitle: "Entre ton email pour télécharger gratuitement l’extrait PDF. La vidéo est aussi disponible sur cette page.",
  pdfUrl: pdfAsset.url,
  formLabel: "Télécharger le PDF de l’extrait",
  consentSubject: "l’extrait PDF et sa vidéo",
  afterVideoText: <>Tu viens de voir un échauffement complet, un exercice par lettre du RAMP. Le Book en contient <span className="font-semibold text-primary">40</span>.</>,
  bookCard: {
    title: "40 échauffements RAMP",
    description: "40 pages, téléchargement immédiat après paiement.",
  },
  packCard: {
    title: "Book RAMP + Book Tir",
    items: ["40 échauffements RAMP", "30 exercices de tir"],
  },
};

export const Route = createFileRoute("/extrait-ramp")({
  staticData: { sitemap: false },
  head: () => ({
    links: canonicalHead("/extrait-ramp").links,
    meta: [
      ...canonicalHead("/extrait-ramp").meta,
      { title: "Extrait PDF gratuit du Book RAMP · Unlok" },
      { name: "description", content: "Télécharge l’extrait PDF gratuit du Book RAMP et retrouve sa vidéo, puis découvre le book complet et le pack RAMP + Tir." },
      { property: "og:title", content: "Extrait PDF du Book RAMP · Unlok" },
      { property: "og:description", content: "Ton extrait PDF gratuit du Book RAMP et sa vidéo, avec accès immédiat après inscription." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  validateSearch: validateExtraitSearch,
  component: ExtraitRamp,
});

function ExtraitRamp() {
  return <ExtraitVideoPage config={RAMP_CONFIG} search={Route.useSearch()} />;
}