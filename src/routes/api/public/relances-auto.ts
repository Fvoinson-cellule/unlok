import { createFileRoute } from "@tanstack/react-router";

// Appelé par le planificateur géré. L'action "noel" (corps JSON {"action":"noel"} ou "?action=noel") traite la demande de Noël en cours, sinon ce sont les relances de 8h.
// Le planificateur géré n'accepte pas de paramètre dans le chemin : il envoie donc l'action dans le corps.
export const Route = createFileRoute("/api/public/relances-auto")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { isScheduledRequest } = await import("@/lib/schedule-auth.server");
        if (!(await isScheduledRequest(request))) return new Response("Accès refusé", { status: 401 });
        try {
          const body: unknown = await request.json().catch(() => null);
          const bodyAction =
            typeof body === "object" && body !== null && "action" in body ? body.action : null;
          if (new URL(request.url).searchParams.get("action") === "noel" || bodyAction === "noel") {
            const { runNoelRequest } = await import("@/lib/noel-send.server");
            return Response.json(await runNoelRequest());
          }
          const { runAutoFollowUps } = await import("@/lib/auto-follow-up.server");
          return Response.json(await runAutoFollowUps());
        } catch (err) {
          console.error("Automatic follow ups failed:", err instanceof Error ? err.message : err);
          return new Response("Erreur", { status: 500 });
        }
      },
    },
  },
});
