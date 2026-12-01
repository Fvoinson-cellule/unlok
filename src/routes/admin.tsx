import { canonicalHead } from "@/lib/seo";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState } from "react";
import { CheckCheck, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BfFollowUps } from "@/components/bf-follow-ups";
import { deleteCustomers, getAdminData, markCustomerFollowedUp, moderateReview } from "@/lib/admin.functions";
import { getBfFollowUpGroups } from "@/lib/bf-follow-up";
import { getBookFollowUpGroups, getDueFollowUps } from "@/lib/follow-up";

export const Route = createFileRoute("/admin")({
  staticData: { sitemap: "exclude-subtree" },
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

function Admin() {
  const load = useServerFn(getAdminData);
  const moderate = useServerFn(moderateReview);
  const remove = useServerFn(deleteCustomers);
  const markFollowedUp = useServerFn(markCustomerFollowedUp);
  const [code, setCode] = useState("");
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"relance" | (typeof SEGMENTS)[number]["key"]>("relance");
  const [copied, setCopied] = useState(false);
  const [markingId, setMarkingId] = useState<string | null>(null);

  async function refresh(c = code) {
    setError(null);
    try { setData(await load({ data: { code: c } })); } catch { setError("Code incorrect."); }
  }

  const dueFollowUps = useMemo(() => getDueFollowUps(data?.customers ?? []), [data]);
  const followUpGroups = useMemo(() => getBookFollowUpGroups(dueFollowUps), [dueFollowUps]);
  const stepFollowUpCount = useMemo(
    () => getBfFollowUpGroups(data?.customers ?? []).reduce((sum, group) => sum + group.emails.length, 0),
    [data],
  );
  const rows = useMemo(() => (data?.customers ?? []).filter((c) => c.segment === tab), [data, tab]);
  const emails = useMemo(() => [...new Set(rows.map((r) => r.email))], [rows]);

  const duplicates = useMemo(() => {
    const seen = new Set<string>();
    return [...rows].reverse().filter((r) => {
      const k = r.email.trim().toLowerCase();
      if (seen.has(k)) return true;
      seen.add(k);
      return false;
    }).map((r) => r.id);
  }, [rows]);

  async function removeIds(ids: string[], msg: string) {
    if (!ids.length || !confirm(msg)) return;
    try { await remove({ data: { code, ids } }); } catch { alert("La suppression n'a pas fonctionné."); }
    refresh();
  }

  async function handleMarkFollowedUp(id: string) {
    setMarkingId(id);
    try {
      await markFollowedUp({ data: { code, id } });
      await refresh();
    } catch {
      alert("Impossible d'enregistrer la relance.");
    } finally {
      setMarkingId(null);
    }
  }

  async function handleMarkGroup(group: (typeof followUpGroups)[number]) {
    const label = group.kind === "tir" ? "Tir" : "RAMP";
    if (!group.ids.length || !confirm(`As tu envoyé la relance ${label} dans Gmail aux ${group.emails.length} contacts ?`)) return;
    setMarkingId(group.kind);
    try {
      for (const id of group.ids) {
        await markFollowedUp({ data: { code, id } });
      }
    } catch {
      alert("Certaines relances n'ont pas pu être enregistrées. Les contacts restants pourront être validés à nouveau.");
    } finally {
      await refresh();
      setMarkingId(null);
    }
  }

  function csv() {
    const lines = [["date", "email", "nom", "détail", "montant €"], ...rows.map((r) => [
      new Date(r.created_at).toLocaleDateString("fr-FR"), r.email, r.name ?? "", r.detail ?? "",
      r.amount_cents != null ? (r.amount_cents / 100).toFixed(2) : "",
    ])].map((l) => l.map((v) => `"${String(v).replace(/^([=+\-@\t\r])/, "'$1").replace(/"/g, '""')}"`).join(";"));
    const url = URL.createObjectURL(new Blob(["\ufeff" + lines.join("\n")], { type: "text/csv" }));
    Object.assign(document.createElement("a"), { href: url, download: `unlok-${tab}.csv` }).click();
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
    <main className="mx-auto max-w-6xl px-6 py-12 font-body">
      <h1 className="font-display text-4xl">Mes clients</h1>
      <div className="mt-6 flex flex-wrap gap-2">
        <button onClick={() => setTab("relance")}
          className={`rounded-lg px-4 py-2 text-sm font-semibold ${tab === "relance" ? "bg-primary text-primary-foreground" : "border border-border"}`}>
          Relances · {stepFollowUpCount}
        </button>
        {SEGMENTS.map((s) => {
          const n = new Set(data.customers.filter((c) => c.segment === s.key).map((c) => c.email)).size;
          return (
            <button key={s.key} onClick={() => setTab(s.key)}
              className={`rounded-lg px-4 py-2 text-sm font-semibold ${tab === s.key ? "bg-primary text-primary-foreground" : "border border-border"}`}>
              {s.label} · {n} <span className="font-normal opacity-70">({s.hint})</span>
            </button>
          );
        })}
      </div>
      {tab === "relance" ? (
        <div className="mt-6 grid gap-3">
          <BfFollowUps customers={data.customers} code={code} onRefresh={() => refresh()} />
          <details className="mt-8 rounded-xl border border-border p-4">
            <summary className="cursor-pointer text-sm font-semibold text-muted-foreground hover:text-foreground">
              Suivi individuel J+2 ({dueFollowUps.length})
            </summary>
            <div className="mt-4 grid gap-3">
              <div className="grid gap-4 border-b border-border pb-6 sm:grid-cols-2">
                {followUpGroups.map((group) => {
                  const label = group.kind === "tir" ? "Tir" : "RAMP";
                  return (
                    <div key={group.kind} className="min-w-0">
                      <h3 className="mb-3 font-display text-2xl">Book {label} · {group.emails.length}</h3>
                      <div className="flex flex-wrap gap-2">
                        {group.gmailUrl ? (
                          <Button asChild>
                            <a href={group.gmailUrl} target="_blank" rel="noopener noreferrer">
                              <Mail aria-hidden="true" />Relancer tous les {label}
                            </a>
                          </Button>
                        ) : (
                          <Button disabled><Mail aria-hidden="true" />Relancer tous les {label}</Button>
                        )}
                        <Button variant="outline" disabled={!group.ids.length || markingId !== null}
                          onClick={() => handleMarkGroup(group)}>
                          <CheckCheck aria-hidden="true" />
                          {markingId === group.kind ? "Enregistrement…" : `Valider les relances ${label}`}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
              {dueFollowUps.map((item) => (
                <div key={item.customer.id} className="flex flex-col gap-3 rounded-xl border border-border p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span className="rounded bg-primary/15 px-2 py-0.5 font-semibold text-primary">{item.label}</span>
                      <span>Inscrit le {new Date(item.customer.created_at).toLocaleDateString("fr-FR")} · J+{item.daysSince}</span>
                    </div>
                    <p className="mt-1 truncate text-sm font-semibold">{item.customer.email}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <a href={item.gmailUrl} target="_blank" rel="noopener noreferrer"
                      className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
                      Relancer
                    </a>
                    <button className={btn} disabled={markingId !== null}
                      onClick={() => handleMarkFollowedUp(item.customer.id)}>
                      {markingId === item.customer.id ? "Enregistrement…" : "Marquer comme relancé"}
                    </button>
                  </div>
                </div>
              ))}
              {!dueFollowUps.length && <p className="text-sm text-muted-foreground">Aucun contact à relancer individuellement aujourd'hui.</p>}
            </div>
          </details>
        </div>
      ) : (
        <>
          <div className="mt-4 flex flex-wrap gap-2">
            <a className={btn} href={`mailto:unlok.basketball@gmail.com?bcc=${encodeURIComponent(emails.join(","))}`}>Écrire via mon appli</a>
            <a className={btn} target="_blank" rel="noopener noreferrer" href={`https://mail.google.com/mail/?authuser=unlok.basketball@gmail.com&view=cm&fs=1&bcc=${encodeURIComponent(emails.join(","))}`}>Ouvrir dans Gmail</a>
            <button className={btn} onClick={async () => { await navigator.clipboard.writeText(emails.join(", ")); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>
              {copied ? "Copié !" : `Copier les ${emails.length} emails`}
            </button>
            <button className={btn} onClick={csv}>Télécharger (Excel)</button>
            <button className={btn} disabled={!duplicates.length} onClick={() => removeIds(duplicates, `Supprimer ${duplicates.length} doublon(s) ? Le plus ancien de chaque email est gardé.`)}>
              Supprimer les doublons ({duplicates.length})
            </button>
          </div>
          <div className="mt-6 overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-left text-sm">
              <thead className="text-muted-foreground"><tr><th className="p-3">Date</th><th className="p-3">Email</th><th className="p-3">Nom</th><th className="p-3">Détail</th><th className="p-3">Montant</th><th className="p-3"></th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-t border-border align-top">
                    <td className="p-3 whitespace-nowrap">{new Date(r.created_at).toLocaleDateString("fr-FR")}</td>
                    <td className="p-3">{r.email}</td><td className="p-3">{r.name}</td>
                    <td className="p-3 text-muted-foreground">{r.detail}</td>
                    <td className="p-3 whitespace-nowrap">{r.amount_cents != null ? `${(r.amount_cents / 100).toFixed(2)} €` : "Gratuit"}</td>
                    <td className="p-3"><button className="text-xs text-muted-foreground underline hover:text-destructive" onClick={() => removeIds([r.id], `Supprimer ${r.email} ?`)}>Supprimer</button></td>
                  </tr>
                ))}
                {!rows.length && <tr><td className="p-3 text-muted-foreground" colSpan={6}>Aucun contact pour l'instant.</td></tr>}
              </tbody>
            </table>
          </div>
        </>
      )}

      <h2 className="mt-16 font-display text-3xl">Avis clients</h2>
      <div className="mt-4 grid gap-3">
        {data.reviews.map((r) => (
          <div key={r.id} className="rounded-xl border border-border p-4">
            <div className="text-sm"><span className="text-primary">{"★".repeat(r.rating)}</span> <span className="rounded bg-primary/15 px-2 py-0.5 text-xs text-primary">{r.topic === "ramp" ? "Book RAMP" : r.topic === "tir" ? "Book Tir" : "Séances"}</span> <b>{r.name}</b> {r.role && `· ${r.role}`} · {r.approved ? "En ligne" : "En attente"}</div>
            <p className="mt-2 text-sm text-muted-foreground">{r.message}</p>
            <div className="mt-3 flex gap-2">
              {r.approved
                ? <button className={btn} onClick={async () => { await moderate({ data: { code, id: r.id, action: "hide" } }); refresh(); }}>Masquer</button>
                : <button className={btn} onClick={async () => { await moderate({ data: { code, id: r.id, action: "approve" } }); refresh(); }}>Publier</button>}
              <button className={btn} onClick={async () => { if (confirm("Supprimer cet avis ?")) { await moderate({ data: { code, id: r.id, action: "delete" } }); refresh(); } }}>Supprimer</button>
            </div>
          </div>
        ))}
        {!data.reviews.length && <p className="text-sm text-muted-foreground">Aucun avis pour l'instant.</p>}
      </div>
    </main>
  );
}
