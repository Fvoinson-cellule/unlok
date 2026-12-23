import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { type StripeEnv, verifyWebhook } from "@/lib/stripe.server";
import type { Database } from "@/integrations/supabase/types";
import { videoSource } from "@/lib/extrait-video.schema";
import { leadSource, saleDetail } from "@/lib/sale-source";

// Defer client construction until first use so env var availability is not
// assumed at module load time.
let _supabase: ReturnType<typeof createClient<Database>> | null = null;
function getSupabase() {
  if (!_supabase) {
    _supabase = createClient<Database>(
      process.env['SUPABASE_URL']!,
      process.env['SUPABASE_SERVICE_ROLE_KEY']!,
    );
  }
  return _supabase;
}

/** Les PDF achetés arrivent aussi par email, une seule fois par paiement. */
async function sendBooksByEmail(to: string, product: "ramp" | "tir" | "pack", sessionId: string) {
  try {
    const { sendOnce } = await import("@/lib/brevo.server");
    const { buildTunnelEmail } = await import("@/lib/tunnel-email");
    const buttons: { label: string; url: string }[] = [];
    const absolute = (url: string) => (url.startsWith("http") ? url : `https://unlokbasketball.com${url}`);
    if (product !== "tir") buttons.push({ label: "Télécharger le Book RAMP", url: absolute((await import("@/assets/Pack-RAMP-Unlok.pdf.asset.json")).default.url) });
    if (product !== "ramp") buttons.push({ label: "Télécharger le Book de Tir", url: absolute((await import("@/assets/Book-Tir-Unlok.pdf.asset.json")).default.url) });
    await sendOnce(`achat:${sessionId}`, { ...buildTunnelEmail("achat", { buttons }), to, tag: "achat" });
  } catch (err) {
    console.error("Email des books :", err instanceof Error ? err.message : err);
  }
}

async function handleCheckoutCompleted(session: any, env: StripeEnv) {
  // SEPA et autres paiements différés : ne confirmer que si le paiement
  // n'est pas en attente. no_payment_required = total zéro, à confirmer.
  if (session.payment_status === "unpaid") return;

  // Carte vendue par lien de paiement privé (ex. carte 8 séances).
  const linkCard = session.metadata?.linkCard;
  if (linkCard) {
    const email = session.customer_details?.email ?? session.customer_email;
    const { error } = await getSupabase().rpc("credit_link_card", {
      p_email: email,
      p_full_name: session.customer_details?.name ?? "",
      p_card_type: linkCard,
      p_sessions: Number(session.metadata?.sessions ?? 0),
      p_amount_cents: session.amount_total ?? 0,
      p_checkout_session_id: session.id,
    });
    if (error) console.error("credit_link_card a échoué", error, env);
    return;
  }

  const buyerEmail = String(session.customer_details?.email ?? session.customer_email ?? "").toLowerCase();
  const addCustomer = async (segment: "coach" | "joueur", detail: string) => {
    if (!buyerEmail) return;
    const { error } = await getSupabase().from("customers").upsert(
      { segment, email: buyerEmail, name: session.customer_details?.name ?? null, detail: detail.slice(0, 500), amount_cents: session.amount_total ?? null, source_id: `stripe:${session.id}` },
      { onConflict: "source_id", ignoreDuplicates: true },
    );
    if (error) console.error("customers insert a échoué", error);
  };

  // Books numériques : livraison par téléchargement après vérification du paiement.
  const digitalProduct = session.metadata?.product;
  if (digitalProduct === "ramp" || digitalProduct === "tir" || digitalProduct === "pack") {
    const detail = digitalProduct === "ramp" ? "Book RAMP" : digitalProduct === "tir" ? "Book Tir" : "Pack Book RAMP + Book Tir";
    // Le code promo validé par le serveur à la création du paiement est conservé avec la vente.
    // Provenance : le lien de la visite, sinon celle de la dernière demande d'extrait du même coach.
    let source = videoSource(session.metadata?.source);
    if (source === "autre" && buyerEmail) {
      const { data } = await getSupabase().from("customers").select("detail").eq("email", buyerEmail).is("amount_cents", null).order("created_at", { ascending: false });
      source = leadSource((data ?? []).map((row) => row.detail));
    }
    await addCustomer("coach", saleDetail(detail, source, session.metadata?.promo_code));
    if (env === "live" && buyerEmail) await sendBooksByEmail(buyerEmail, digitalProduct, session.id);
    return;
  }

  const bookingId = session.metadata?.bookingId;
  // Paiement express d'une séance déjà convenue : rien à confirmer en base.
  if (!bookingId && session.metadata?.express) {
    const m = session.metadata;
    const players = Object.keys(m).filter((k) => k.startsWith("joueur")).sort().map((k) => m[k]).join(" | ");
    await addCustomer("joueur", `${m.express} · format ${m.format} · ${m.personnes} place(s) · ${players}`);
    const trialEmails = String(session.metadata?.trialEmails ?? "").split(",").filter(Boolean);
    if (trialEmails.length) {
      const { error } = await getSupabase()
        .from("trial_emails")
        .upsert(trialEmails.map((email) => ({ email, checkout_session_id: session.id })), { onConflict: "email", ignoreDuplicates: true });
      if (error) console.error("trial_emails insert a échoué", error, env);
    }
    return;
  }
  if (!bookingId) {
    console.error("checkout.session.completed sans bookingId");
    return;
  }
  const { error } = await getSupabase().rpc("confirm_paid_booking", {
    p_booking_id: bookingId,
    p_checkout_session_id: session.id,
    p_amount_cents: session.amount_total ?? null,
  });
  if (error) console.error("confirm_paid_booking a échoué", error, env);
}

async function handleSubscriptionCreated(subscription: any, _env: StripeEnv) {
  const bookingId = subscription.metadata?.bookingId;
  if (!bookingId) return;
  await getSupabase()
    .from("coaching_bookings")
    .update({ stripe_subscription_id: subscription.id })
    .eq("id", bookingId);
}

async function handleSubscriptionDeleted(subscription: any, _env: StripeEnv) {
  const bookingId = subscription.metadata?.bookingId;
  if (!bookingId) {
    console.error("customer.subscription.deleted sans bookingId");
    return;
  }
  const { error } = await getSupabase().rpc("release_subscription_booking", {
    p_booking_id: bookingId,
  });
  if (error) console.error("release_subscription_booking a échoué", error);
}

async function handleWebhook(req: Request, env: StripeEnv) {
  const event = await verifyWebhook(req, env);

  switch (event.type) {
    case "checkout.session.completed":
      await handleCheckoutCompleted(event.data.object, env);
      break;
    case "customer.subscription.created":
      await handleSubscriptionCreated(event.data.object, env);
      break;
    case "customer.subscription.deleted":
      await handleSubscriptionDeleted(event.data.object, env);
      break;
    case "customer.subscription.updated":
    case "checkout.session.async_payment_succeeded":
    case "invoice.paid":
    case "invoice.payment_failed":
      // L'état d'abonnement utile ici est l'annulation finale (deleted).
      break;
    default:
      console.log("Événement non géré :", event.type);
  }
}

export const Route = createFileRoute("/api/public/payments/webhook")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        const rawEnv = new URL(request.url).searchParams.get("env");
        if (rawEnv !== "sandbox" && rawEnv !== "live") {
          console.error("Webhook reçu avec un paramètre env invalide :", rawEnv);
          return Response.json({ received: true, ignored: "invalid env" });
        }
        const env: StripeEnv = rawEnv;
        try {
          await handleWebhook(request, env);
          return Response.json({ received: true });
        } catch (e) {
          console.error("Erreur webhook :", e);
          return new Response("Webhook error", { status: 400 });
        }
      },
    },
  },
});
