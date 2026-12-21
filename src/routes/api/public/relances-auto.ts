import { createFileRoute } from "@tanstack/react-router";

// Appelé par le déclencheur horaire de la base, avec un jeton que seuls la base et le serveur connaissent.
export const Route = createFileRoute("/api/public/relances-auto")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const { timingSafeEqual } = await import("node:crypto");
          const { readAutomation } = await import("@/lib/follow-up-log.server");
          const { token } = await readAutomation();
          const given = Buffer.from(request.headers.get("authorization") ?? "", "utf8");
          const expected = Buffer.from(`Bearer ${token}`, "utf8");
          if (token.length < 32 || given.length !== expected.length || !timingSafeEqual(given, expected)) {
            return new Response("Accès refusé", { status: 401 });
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
