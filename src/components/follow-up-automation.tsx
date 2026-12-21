import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { FlaskConical, Pause, Play, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getFollowUpAutomation, sendNoelBatch, sendNoelTest, setFollowUpsPaused } from "@/lib/admin.functions";
import { NOEL_PARAGRAPHS, NOEL_QUESTION, NOEL_SUBJECT, NOEL_WISHES } from "@/lib/noel-email";

type State = Awaited<ReturnType<typeof getFollowUpAutomation>>;

export function FollowUpAutomation({ code }: { code: string }) {
  const load = useServerFn(getFollowUpAutomation);
  const pause = useServerFn(setFollowUpsPaused);
  const batch = useServerFn(sendNoelBatch);
  const test = useServerFn(sendNoelTest);
  const [state, setState] = useState<State | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setState(await load({ data: { code } }));
    } catch {
      setError("Lecture des envois impossible. Actualise la page.");
    }
  }, [load, code]);
  useEffect(() => { void refresh(); }, [refresh]);

  async function run(action: () => Promise<void>, message: string) {
    setBusy(true);
    setError(null);
    setProgress(null);
    try {
      await action();
    } catch {
      setProgress(null);
      setError(message);
    } finally {
      await refresh();
      setBusy(false);
    }
  }

  function togglePause(paused: boolean) {
    void run(async () => { await pause({ data: { code, paused } }); }, "Le changement n'a pas été enregistré. Réessaie dans un instant.");
  }

  function sendTest() {
    void run(async () => {
      const result = await test({ data: { code } });
      setProgress(`Email de test envoyé sur ${result.to}.`);
    }, "L'envoi du test a échoué. Vérifie la connexion Gmail et réessaie.");
  }

  function sendAll(count: number) {
    if (!confirm(`Envoyer l'email de Noël à ${count} coachs ?`)) return;
    void run(async () => {
      let total = 0;
      for (;;) {
        setProgress(`${total} emails envoyés sur ${count}. Garde cette page ouverte.`);
        const result = await batch({ data: { code } });
        total += result.sent;
        if (result.stopped) {
          setProgress(null);
          setError(`${total} emails envoyés, puis envoi arrêté. Tu peux reprendre : personne ne le recevra deux fois.`);
          return;
        }
        if (!result.remaining) break;
      }
      setProgress(`Terminé : ${total} emails envoyés.`);
    }, "L'envoi s'est interrompu. Tu peux reprendre : personne ne le recevra deux fois.");
  }

  if (!state) return error ? <p role="alert" className="mb-6 text-sm text-destructive">{error}</p> : null;
  const { paused, noel } = state;
  return (
    <div className="mb-8 grid items-start gap-5 lg:grid-cols-2">
      <section aria-labelledby="auto-heading" className="rounded-xl border border-border bg-card p-5">
        <h2 id="auto-heading" className="font-display text-2xl">Relances automatiques</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {paused ? "En pause : rien ne part tout seul." : "Actives : elles partent chaque matin à 8h, et tu reçois un résumé par email."}
        </p>
        <Button className="mt-4" variant="outline" disabled={busy} onClick={() => togglePause(!paused)}>
          {paused ? <Play /> : <Pause />}{paused ? "Activer" : "Mettre en pause"}
        </Button>
      </section>
      {(noel.open || noel.sent > 0) && (
        <section aria-labelledby="noel-heading" className="rounded-xl border border-primary/35 bg-card p-5">
          <h2 id="noel-heading" className="font-display text-2xl">Email de Noël</h2>
          <p className="mt-1 text-sm text-muted-foreground">Envoyés : {noel.sent} · Restants : {noel.remaining}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button disabled={busy || !noel.open || !noel.remaining} onClick={() => sendAll(noel.remaining)}>
              <Send />{busy ? "En cours…" : `Envoyer aux ${noel.remaining} coachs`}
            </Button>
            <Button variant="outline" disabled={busy} onClick={sendTest}><FlaskConical />M'envoyer un test</Button>
          </div>
          <details className="mt-4 border-t border-border pt-3">
            <summary className="cursor-pointer text-xs font-semibold text-muted-foreground hover:text-foreground">Voir le texte</summary>
            <p className="mt-3 text-sm font-semibold">{NOEL_SUBJECT}</p>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
              {[...NOEL_PARAGRAPHS, "[Voir le pack]", NOEL_QUESTION, NOEL_WISHES].join("\n\n")}
            </p>
          </details>
        </section>
      )}
      {progress && <p role="status" className="text-sm text-primary lg:col-span-2">{progress}</p>}
      {error && <p role="alert" className="text-sm text-destructive lg:col-span-2">{error}</p>}
    </div>
  );
}
