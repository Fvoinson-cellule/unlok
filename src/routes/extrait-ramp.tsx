import { createFileRoute } from "@tanstack/react-router";
import { ExtraitVideoPage, type ExtraitVideoConfig } from "@/components/extrait-video-page";
import { validateExtraitSearch } from "@/lib/extrait-video.schema";
import videoAsset from "@/assets/extrait-ramp.mp4.asset.json";

const RAMP_CONFIG: ExtraitVideoConfig = {
  book: "ramp",
  returnPath: "/extrait-ramp",
  unlockKey: "unlok:extrait-ramp:unlocked",
  videoUrl: videoAsset.url,
  videoAriaLabel: "Extrait vidéo du Book RAMP",
  eyebrow: "Book RAMP · Extrait gratuit",
  heading: <>Regarde un échauffement <span className="text-primary">RAMP</span> défensif complet en action</>,
  subtitle: "Entre ton email, la vidéo s'ouvre tout de suite.",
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
  head: () => ({
    meta: [
      { title: "Extrait vidéo du Book RAMP · Unlok" },
      { name: "description", content: "Regarde un échauffement RAMP défensif complet en action, puis découvre les 40 échauffements du book et le pack RAMP + Tir." },
      { property: "og:title", content: "Un échauffement RAMP complet en vidéo · Unlok" },
      { property: "og:description", content: "Ton extrait vidéo gratuit du Book RAMP, avec accès immédiat après inscription." },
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