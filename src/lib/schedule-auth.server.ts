/**
 * Vrai seulement pour un appel authentifié du planificateur géré.
 * Tant que l'authentification gérée n'est pas branchée ici, tout est refusé.
 */
export async function isScheduledRequest(_request: Request): Promise<boolean> {
  return false;
}
