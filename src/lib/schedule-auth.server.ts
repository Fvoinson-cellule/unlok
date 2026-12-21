import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

/**
 * Vrai seulement pour un appel authentifié du planificateur géré.
 * La vérification lit uniquement l'en tête Authorization : le corps de la requête reste intact.
 * Tout autre cas, y compris une erreur ou un secret absent, est refusé.
 */
export async function isScheduledRequest(request: Request): Promise<boolean> {
  try {
    return (await authenticateCronRequest(request)) === null;
  } catch {
    return false;
  }
}
