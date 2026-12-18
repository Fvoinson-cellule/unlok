import { createFileRoute } from "@tanstack/react-router";

// Désinscription en un clic (en tête List-Unsubscribe-Post des messageries).
// Seul un jeton signé valide est accepté : aucune adresse n'est lue ni renvoyée.
export const Route = createFileRoute("/api/public/unsubscribe")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        const token = new URL(request.url).searchParams.get("t");
        const { verifyUnsubscribeToken, recordUnsubscribe } = await import("@/lib/unsubscribe.server");
        const email = await verifyUnsubscribeToken(token);
        if (!email) return new Response("Jeton invalide", { status: 400 });
        try {
          await recordUnsubscribe(email);
        } catch (err) {
          console.error("One click unsubscribe failed:", err);
          return new Response("Erreur", { status: 500 });
        }
        return new Response("ok", { status: 200 });
      },
      // Une ouverture simple ne désinscrit pas : elle mène à la page de confirmation.
      GET: async ({ request }) => {
        const source = new URL(request.url);
        const target = new URL("/desinscription", source);
        const token = source.searchParams.get("t");
        if (token) target.searchParams.set("t", token);
        return new Response(null, { status: 302, headers: { Location: target.toString() } });
      },
    },
  },
});
