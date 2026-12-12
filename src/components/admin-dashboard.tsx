import { ACQUISITIONS, adminDashboard, type AdminContact, type Acquisition } from "@/lib/admin-stats";
const money = (cents: number) => new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(cents / 100);
const COLORS: Record<Acquisition, string> = { ramp: "bg-primary", tir: "bg-foreground", achat: "bg-primary/50", club: "bg-muted-foreground", autre: "bg-secondary border border-border" };
export function AdminDashboard({ customers, period, onPeriod }: { customers: AdminContact[]; period: string; onPeriod: (value: string) => void }) {
  const stats = adminDashboard(customers, period === "tout" ? null : period === "7" ? 7 : 30);
  const max = Math.max(1, ...stats.daily.map((day) => day.total));
  return <section className="mt-6 space-y-6" aria-label="Tableau de bord">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="font-display text-3xl">Vue d’ensemble</h2><p className="mt-1 text-sm text-muted-foreground">Ventes et inscriptions enregistrées sur le site</p></div>
      <label className="text-sm">Période <select className="ml-2 rounded-lg border border-border bg-card p-2" value={period} onChange={(e) => onPeriod(e.target.value)}><option value="7">7 jours</option><option value="30">30 jours</option><option value="tout">Tout l’historique</option></select></label>
    </div>
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {[{ label: "Chiffre d’affaires", value: money(stats.revenue), hint: "Montants enregistrés, avant frais" }, { label: "Ventes", value: stats.sales, hint: `${stats.buyers} acheteurs uniques` }, { label: "Panier moyen", value: money(stats.average), hint: "Par vente enregistrée" }, { label: "Nouveaux contacts", value: stats.contacts, hint: "Première inscription de chaque email" }].map((item) => <div key={item.label} className="rounded-xl border border-border bg-card p-4"><p className="text-xs text-muted-foreground">{item.label}</p><p className="mt-2 font-display text-3xl text-primary sm:text-4xl">{item.value}</p><p className="mt-2 text-xs text-muted-foreground">{item.hint}</p></div>)}
    </div>
    <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <section className="min-w-0 rounded-xl border border-border bg-card p-4 sm:p-6">
        <h3 className="font-display text-2xl">Nouveaux contacts par jour</h3><p className="mt-2 text-xs text-muted-foreground">Un email compté une seule fois, selon sa première inscription. Dates en heure de Paris.</p>
        <div className="my-4 flex flex-wrap gap-x-4 gap-y-2">{ACQUISITIONS.map((source) => <span key={source.key} className="inline-flex items-center gap-2 text-xs"><span className={`h-2.5 w-2.5 rounded-sm ${COLORS[source.key]}`} />{source.label}</span>)}</div>
        <div className="max-h-96 space-y-2 overflow-y-auto pr-2" role="list" aria-label="Inscriptions par jour">
          {stats.daily.map((day) => <div key={day.label} role="listitem" aria-label={`${day.label} : ${day.total} nouveaux contacts. ${ACQUISITIONS.map((s) => `${s.label} : ${day.counts[s.key]}`).join(", ")}`} className="grid grid-cols-[3rem_minmax(0,1fr)_2rem] items-center gap-2 text-xs"><span className="text-muted-foreground">{day.label}</span><div className="flex h-5 overflow-hidden rounded bg-secondary">{ACQUISITIONS.map((s) => <span key={s.key} title={`${s.label} : ${day.counts[s.key]}`} className={COLORS[s.key]} style={{ width: `${day.counts[s.key] / max * 100}%` }} />)}</div><span className="text-right font-semibold">{day.total}</span></div>)}
        </div>
        {stats.contacts === 0 && <p className="mt-4 text-sm text-muted-foreground">Aucune nouvelle inscription sur cette période.</p>}
      </section>
      <section className="rounded-xl border border-border bg-card p-4 sm:p-6"><h3 className="font-display text-2xl">Ventes par produit</h3><div className="mt-4 divide-y divide-border">{stats.products.map((p) => <div key={p.key} className="py-4"><div className="flex justify-between gap-3 text-sm"><b>{p.key === "ramp" ? "Book RAMP" : p.key === "tir" ? "Book Tir" : p.key === "pack" ? "Pack complet" : "Coaching et autres"}</b><span className="text-primary">{money(p.revenue)}</span></div><p className="mt-1 text-xs text-muted-foreground">{p.count} ventes</p></div>)}</div><p className="mt-4 text-xs text-muted-foreground">Un achat à la première inscription ne prouve pas une visite directe. Les relances et le visionnage ne sont pas attribués dans cette vue.</p></section>
    </div>
  </section>;
}
