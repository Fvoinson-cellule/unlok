import { canonicalHead } from "@/lib/seo";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState } from "react";
import { Check, Copy, Download, Mail, Search, Trash2 } from "lucide-react";
import { AdminDashboard } from "@/components/admin-dashboard";
import { BfFollowUps } from "@/components/bf-follow-ups";
import { FollowUpAutomation } from "@/components/follow-up-automation";
import { deleteCustomers, getAdminData, moderateReview } from "@/lib/admin.functions";
import { getBfFollowUpGroups } from "@/lib/bf-follow-up";
import { countYesterdayContacts, matchesContactFilter } from "@/lib/admin-stats";
import { UNSUBSCRIBE_PAGE_URL, unsubscribeTextLine } from "@/lib/unsubscribe";

export const Route = createFileRoute("/admin")({
  staticData: { sitemap: "exclude-subtree" },
  validateSearch: (search: Record<string, unknown>): { tab?: string; segment?: string; filter?: string; q?: string; period?: string } => ({
    ...(typeof search["tab"] === "string" ? { tab: search["tab"] } : {}),
    ...(typeof search["segment"] === "string" ? { segment: search["segment"] } : {}),
    ...(typeof search["filter"] === "string" ? { filter: search["filter"] } : {}),
    ...(typeof search["q"] === "string" ? { q: search["q"] } : {}),
    ...(typeof search["period"] === "string" ? { period: search["period"] } : {}),
  }),
  head: () => ({
    links: canonicalHead("/admin").links,
    meta: [
      ...canonicalHead("/admin").meta,
      { title: "Espace privé · Unlok" },
      { name: "description", content: "Espace privé Unlok." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Espace privé · Unlok" },
      { property: "og:description", content: "Espace privé Unlok." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Admin,
});

type Data = Awaited<ReturnType<typeof getAdminData>>;
const SEGMENTS = [
  { key: "joueur", label: "Joueurs / Parents", hint: "Séances" },
  { key: "coach", label: "Coachs", hint: "Books & extraits" },
  { key: "club", label: "Clubs", hint: "Ebook gratuit" },
] as const;

type TabKey = "dashboard" | "relance" | "contacts" | "avis";
type CustomerRow = Data["customers"][number];

function getContactBadge(row: CustomerRow): { label: string; paid: boolean } {
  const detail = (row.detail ?? "").toLowerCase();
  if (row.amount_cents != null) {
    if (detail.includes("pack") || (detail.includes("tir") && detail.includes("ramp"))) {
      return { label: "Pack complet", paid: true };
    }
    if (detail.includes("tir")) return { label: "Book Tir", paid: true };
    if (detail.includes("ramp")) return { label: "Book RAMP", paid: true };
    return { label: "Client", paid: true };
  }
  if (detail.includes("extrait")) {
    if (detail.includes("tir")) return { label: "Extrait Tir", paid: false };
    if (detail.includes("ramp")) return { label: "Extrait RAMP", paid: false };
    return { label: "Extrait gratuit", paid: false };
  }
  if (row.segment === "club") return { label: "Guide gratuit", paid: false };
  if (row.segment === "joueur") return { label: "Séance", paid: false };
  return { label: "Contact", paid: false };
}

function cleanDetail(detail: string | null): string | null {
  if (!detail) return null;
  const stripped = detail.replace(/\s*·\s*Consentement emails.*$/i, "").trim();
  return stripped || null;
}

function Admin() {
  const load = useServerFn(getAdminData);
  const moderate = useServerFn(moderateReview);
  const remove = useServerFn(deleteCustomers);
  const [code, setCode] = useState("");
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const tab: TabKey = search.tab === "relance" || search.tab === "contacts" || search.tab === "avis" ? search.tab : "dashboard";
  const segment = search.segment === "joueur" || search.segment === "club" ? search.segment : "coach";
  const filter = search.filter === "acheteurs" || search.filter === "extraits" ? search.filter : "tous";
  const query = search.q ?? "";
  const period = search.period === "7" || search.period === "tout" ? search.period : "30";
  const setTab = (value: TabKey) => { void navigate({ search: (prev) => ({ ...prev, tab: value }) }); };
  const setQuery = (value: string) => { void navigate({ search: (prev) => ({ ...prev, q: value }), replace: true }); };
  const [copied, setCopied] = useState(false);

  async function refresh(c = code) {
    setError(null);
    try { setData(await load({ data: { code: c } })); } catch { setError("Code incorrect."); }
  }

  // null : la liste des désinscrits n'a pas pu être lue, les relances sont alors bloquées.
  const unsubscribed = useMemo(() => (data?.unsubscribed ? new Set(data.unsubscribed) : null), [data]);
  const stepFollowUpCount = useMemo(
    () => unsubscribed ? getBfFollowUpGroups(data?.customers ?? [], new Date(), unsubscribed).reduce((sum, group) => sum + group.emails.length, 0) : 0,
    [data, unsubscribed],
  );
  const recentCount = useMemo(() => {
    const weekAgo = Date.now() - 7 * 86_400_000;
    return new Set(
      (data?.customers ?? [])
        .filter((c) => new Date(c.created_at).getTime() >= weekAgo)
        .map((c) => c.email.trim().toLowerCase()),
    ).size;
  }, [data]);
  const yesterdayCount = useMemo(() => countYesterdayContacts(data?.customers ?? []), [data]);
  const pendingReviewsCount = useMemo(
    () => (data?.reviews ?? []).filter((r) => !r.approved).length,
    [data],
  );

  const segmentRows = useMemo(() => (data?.customers ?? []).filter((c) => c.segment === segment), [data, segment]);
  const rows = useMemo(() => {
    const term = query.trim().toLowerCase();
    const buyers = new Set((data?.customers ?? []).filter((r) => (r.amount_cents ?? 0) > 0).map((r) => r.email.trim().toLowerCase()));
    return segmentRows.filter((r) => {
      if (!matchesContactFilter(r, filter, buyers)) return false;
      return !term || `${r.email} ${r.name ?? ""} ${r.detail ?? ""}`.toLowerCase().includes(term);
    });
  }, [segmentRows, query, filter, data]);
  const emails = useMemo(() => [...new Set(rows.map((r) => r.email.trim().toLowerCase()))], [rows]);
  // Listes prêtes à écrire (copie et Cci Gmail) : jamais d'adresse désinscrite.
  const mailEmails = useMemo(() => (unsubscribed ? emails.filter((e) => !unsubscribed.has(e)) : []), [emails, unsubscribed]);
  const unsubscribedShown = emails.length - mailEmails.length;

  const duplicates = useMemo(() => {
    const seen = new Set<string>();
    return [...segmentRows].reverse().filter((r) => {
      const k = r.email.trim().toLowerCase();
      if (seen.has(k)) return true;
      seen.add(k);
      return false;
    }).map((r) => r.id);
  }, [segmentRows]);

  async function removeIds(ids: string[], msg: string) {
    if (!ids.length || !confirm(msg)) return;
    try { await remove({ data: { code, ids } }); } catch { alert("La suppression n'a pas fonctionné."); }
    refresh();
  }

  function csv() {
    const lines = [["date", "email", "nom", "détail", "montant €"], ...rows.map((r) => [
      new Date(r.created_at).toLocaleDateString("fr-FR"), r.email, r.name ?? "", r.detail ?? "",
      r.amount_cents != null ? (r.amount_cents / 100).toFixed(2) : "",
    ])].map((l) => l.map((v) => `"${String(v).replace(/^([=+\-@\t\r])/, "'$1").replace(/"/g, '""')}"`).join(";"));
    const url = URL.createObjectURL(new Blob(["\ufeff" + lines.join("\n")], { type: "text/csv" }));
    Object.assign(document.createElement("a"), { href: url, download: `unlok-${segment}.csv` }).click();
  }

  if (!data) return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-3 px-6 font-body">
      <h1 className="font-display text-3xl">Espace privé</h1>
      <form onSubmit={(e) => { e.preventDefault(); refresh(); }} className="grid gap-3">
        <input type="password" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Code d'accès"
          className="rounded-lg border border-foreground/30 bg-background px-3 py-3 text-sm" />
        {error && <p className="text-sm text-destructive">{error}</p>}
        <button className="rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground">Entrer</button>
      </form>
    </main>
  );

  const btn = "rounded-lg border border-border px-4 py-2 text-sm font-semibold hover:border-primary hover:text-primary";
  return (
    <main className="mx-auto max-w-5xl px-4 py-8 font-body sm:px-6 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="font-display text-4xl">Espace Unlok</h1><p className="mt-2 text-sm text-muted-foreground">Ton activité, tes contacts et tes actions du jour</p></div>
        <button className={btn} onClick={() => refresh()}>Actualiser</button>
      </div>
      {error && <p className="mt-3 text-sm text-destructive" role="alert">{error}</p>}
      {!unsubscribed && <p className="mt-3 text-sm text-destructive" role="alert">Lecture des désinscriptions impossible. Les relances et les listes d'emails sont bloquées. Clique sur Actualiser pour réessayer.</p>}

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <button onClick={() => setTab("relance")}
          className="rounded-xl border border-border bg-card p-3 text-left transition hover:border-primary sm:p-4">
          <p className="text-xs text-muted-foreground">Relances prêtes</p>
          <p className="mt-1 font-display text-3xl text-primary">{stepFollowUpCount}</p>
        </button>
        <div className="rounded-xl border border-border bg-card p-3 sm:p-4">
          <p className="text-xs text-muted-foreground">Nouveaux (7 jours)</p>
          <p className="mt-1 font-display text-3xl">{recentCount}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-3 sm:p-4">
          <p className="text-xs text-muted-foreground">Nouveaux (hier)</p>
          <p className="mt-1 font-display text-3xl">{yesterdayCount}</p>
        </div>
        <button onClick={() => setTab("avis")}
          className="rounded-xl border border-border bg-card p-3 text-left transition hover:border-primary sm:p-4">
          <p className="text-xs text-muted-foreground">Avis en attente</p>
          <p className={`mt-1 font-display text-3xl ${pendingReviewsCount > 0 ? "text-primary" : ""}`}>{pendingReviewsCount}</p>
        </button>
      </div>

      <nav className="mt-6 grid grid-cols-2 gap-2 rounded-xl border border-border bg-card p-2 sm:grid-cols-4" aria-label="Navigation admin">
        {([{ key: "dashboard", label: "Tableau de bord" }, { key: "relance", label: `Relances · ${stepFollowUpCount}` }, { key: "contacts", label: "Contacts" }, { key: "avis", label: `Avis · ${data.reviews.length}` }] as const).map((item) => <button key={item.key} onClick={() => setTab(item.key)} aria-current={tab === item.key ? "page" : undefined} className={`rounded-lg px-3 py-3 text-sm font-semibold ${tab === item.key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>{item.label}</button>)}
      </nav>

      {tab === "dashboard" ? (
        <AdminDashboard customers={data.customers} period={period} onPeriod={(value) => { void navigate({ search: (prev) => ({ ...prev, period: value }) }); }} />
      ) : tab === "relance" ? (
        <div className="mt-6">
          {unsubscribed
            ? <><FollowUpAutomation code={code} /><BfFollowUps customers={data.customers} unsubscribed={unsubscribed} code={code} onRefresh={() => refresh()} /></>
            : <p className="rounded-xl border border-border bg-card/60 p-6 text-center text-sm text-muted-foreground">Aucune relance ne peut partir tant que la liste des désinscriptions n'est pas lisible.</p>}
        </div>
      ) : tab === "avis" ? (
        <section className="mt-6 grid gap-3">
          {data.reviews.map((r) => (
            <div key={r.id} className="rounded-xl border border-border bg-card p-4">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="text-primary">{"★".repeat(r.rating)}</span>
                <span className="rounded bg-primary/15 px-2 py-0.5 text-xs font-semibold text-primary">
                  {r.topic === "ramp" ? "Book RAMP" : r.topic === "tir" ? "Book Tir" : "Séances"}
                </span>
                <b>{r.name}</b>
                {r.role && <span className="text-muted-foreground">· {r.role}</span>}
                <span className="ml-auto text-xs text-muted-foreground">{r.approved ? "En ligne" : "En attente"}</span>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{r.message}</p>
              <div className="mt-3 flex gap-2">
                {r.approved
                  ? <button className={btn} onClick={async () => { await moderate({ data: { code, id: r.id, action: "hide" } }); refresh(); }}>Masquer</button>
                  : <button className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground" onClick={async () => { await moderate({ data: { code, id: r.id, action: "approve" } }); refresh(); }}>Publier</button>}
                <button className={btn} onClick={async () => { if (confirm("Supprimer cet avis ?")) { await moderate({ data: { code, id: r.id, action: "delete" } }); refresh(); } }}>Supprimer</button>
              </div>
            </div>
          ))}
          {!data.reviews.length && <p className="text-sm text-muted-foreground">Aucun avis pour l'instant.</p>}
        </section>
      ) : (
        <section className="mt-6">
          <h2 className="font-display text-3xl">Contacts</h2>
          <div className="my-4 flex flex-wrap gap-2" role="group" aria-label="Catégories de contacts">
            {SEGMENTS.map((s) => <button key={s.key} aria-pressed={segment === s.key} className={`${btn} ${segment === s.key ? "bg-primary text-primary-foreground" : ""}`} onClick={() => { void navigate({ search: (prev) => ({ ...prev, segment: s.key, filter: "tous", q: "" }) }); }}>{s.label} · {new Set(data.customers.filter((c) => c.segment === s.key).map((c) => c.email.trim().toLowerCase())).size}</button>)}
          </div>
          {segment === "coach" && <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filtres des coachs">{[{ key: "tous", label: "Tous" }, { key: "acheteurs", label: "Acheteurs uniquement" }, { key: "extraits", label: "Extraits sans achat" }].map((f) => <button key={f.key} aria-pressed={filter === f.key} className={`${btn} ${filter === f.key ? "border-primary text-primary" : ""}`} onClick={() => { void navigate({ search: (prev) => ({ ...prev, filter: f.key }) }); }}>{f.label}</button>)}</div>}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher un nom, un email ou un produit…"
              className="w-full rounded-lg border border-border bg-card py-2.5 pl-9 pr-4 text-sm outline-none focus:border-primary"
            />
          </div>

          <p className="mt-3 text-xs text-muted-foreground">{rows.length} enregistrements affichés · {emails.length} contacts uniques. Les inscriptions et achats restent distincts.{unsubscribed && unsubscribedShown > 0 ? ` ${unsubscribedShown} ${unsubscribedShown > 1 ? "désinscrits exclus" : "désinscrit exclu"} de la copie des emails et de Gmail.` : ""}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button className={`${btn} inline-flex items-center gap-1.5 disabled:opacity-50`} disabled={!unsubscribed} onClick={async () => { await navigator.clipboard.writeText(mailEmails.join(", ")); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>
              {copied ? <Check className="h-4 w-4 text-primary" /> : <Copy className="h-4 w-4" />}
              {copied ? "Copié !" : `Copier les ${mailEmails.length} emails`}
            </button>
            {unsubscribed && mailEmails.length > 0 && (
              <a className={`${btn} inline-flex items-center gap-1.5`} target="_blank" rel="noopener noreferrer" href={`https://mail.google.com/mail/?authuser=unlok.basketball@gmail.com&view=cm&fs=1&bcc=${encodeURIComponent(mailEmails.join(","))}&body=${encodeURIComponent(`\n\n${unsubscribeTextLine(UNSUBSCRIBE_PAGE_URL)}`)}`}>
                <Mail className="h-4 w-4" />Ouvrir dans Gmail
              </a>
            )}
            <button className={`${btn} inline-flex items-center gap-1.5`} onClick={csv}>
              <Download className="h-4 w-4" />Excel
            </button>
            {duplicates.length > 0 && (
              <button className={`${btn} inline-flex items-center gap-1.5`} onClick={() => removeIds(duplicates, `Supprimer ${duplicates.length} doublon(s) ? Le plus ancien de chaque email est gardé.`)}>
                <Trash2 className="h-4 w-4" />Doublons ({duplicates.length})
              </button>
            )}
          </div>

          <div className="mt-4 divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
            {rows.map((r) => {
              const badge = getContactBadge(r);
              const detail = cleanDetail(r.detail);
              return (
                <div key={r.id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded px-2 py-0.5 text-xs font-semibold ${badge.paid ? "bg-primary/15 text-primary" : "bg-secondary text-muted-foreground"}`}>
                        {badge.label}
                      </span>
                      {r.name && <span className="font-semibold">{r.name}</span>}
                      <span className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleDateString("fr-FR")}</span>
                      {unsubscribed?.has(r.email.trim().toLowerCase()) && <span className="rounded border border-border px-1.5 py-0.5 text-[11px] text-muted-foreground">Désinscrit</span>}
                    </div>
                    <p className="mt-1 truncate text-sm text-foreground">{r.email}</p>
                    {detail && <p className="mt-0.5 truncate text-xs text-muted-foreground">{detail}</p>}
                  </div>
                  <div className="flex shrink-0 items-center gap-4">
                    <span className={`text-sm font-semibold ${badge.paid ? "text-primary" : "text-muted-foreground"}`}>
                      {r.amount_cents != null ? `${(r.amount_cents / 100).toFixed(2)} €` : "Gratuit"}
                    </span>
                    <button
                      className="text-xs text-muted-foreground hover:text-destructive"
                      onClick={() => removeIds([r.id], `Supprimer ${r.email} ?`)}
                    >
                      Supprimer
                    </button>
                  </div>
                </div>
              );
            })}
            {!rows.length && (
              <p className="p-6 text-center text-sm text-muted-foreground">
                {query.trim() ? "Aucun contact trouvé pour cette recherche." : "Aucun contact pour l'instant."}
              </p>
            )}
          </div>
        </section>
      )}
    </main>
  );
}
