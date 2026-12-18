import { createFileRoute, Link, type ErrorComponentProps } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { canonicalHead } from "@/lib/seo";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { checkUnsubscribeToken, unsubscribeWithEmail, unsubscribeWithToken } from "@/lib/unsubscribe.functions";

export const Route = createFileRoute("/desinscription")({
  staticData: { sitemap: false },
  validateSearch: (search: Record<string, unknown>): { t?: string } =>
    typeof search["t"] === "string" && search["t"] ? { t: search["t"] } : {},
  loaderDeps: ({ search }) => ({ t: search.t }),
  loader: async ({ deps }): Promise<{ valid: boolean }> =>
    deps.t ? checkUnsubscribeToken({ data: { token: deps.t.slice(0, 1200) } }) : { valid: false },
  head: () => ({
    links: canonicalHead("/desinscription").links,
    meta: [
      ...canonicalHead("/desinscription").meta,
      { title: "Désinscription · Unlok" },
      { name: "description", content: "Ne plus recevoir les emails de relance Unlok." },
      { property: "og:title", content: "Désinscription · Unlok" },
      { property: "og:description", content: "Ne plus recevoir les emails de relance Unlok." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  errorComponent: UnsubscribeError,
  notFoundComponent: () => <Shell><Form token={undefined} tokenValid={false} /></Shell>,
  component: Desinscription,
});

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground font-body antialiased">
      <SiteNav />
      <main className="mx-auto max-w-xl px-6 py-16 sm:py-24">
        <h1 className="font-display text-4xl tracking-tight">Désinscription</h1>
        {children}
        <Link to="/" className="mt-10 inline-block text-sm text-muted-foreground transition-colors hover:text-foreground">
          Retour à l'accueil
        </Link>
      </main>
      <SiteFooter />
    </div>
  );
}

function UnsubscribeError(_props: ErrorComponentProps) {
  return <Shell><Form token={undefined} tokenValid={false} /></Shell>;
}

function Desinscription() {
  const { t } = Route.useSearch();
  const { valid } = Route.useLoaderData();
  return <Shell><Form token={t} tokenValid={valid} /></Shell>;
}

function Form({ token, tokenValid }: { token: string | undefined; tokenValid: boolean }) {
  const byToken = useServerFn(unsubscribeWithToken);
  const byEmail = useServerFn(unsubscribeWithEmail);
  const [useEmail, setUseEmail] = useState(!tokenValid || !token);
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      const result = useEmail || !token
        ? await byEmail({ data: { email } })
        : await byToken({ data: { token } });
      if (result.ok) setDone(true);
      else if (result.reason === "format") setError("Vérifie ton adresse email.");
      else if (result.reason === "invalid") {
        setUseEmail(true);
        setError("Ce lien n'est pas valable. Entre ton adresse email pour te désinscrire.");
      } else setError("La désinscription n'a pas fonctionné. Réessaie dans un instant.");
    } catch {
      setError("La désinscription n'a pas fonctionné. Réessaie dans un instant.");
    } finally {
      setPending(false);
    }
  }

  if (done) {
    return <p role="status" className="mt-8 text-lg text-foreground">C'est fait. Tu ne recevras plus ces emails.</p>;
  }

  return (
    <form onSubmit={submit} noValidate className="mt-8 grid gap-4">
      <p className="text-sm leading-relaxed text-muted-foreground">
        {useEmail
          ? "Entre ton adresse email pour ne plus recevoir les emails de relance Unlok."
          : "Clique sur le bouton pour ne plus recevoir les emails de relance Unlok."}
        {" "}Les emails liés à un achat ou à un paiement ne sont pas concernés.
      </p>
      {useEmail && token && !error && (
        <p className="text-sm text-muted-foreground">Ce lien n'est pas valable. Tu peux te désinscrire avec ton adresse email.</p>
      )}
      {useEmail && (
        <div className="grid gap-2">
          <label htmlFor="unsubscribe-email" className="text-sm font-semibold">Ton adresse email</label>
          <input
            id="unsubscribe-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            maxLength={254}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="w-full rounded-lg border border-border bg-card px-3 py-3 text-sm outline-hidden focus:border-primary"
          />
        </div>
      )}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div>
        <Button type="submit" disabled={pending}>{pending ? "Un instant…" : "Me désinscrire"}</Button>
      </div>
    </form>
  );
}
