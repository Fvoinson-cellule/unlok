import { useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Check, CheckCheck, Copy, Download, FlaskConical, Mail, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { markBfFollowedUp, sendBfFollowUpSegment, sendBfFollowUpTest } from "@/lib/admin.functions";
import { BF_OFFER_URL, BF_REVIEW_URL, BF_TEST_RECIPIENT, getBfFollowUpGroups, type BfCustomer, type BfSegmentId } from "@/lib/bf-follow-up";
import { BF_VISUALS, type BfVisualAsset } from "@/lib/bf-follow-up-email";

export function BfFollowUps({ customers, code, onRefresh }: {
  customers: BfCustomer[]; code: string; onRefresh: () => Promise<void>;
}) {
  const groups = useMemo(() => getBfFollowUpGroups(customers), [customers]);
  const mark = useServerFn(markBfFollowedUp);
  const sendSegment = useServerFn(sendBfFollowUpSegment);
  const sendTest = useServerFn(sendBfFollowUpTest);
  const [copied, setCopied] = useState<string | null>(null);
  const [busy, setBusy] = useState<BfSegmentId | null>(null);
  const [sending, setSending] = useState<BfSegmentId | null>(null);
  const [testing, setTesting] = useState<BfSegmentId | null>(null);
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

  async function sendTestEmail(group: (typeof groups)[number]) {
    setTesting(group.id);
    setError(null);
    setNotice(null);
    try {
      const result = await sendTest({ data: { code, segment: group.id } });
      setNotice(`Email de test envoyé sur ${result.to} pour « ${group.label} ».`);
    } catch {
      setError("L'envoi du test via Gmail a échoué. Vérifie la connexion Gmail et réessaie.");
    } finally {
      setTesting(null);
    }
  }

  const anyBusy = sending !== null || testing !== null || busy !== null;

  return (
    <section aria-labelledby="followups-heading">
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <h2 id="followups-heading" className="font-display text-3xl">Relances par étape</h2>
          <p className="mt-1 text-sm text-muted-foreground">Les tests sont envoyés sur {BF_TEST_RECIPIENT} avec tous les visuels.</p>
        </div>
        <span className="text-sm text-muted-foreground">{groups.reduce((count, group) => count + group.emails.length, 0)} contacts</span>
      </div>
      {notice && <p role="status" className="mb-4 text-sm text-primary">{notice}</p>}
      {error && <p role="alert" className="mb-4 text-sm text-destructive">{error}</p>}
      <div className="grid items-start gap-6 lg:grid-cols-2">
        {groups.map((group) => (
          <article key={group.id} aria-label={group.label} className="min-w-0 rounded-lg border border-border bg-card p-4 sm:p-6">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-primary/15 px-2 py-0.5 text-xs font-semibold text-primary">{group.step}</span>
                <h3 className="font-display text-2xl">{group.label}</h3>
              </div>
              <span className="text-sm font-semibold text-primary">{group.emails.length} contacts</span>
            </div>
            <p className="mb-4 text-xs text-muted-foreground">{group.audience}</p>
            <div className="flex flex-wrap gap-2">
              <Button disabled={!group.ids.length || anyBusy} onClick={() => sendGroup(group)}>
                <Send />{sending === group.id ? "Envoi en cours…" : "Envoyer automatiquement"}
              </Button>
              <Button variant="outline" disabled={anyBusy} onClick={() => sendTestEmail(group)}>
                <FlaskConical />{testing === group.id ? "Envoi du test…" : "M'envoyer un test"}
              </Button>
            </div>
            <details className="mt-5 border-t border-border pt-3">
              <summary className="cursor-pointer text-xs font-semibold text-muted-foreground hover:text-foreground">
                Aperçu du message, visuels et options manuelles
              </summary>
              <div className="mt-4 flex flex-wrap gap-2">
                {group.gmailUrl ? <Button size="sm" variant="outline" asChild><a href={group.gmailUrl} target="_blank" rel="noopener noreferrer"><Mail />Ouvrir dans Gmail</a></Button>
                  : <Button size="sm" variant="outline" disabled><Mail />Ouvrir dans Gmail</Button>}
                <Button size="sm" variant="outline" onClick={() => copy(`${group.id}:subject`, group.subject)}>
                  {copied === `${group.id}:subject` ? <Check /> : <Copy />}{copied === `${group.id}:subject` ? "Objet copié" : "Copier l'objet"}
                </Button>
                <Button size="sm" variant="outline" onClick={() => copy(`${group.id}:body`, group.body)}>
                  {copied === `${group.id}:body` ? <Check /> : <Copy />}{copied === `${group.id}:body` ? "Texte copié" : "Copier le texte"}
                </Button>
                <Button size="sm" variant="outline" disabled={!group.ids.length || anyBusy} onClick={() => markGroup(group)}>
                  <CheckCheck />{busy === group.id ? "Enregistrement…" : "Marquer comme relancé"}
                </Button>
              </div>
              <p className="mt-5 text-sm font-semibold">{group.subject}</p>
              <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-muted-foreground">{group.body}</p>
              {BF_VISUALS[group.id].length > 0 && (
                <div className="mt-5 space-y-5">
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
              )}
              {(() => {
                const targetUrl = group.id === 7 ? BF_REVIEW_URL : BF_OFFER_URL;
                return (
                  <div className="mt-5 border-t border-border pt-4">
                    <a href={targetUrl} target="_blank" rel="noopener noreferrer" className="break-all text-sm text-primary">{targetUrl}</a>
                    <Button className="mt-2" size="sm" variant="ghost" onClick={() => copy(`${group.id}:url`, targetUrl)}><Copy />{copied === `${group.id}:url` ? "Lien copié" : "Copier le lien du bouton"}</Button>
                  </div>
                );
              })()}
              <p className="mt-3 min-w-0 break-all text-xs text-muted-foreground">{group.emails.length ? group.emails.join(", ") : "Aucun contact dans ce groupe."}</p>
            </details>
          </article>
        ))}
      </div>
    </section>
  );
}