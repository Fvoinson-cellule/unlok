import { useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Check, CheckCheck, Copy, Download, FlaskConical, Mail, Send, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { markBfFollowedUp, sendBfFollowUpSegment, sendBfFollowUpTest } from "@/lib/admin.functions";
import { BF_TEST_RECIPIENT, bfTargetUrl, getBfFollowUpGroups, type BfCustomer, type BfSegmentId } from "@/lib/bf-follow-up";
import { bfVisuals, type BfVisualAsset } from "@/lib/bf-follow-up-email";

type ContactInfo = { email: string; name: string | null; createdAt: string };

function buildContactMap(customers: BfCustomer[]) {
  const map = new Map<string, ContactInfo>();
  for (const c of customers) {
    const email = c.email.trim().toLowerCase();
    if (!email) continue;
    const existing = map.get(email);
    if (!existing) {
      map.set(email, { email, name: c.name ?? null, createdAt: c.created_at });
    } else {
      if (!existing.name && c.name) existing.name = c.name;
      if (new Date(c.created_at).getTime() < new Date(existing.createdAt).getTime()) existing.createdAt = c.created_at;
    }
  }
  return map;
}

export function BfFollowUps({ customers, unsubscribed, code, onRefresh }: {
  customers: BfCustomer[]; unsubscribed: ReadonlySet<string>; code: string; onRefresh: () => Promise<void>;
}) {
  // Les adresses désinscrites sont retirées de tous les groupes, compteurs et listes Cci.
  const groups = useMemo(() => getBfFollowUpGroups(customers, new Date(), unsubscribed), [customers, unsubscribed]);
  const contactMap = useMemo(() => buildContactMap(customers), [customers]);
  const activeGroups = useMemo(() => groups.filter((g) => g.emails.length > 0), [groups]);
  const emptyGroups = useMemo(() => groups.filter((g) => g.emails.length === 0), [groups]);
  const mark = useServerFn(markBfFollowedUp);
  const sendSegment = useServerFn(sendBfFollowUpSegment);
  const sendTest = useServerFn(sendBfFollowUpTest);
  const [copied, setCopied] = useState<string | null>(null);
  const [busy, setBusy] = useState<BfSegmentId | null>(null);
  const [sending, setSending] = useState<BfSegmentId | null>(null);
  const [testing, setTesting] = useState<BfSegmentId | null>(null);
  const [downloading, setDownloading] = useState<string | null>(null);
  const [viewingGroupId, setViewingGroupId] = useState<BfSegmentId | null>(null);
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
      if (!result.ok) {
        setError("Lecture des désinscriptions impossible. Aucun email n'a été envoyé. Réessaie dans un instant.");
      } else if (result.blocked) {
        setError(`${result.sent} emails envoyés pour « ${group.label} », puis envoi arrêté : la lecture des désinscriptions a échoué.`);
      } else if (result.failed > 0) {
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
  const viewingGroup = viewingGroupId ? groups.find((g) => g.id === viewingGroupId) ?? null : null;
  const totalReady = activeGroups.reduce((sum, g) => sum + g.emails.length, 0);

  function renderPreviewDetails(group: (typeof groups)[number]) {
    const targetUrl = bfTargetUrl(group.id);
    return (
      <details className="mt-4 border-t border-border pt-3">
        <summary className="cursor-pointer text-xs font-semibold text-muted-foreground hover:text-foreground">
          Aperçu du message, visuels et options manuelles
        </summary>
        <div className="mt-4 flex flex-wrap gap-2">
          {group.gmailUrl ? <Button size="sm" variant="outline" asChild><a href={group.gmailUrl} target="_blank" rel="noopener noreferrer"><Mail />Ouvrir dans Gmail</a></Button>
            : <Button size="sm" variant="outline" disabled><Mail />Ouvrir dans Gmail</Button>}
          <Button size="sm" variant="outline" onClick={() => copy(`${group.id}:subject`, group.subject)}>
            {copied === `${group.id}:subject` ? <Check /> : <Copy />}{copied === `${group.id}:subject` ? "Objet copié" : "Copier l'objet"}
          </Button>
          <Button size="sm" variant="outline" onClick={() => copy(`${group.id}:body`, group.manualBody)}>
            {copied === `${group.id}:body` ? <Check /> : <Copy />}{copied === `${group.id}:body` ? "Texte copié" : "Copier le texte"}
          </Button>
          <Button size="sm" variant="outline" disabled={!group.ids.length || anyBusy} onClick={() => markGroup(group)}>
            <CheckCheck />{busy === group.id ? "Enregistrement…" : "Marquer comme relancé"}
          </Button>
        </div>
        <p className="mt-5 text-sm font-semibold">{group.subject}</p>
        <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-muted-foreground">{group.manualBody}</p>
        {bfVisuals(group.id).length > 0 && (
          <div className="mt-5 space-y-5">
            {bfVisuals(group.id).map((asset, index) => {
              const key = `${group.id}:${index}`;
              return <figure key={key}>
                <img src={asset.url} alt={asset.label} loading="lazy" className="block h-auto w-full rounded-md" />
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
        <div className="mt-5 border-t border-border pt-4">
          <a href={targetUrl} target="_blank" rel="noopener noreferrer" className="break-all text-sm text-primary">{targetUrl}</a>
          <Button className="mt-2" size="sm" variant="ghost" onClick={() => copy(`${group.id}:url`, targetUrl)}><Copy />{copied === `${group.id}:url` ? "Lien copié" : "Copier le lien du bouton"}</Button>
        </div>
      </details>
    );
  }

  return (
    <section aria-labelledby="followups-heading">
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 id="followups-heading" className="font-display text-3xl">Relances du jour</h2>
          <p className="mt-1 text-sm text-muted-foreground">Tests envoyés sur {BF_TEST_RECIPIENT} avec tous les visuels.</p>
        </div>
        <span className="text-sm font-semibold text-primary">
          {totalReady} {totalReady > 1 ? "contacts prêts" : "contact prêt"}
        </span>
      </div>
      {notice && <p role="status" className="mb-4 text-sm text-primary">{notice}</p>}
      {error && <p role="alert" className="mb-4 text-sm text-destructive">{error}</p>}

      {activeGroups.length > 0 ? (
        <div className="grid items-start gap-5 lg:grid-cols-2">
          {activeGroups.map((group) => (
            <article key={group.id} aria-label={group.label} className="min-w-0 rounded-xl border border-primary/35 bg-card p-5">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-primary/15 px-2 py-0.5 text-xs font-semibold text-primary">{group.step}</span>
                  <h3 className="font-display text-2xl">{group.label}</h3>
                </div>
                <span className="rounded-full bg-primary/15 px-2.5 py-0.5 text-xs font-semibold text-primary">
                  {group.emails.length} {group.emails.length > 1 ? "contacts" : "contact"}
                </span>
              </div>
              <p className="mb-4 text-xs text-muted-foreground">{group.audience}</p>
              <div className="flex flex-wrap gap-2">
                <Button disabled={anyBusy} onClick={() => sendGroup(group)}>
                  <Send />{sending === group.id ? "Envoi en cours…" : "Envoyer automatiquement"}
                </Button>
                <Button variant="outline" disabled={anyBusy} onClick={() => sendTestEmail(group)}>
                  <FlaskConical />{testing === group.id ? "Envoi du test…" : "Test"}
                </Button>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" variant="ghost" onClick={() => setViewingGroupId(group.id)}>
                  <Users />Voir les {group.emails.length} {group.emails.length > 1 ? "contacts" : "contact"}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => copy(`${group.id}:emails`, group.emails.join(", "))}>
                  {copied === `${group.id}:emails` ? <Check /> : <Copy />}
                  {copied === `${group.id}:emails` ? "Emails copiés" : "Copier les emails"}
                </Button>
              </div>
              {renderPreviewDetails(group)}
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card/60 p-6 text-center">
          <p className="font-display text-2xl">Tout est à jour pour aujourd'hui</p>
          <p className="mt-1 text-sm text-muted-foreground">Aucune relance n'attend d'envoi pour le moment.</p>
        </div>
      )}

      {emptyGroups.length > 0 && (
        <div className="mt-8">
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Étapes sans contact aujourd'hui ({emptyGroups.length})
          </h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {emptyGroups.map((group) => (
              <details key={group.id} className="rounded-lg border border-border/80 bg-card/40 px-4 py-3">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm">
                  <div className="min-w-0">
                    <span className="text-xs font-semibold text-muted-foreground">{group.step}</span>
                    <p className="truncate font-semibold">{group.label}</p>
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">0 contact</span>
                </summary>
                <p className="mt-2 text-xs text-muted-foreground">{group.audience}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" disabled={anyBusy} onClick={() => sendTestEmail(group)}>
                    <FlaskConical />{testing === group.id ? "Envoi du test…" : "M'envoyer un test"}
                  </Button>
                </div>
                {renderPreviewDetails(group)}
              </details>
            ))}
          </div>
        </div>
      )}

      <Dialog open={viewingGroup !== null} onOpenChange={(open) => { if (!open) setViewingGroupId(null); }}>
        <DialogContent className="max-h-[80vh] overflow-y-auto sm:max-w-lg">
          {viewingGroup && (
            <>
              <DialogHeader>
                <DialogTitle className="font-display text-2xl">{viewingGroup.label}</DialogTitle>
                <DialogDescription>
                  {viewingGroup.emails.length} {viewingGroup.emails.length > 1 ? "contacts prêts" : "contact prêt"} pour cette relance
                </DialogDescription>
              </DialogHeader>
              <div className="flex justify-end">
                <Button size="sm" variant="outline" onClick={() => copy(`dialog:${viewingGroup.id}`, viewingGroup.emails.join(", "))}>
                  {copied === `dialog:${viewingGroup.id}` ? <Check /> : <Copy />}
                  {copied === `dialog:${viewingGroup.id}` ? "Emails copiés" : "Copier toute la liste"}
                </Button>
              </div>
              <ul className="divide-y divide-border rounded-lg border border-border">
                {viewingGroup.emails.map((email) => {
                  const info = contactMap.get(email);
                  return (
                    <li key={email} className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm">
                      <div className="min-w-0">
                        {info?.name && <p className="truncate font-semibold">{info.name}</p>}
                        <p className="truncate text-muted-foreground">{email}</p>
                      </div>
                      {info && (
                        <span className="shrink-0 text-xs text-muted-foreground">
                          {new Date(info.createdAt).toLocaleDateString("fr-FR")}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}