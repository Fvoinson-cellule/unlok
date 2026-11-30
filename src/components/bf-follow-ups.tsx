import { useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Check, CheckCheck, Copy, Download, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { markBfFollowedUp } from "@/lib/admin.functions";
import { BF_OFFER_URL, getBfFollowUpGroups, type BfCustomer, type BfSegmentId } from "@/lib/bf-follow-up";
import bannerTir from "@/assets/Banniere-1-relance-Tir.png.asset.json";
import bannerRamp from "@/assets/Banniere-2-relance-RAMP.png.asset.json";
import bannerCrossRamp from "@/assets/Banniere-3-RAMP-pour-ceux-du-Tir.png.asset.json";
import bannerCrossTir from "@/assets/Banniere-4-Tir-pour-ceux-du-RAMP.png.asset.json";
import fichesTir from "@/assets/Fiches-Tir.jpg.asset.json";
import fichesRamp from "@/assets/Fiches-RAMP.jpg.asset.json";
import tarifs from "@/assets/4-tarifs-prix-normal.png.asset.json";
import voirBooks from "@/assets/3-bouton-voir-les-books_1.png.asset.json";

const tir = { url: fichesTir.url, label: "Fiches Tir", filename: "Fiches-Tir.jpg" };
const ramp = { url: fichesRamp.url, label: "Fiches RAMP", filename: "Fiches-RAMP.jpg" };
const prices = { url: tarifs.url, label: "Tarifs habituels", filename: "4-tarifs-prix-normal.png" };
const cta = { url: voirBooks.url, label: "Voir les books", filename: "3-bouton-voir-les-books.png" };
const visuals = {
  1: [{ url: bannerTir.url, label: "Bannière Tir", filename: "Banniere-1-relance-Tir.png" }, tir, prices, cta],
  2: [{ url: bannerRamp.url, label: "Bannière RAMP", filename: "Banniere-2-relance-RAMP.png" }, ramp, prices, cta],
  3: [{ url: bannerCrossRamp.url, label: "Bannière échauffement", filename: "Banniere-3-RAMP-pour-ceux-du-Tir.png" }, ramp, cta],
  4: [{ url: bannerCrossTir.url, label: "Bannière séances de tir", filename: "Banniere-4-Tir-pour-ceux-du-RAMP.png" }, tir, cta],
};

export function BfFollowUps({ customers, code, onRefresh }: {
  customers: BfCustomer[]; code: string; onRefresh: () => Promise<void>;
}) {
  const groups = useMemo(() => getBfFollowUpGroups(customers), [customers]);
  const mark = useServerFn(markBfFollowedUp);
  const [copied, setCopied] = useState<string | null>(null);
  const [busy, setBusy] = useState<BfSegmentId | null>(null);
  const [downloading, setDownloading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function copy(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied((current) => current === key ? null : current), 2500);
    } catch { setError("La copie a échoué. Sélectionne le texte pour le copier."); }
  }

  async function download(asset: (typeof visuals)[1][number], key: string) {
    setDownloading(key);
    setError(null);
    try {
      const response = await fetch(asset.url);
      if (!response.ok) throw new Error("download");
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = asset.filename;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch { setError("Le téléchargement a échoué. Réessaie dans un instant."); }
    finally { setDownloading(null); }
  }

  async function markGroup(group: (typeof groups)[number]) {
    if (!group.ids.length || !confirm(`As tu envoyé le message « ${group.label} » aux ${group.emails.length} contacts dans Gmail ?`)) return;
    setBusy(group.id);
    setError(null);
    try {
      await mark({ data: { code, segment: group.id, ids: group.ids } });
      await onRefresh();
    } catch { setError("Impossible d'enregistrer les relances. Réessaie dans un instant."); }
    finally { setBusy(null); }
  }

  return (
    <section className="mt-10 border-t border-border pt-8" aria-labelledby="bf-heading">
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="bf-heading" className="font-display text-3xl">Relances après Black Friday</h2>
        <span className="text-sm text-muted-foreground">{groups.reduce((count, group) => count + group.emails.length, 0)} contacts</span>
      </div>
      {error && <p role="alert" className="mb-4 text-sm text-destructive">{error}</p>}
      <div className="grid items-start gap-6 lg:grid-cols-2">
        {groups.map((group) => (
          <article key={group.id} aria-label={group.label} className="min-w-0 rounded-lg border border-border bg-card p-4 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-2xl">{group.label}</h3>
              <span className="text-sm font-semibold text-primary">{group.emails.length} contacts</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {group.gmailUrl ? <Button asChild><a href={group.gmailUrl} target="_blank" rel="noopener noreferrer"><Mail />Ouvrir dans Gmail</a></Button>
                : <Button disabled><Mail />Ouvrir dans Gmail</Button>}
              <Button variant="outline" onClick={() => copy(`${group.id}:subject`, group.subject)}>
                {copied === `${group.id}:subject` ? <Check /> : <Copy />}{copied === `${group.id}:subject` ? "Objet copié" : "Copier l'objet"}
              </Button>
              <Button variant="outline" onClick={() => copy(`${group.id}:body`, group.body)}>
                {copied === `${group.id}:body` ? <Check /> : <Copy />}{copied === `${group.id}:body` ? "Texte copié" : "Copier le texte"}
              </Button>
            </div>
            <p className="mt-6 text-sm font-semibold">{group.subject}</p>
            <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-muted-foreground">{group.body}</p>
            <div className="mt-6 space-y-6">
              {visuals[group.id].map((asset, index) => {
                const key = `${group.id}:${index}`;
                return <figure key={key}>
                  <img src={asset.url} alt={asset.label} loading="lazy" className="block h-auto w-full" />
                  <figcaption className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-muted-foreground">{asset.label}</span>
                    <Button size="sm" variant="outline" disabled={downloading !== null} onClick={() => download(asset, key)} aria-label={`Télécharger ${asset.label}`}>
                      <Download />{downloading === key ? "Téléchargement…" : "Télécharger"}
                    </Button>
                  </figcaption>
                </figure>;
              })}
            </div>
            <div className="mt-6 border-t border-border pt-4">
              <a href={BF_OFFER_URL} target="_blank" rel="noopener noreferrer" className="break-all text-sm text-primary">{BF_OFFER_URL}</a>
              <Button className="mt-3" size="sm" variant="ghost" onClick={() => copy(`${group.id}:url`, BF_OFFER_URL)}><Copy />{copied === `${group.id}:url` ? "Lien copié" : "Copier le lien du bouton"}</Button>
            </div>
            <Button className="mt-4" variant="outline" disabled={!group.ids.length || busy !== null} onClick={() => markGroup(group)}>
              <CheckCheck />{busy === group.id ? "Enregistrement…" : "Marquer comme relancé"}
            </Button>
          </article>
        ))}
      </div>
    </section>
  );
}