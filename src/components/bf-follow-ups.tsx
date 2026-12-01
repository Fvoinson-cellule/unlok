import { useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Check, CheckCheck, Copy, Download, Mail, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { markBfFollowedUp, sendBfFollowUpSegment } from "@/lib/admin.functions";
import { BF_OFFER_URL, getBfFollowUpGroups, type BfCustomer, type BfSegmentId } from "@/lib/bf-follow-up";
import { BF_VISUALS, type BfVisualAsset } from "@/lib/bf-follow-up-email";

export function BfFollowUps({ customers, code, onRefresh }: {
  customers: BfCustomer[]; code: string; onRefresh: () => Promise<void>;
}) {
  const groups = useMemo(() => getBfFollowUpGroups(customers), [customers]);
  const mark = useServerFn(markBfFollowedUp);
  const sendSegment = useServerFn(sendBfFollowUpSegment);
  const [copied, setCopied] = useState<string | null>(null);
  const [busy, setBusy] = useState<BfSegmentId | null>(null);
  const [sending, setSending] = useState<BfSegmentId | null>(null);
  const [downloading, setDownloading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function copy(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied((current) => current === key ? null : current), 2500);
    } catch { setError("La copie a échoué. Sélectionne le texte pour le copier."); }
  }

  async function download(asset: BfVisualAsset, key: string) {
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
    setNotice(null);
    try {
      await mark({ data: { code, segment: group.id, ids: group.ids } });
      await onRefresh();
    } catch { setError("Impossible d'enregistrer les relances. Réessaie dans un instant."); }
    finally { setBusy(null); }
  }

  async function sendGroup(group: (typeof groups)[number]) {
    if (!group.ids.length || !confirm(`Envoyer automatiquement l'email « ${group.label} » avec ses visuels aux ${group.emails.length} contacts via ton compte Gmail ?`)) return;
    setSending(group.id);
    setError(null);
    setNotice(null);
    try {
      const result = await sendSegment({ data: { code, segment: group.id, ids: group.ids } });
      await onRefresh();
      if (result.failed > 0) {
        setError(`${result.sent} emails envoyés pour « ${group.label} », ${result.failed} en échec.`);
      } else {
        setNotice(`${result.sent} emails envoyés automatiquement via Gmail pour « ${group.label} ».`);
      }
    } catch {
      setError("L'envoi automatique via Gmail a échoué. Vérifie la connexion Gmail et réessaie.");
    } finally {
      setSending(null);
    }
  }

  return (
    <section className="mt-10 border-t border-border pt-8" aria-labelledby="bf-heading">
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="bf-heading" className="font-display text-3xl">Relances après Black Friday</h2>
        <span className="text-sm text-muted-foreground">{groups.reduce((count, group) => count + group.emails.length, 0)} contacts</span>
      </div>
      {notice && <p role="status" className="mb-4 text-sm text-primary">{notice}</p>}
      {error && <p role="alert" className="mb-4 text-sm text-destructive">{error}</p>}
      <div className="grid items-start gap-6 lg:grid-cols-2">
        {groups.map((group) => (
          <article key={group.id} aria-label={group.label} className="min-w-0 rounded-lg border border-border bg-card p-4 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-2xl">{group.label}</h3>
              <span className="text-sm font-semibold text-primary">{group.emails.length} contacts</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button disabled={!group.ids.length || sending !== null || busy !== null} onClick={() => sendGroup(group)}>
                <Send />{sending === group.id ? "Envoi en cours…" : "Envoyer automatiquement"}
              </Button>
              {group.gmailUrl ? <Button variant="outline" asChild><a href={group.gmailUrl} target="_blank" rel="noopener noreferrer"><Mail />Ouvrir dans Gmail</a></Button>
                : <Button variant="outline" disabled><Mail />Ouvrir dans Gmail</Button>}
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
              {BF_VISUALS[group.id].map((asset, index) => {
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
            <Button className="mt-4" variant="outline" disabled={!group.ids.length || busy !== null || sending !== null} onClick={() => markGroup(group)}>
              <CheckCheck />{busy === group.id ? "Enregistrement…" : "Marquer comme relancé"}
            </Button>
          </article>
        ))}
      </div>
    </section>
  );
}