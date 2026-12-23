import { useEffect, useMemo, useState, type ReactNode } from "react";
import { TriangleAlert } from "lucide-react";
import {
  DEFAULT_GOAL, EMAIL_WINDOW_DAYS, alerts, contactSources, saleSources, dailyPoints, emailResults, excerptConversion, lastSales, monthSales, weekComparison, weekSentence, type Compared,
} from "@/lib/admin-overview";
import type { BfCustomer } from "@/lib/bf-follow-up";

const GOAL_KEY = "unlok-objectif-ventes";
const money = (cents: number) => new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(cents / 100);
const shortDate = (iso: string) => new Date(iso).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "short" });

function Card({ title, hint, children, className = "" }: { title: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`min-w-0 rounded-xl border border-foreground/15 bg-card p-4 sm:p-5 ${className}`}>
      <h3 className="font-display text-2xl">{title}</h3>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      {children}
    </section>
  );
}

function Tile({ label, value, before, compared, wide }: { label: string; value: string | number; before: string | number; compared: Compared; wide?: boolean }) {
  const trend = compared.now > compared.before ? "En hausse," : "En baisse,";
  return (
    <div className={`rounded-xl border border-foreground/15 bg-card p-4 ${wide ? "col-span-2 sm:col-span-1" : ""}`}>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-4xl tabular-nums">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{compared.now === compared.before ? "Comme la semaine d'avant" : `${trend} ${before} la semaine d'avant`}</p>
    </div>
  );
}

function Goal({ sales }: { sales: number }) {
  const [goal, setGoal] = useState(DEFAULT_GOAL);
  const [draft, setDraft] = useState<string | null>(null);
  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem(GOAL_KEY));
      if (Number.isInteger(saved) && saved > 0 && saved <= 9999) setGoal(saved);
    } catch { /* stockage bloqué : objectif par défaut */ }
  }, []);
  const parsed = Number(draft);
  const valid = Number.isInteger(parsed) && parsed > 0 && parsed <= 9999;
  function save() {
    if (!valid) return;
    setGoal(parsed);
    setDraft(null);
    try { localStorage.setItem(GOAL_KEY, String(parsed)); } catch { /* l'objectif reste valable pour cette visite */ }
  }
  const month = new Date().toLocaleDateString("fr-FR", { timeZone: "Europe/Paris", month: "long" });
  return (
    <Card title={`Objectif de ${month}`}>
      <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2">
        <p><span className="font-display text-3xl tabular-nums">{sales}</span> <span className="text-sm text-muted-foreground">{sales > 1 ? "ventes" : "vente"} sur {goal}</span></p>
        {draft === null && <button className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground" onClick={() => setDraft(String(goal))}>Changer l'objectif</button>}
      </div>
      <div className="mt-3 h-3 overflow-hidden rounded bg-foreground/15" role="img" aria-label={`${sales} ventes sur un objectif de ${goal}`}>
        <div className="h-full rounded bg-primary" style={{ width: `${Math.min(100, (sales / goal) * 100)}%` }} />
      </div>
      {draft !== null && (
        <form className="mt-4 flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); save(); }}>
          <label htmlFor="goal" className="text-sm">Ventes par mois</label>
          <input id="goal" type="number" inputMode="numeric" min={1} max={9999} value={draft} onChange={(e) => setDraft(e.target.value)} className="w-24 rounded-lg border border-foreground/30 bg-background px-3 py-2 text-base" />
          <button type="submit" className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Enregistrer</button>
          <button type="button" className="px-2 py-2 text-sm text-muted-foreground" onClick={() => setDraft(null)}>Annuler</button>
          {!valid && <p role="alert" className="w-full text-sm text-destructive">Entre un nombre entier, à partir de 1.</p>}
        </form>
      )}
    </Card>
  );
}

function Days({ customers }: { customers: BfCustomer[] }) {
  const points = useMemo(() => dailyPoints(customers), [customers]);
  const max = Math.max(1, ...points.map((p) => p.contacts));
  return (
    <Card title="Inscrits et ventes par jour" hint="14 derniers jours">
      <div className="mt-3 flex flex-wrap gap-4 text-xs">
        <span className="inline-flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm bg-foreground/60" />Nouveaux inscrits</span>
        <span className="inline-flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-primary" />Ventes ce jour là</span>
      </div>
      <ul className="mt-4 flex items-end gap-1 sm:gap-2">
        {points.map((p) => {
          const text = `${p.label} : ${p.contacts} ${p.contacts > 1 ? "inscrits" : "inscrit"}, ${p.sales} ${p.sales > 1 ? "ventes" : "vente"}`;
          return (
            <li key={p.label} title={text} className="flex min-w-0 flex-1 flex-col items-center">
              <span className="sr-only">{text}</span>
              <span aria-hidden className={`mb-1 flex h-5 w-5 items-center justify-center rounded-full text-xs font-semibold ${p.sales ? "bg-primary text-primary-foreground" : "invisible"}`}>{p.sales}</span>
              <span aria-hidden className="text-xs tabular-nums">{p.contacts}</span>
              <span aria-hidden className="mt-1 w-full max-w-6 rounded-t bg-foreground/60" style={{ height: `${Math.round((p.contacts / max) * 110)}px` }} />
              <span aria-hidden className="mt-1 w-full border-t border-foreground/25 pt-1 text-center text-xs text-muted-foreground">{p.day}</span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

export function AdminOverview({ customers, unsubscribed, noelSends, paused, pendingReviews, onReviews, children }: {
  customers: BfCustomer[];
  unsubscribed: ReadonlySet<string> | null;
  noelSends: ReadonlyMap<string, string>;
  paused: boolean | null;
  pendingReviews: number;
  onReviews: () => void;
  children?: ReactNode;
}) {
  const week = useMemo(() => weekComparison(customers), [customers]);
  const warnings = useMemo(() => alerts(customers, { unsubscribed, noelSends, paused }), [customers, unsubscribed, noelSends, paused]);
  const sales = useMemo(() => lastSales(customers), [customers]);
  const emails = useMemo(() => emailResults(customers, noelSends), [customers, noelSends]);
  const sources = useMemo(() => contactSources(customers), [customers]);
  const salesBySource = useMemo(() => saleSources(customers), [customers]);
  const conversion = useMemo(() => excerptConversion(customers), [customers]);
  const known = sources.some((s) => s.key !== "autre");
  const maxSource = Math.max(1, ...sources.map((s) => s.count));
  const rows = "mt-3 divide-y divide-foreground/15";

  return (
    <div className="mt-6 space-y-4">
      {(warnings.length > 0 || pendingReviews > 0) && (
        <section aria-label="À regarder" className="rounded-xl border border-primary bg-card p-4">
          <ul className="space-y-2 text-sm">
            {warnings.map((text) => <li key={text} className="flex gap-2"><TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />{text}</li>)}
            {pendingReviews > 0 && <li><button className="underline underline-offset-4" onClick={onReviews}>{pendingReviews} avis à valider</button></li>}
          </ul>
        </section>
      )}

      <section aria-labelledby="week-heading">
        <h2 id="week-heading" className="font-display text-3xl">Cette semaine</h2>
        <p className="mt-1">{weekSentence(week)}</p>
        <p className="mt-1 text-xs text-muted-foreground">7 derniers jours, comparés aux 7 jours d'avant</p>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Tile label="Ventes" value={week.sales.now} before={week.sales.before} compared={week.sales} />
          <Tile label="Nouveaux inscrits" value={week.contacts.now} before={week.contacts.before} compared={week.contacts} />
          <Tile label="Encaissé, avant frais" value={money(week.revenue.now)} before={money(week.revenue.before)} compared={week.revenue} wide />
        </div>
      </section>

      <Goal sales={monthSales(customers)} />
      <Days customers={customers} />

      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Dernières ventes">
          {sales.length ? (
            <ul className={rows}>
              {sales.map((sale) => (
                <li key={sale.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="min-w-0"><b>{sale.product}</b><span className="block text-xs text-muted-foreground">{shortDate(sale.date)}{sale.source ? ` · ${sale.source}` : ""}{sale.code ? ` · code ${sale.code}` : ""}</span></span>
                  <span className="tabular-nums">{money(sale.cents)}</span>
                </li>
              ))}
            </ul>
          ) : <p className="mt-3 text-sm text-muted-foreground">Ta première vente s'affichera ici.</p>}
        </Card>

        <Card title="Tes emails" hint={`Coachs qui ont acheté dans les ${EMAIL_WINDOW_DAYS} jours après l'email. L'achat peut aussi venir d'ailleurs.`}>
          {emails.length ? (
            <ul className={rows}>
              {emails.map((email) => (
                <li key={email.key} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span><b>{email.label}</b><span className="block text-xs text-muted-foreground">{email.sent} {email.sent > 1 ? "coachs" : "coach"}</span></span>
                  <span className="tabular-nums">{email.buyers} {email.buyers > 1 ? "acheteurs" : "acheteur"}</span>
                </li>
              ))}
            </ul>
          ) : <p className="mt-3 text-sm text-muted-foreground">Tes premiers envois s'afficheront ici.</p>}
        </Card>

        <Card title="De l'extrait à l'achat" hint="Depuis le début">
          <p className="mt-3 text-sm"><span className="font-display text-3xl tabular-nums">{conversion.buyers}</span> {conversion.buyers > 1 ? "coachs ont" : "coach a"} acheté après un extrait, sur {conversion.excerpts}</p>
          {conversion.excerpts > 0 && <p className="mt-2 text-sm text-muted-foreground">Soit {Math.round((conversion.buyers / conversion.excerpts) * 100)} sur 100</p>}
        </Card>

        <Card title="D'où viennent les inscrits" hint="30 derniers jours">
          {known ? (
            <ul className="mt-3 space-y-2.5 text-sm">
              {sources.map((source) => (
                <li key={source.key}>
                  <div className="flex justify-between gap-3"><span>{source.label}</span><span className="tabular-nums">{source.count}</span></div>
                  <div className="mt-1 h-2 rounded bg-foreground/15"><div className={`h-full rounded ${source.key === "autre" ? "bg-foreground/30" : "bg-foreground/70"}`} style={{ width: `${(source.count / maxSource) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          ) : <p className="mt-3 text-sm text-muted-foreground">Les réponses arriveront avec tes nouveaux liens : un pour Instagram, un pour TikTok, un pour les stories.</p>}
        </Card>

        <Card title="D'où viennent les ventes" hint="Books, 30 derniers jours">
          {salesBySource.length ? (
            <ul className="mt-3 divide-y divide-foreground/10 text-sm">
              {salesBySource.map((source) => (
                <li key={source.key} className="flex justify-between gap-3 py-2">
                  <span>{source.label}</span>
                  <span className="tabular-nums">{source.count} {source.count > 1 ? "ventes" : "vente"} · {money(source.cents)}</span>
                </li>
              ))}
            </ul>
          ) : <p className="mt-3 text-sm text-muted-foreground">Pas encore de vente sur cette période.</p>}
        </Card>
      </div>

      {children && (
        <details className="rounded-xl border border-foreground/15 px-4 py-3 sm:px-5">
          <summary className="cursor-pointer text-sm font-semibold">Voir le détail</summary>
          {children}
        </details>
      )}
    </div>
  );
}
