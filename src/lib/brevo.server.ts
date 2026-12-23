import type { EmailMessage } from "./tunnel-email";

// Brevo passe par la connexion Lovable du projet : la clé reste chez Lovable, jamais dans le code.
const BREVO_GATEWAY_URL = "https://connector-gateway.lovable.dev/brevo/v3";
export const BREVO_SENDER = { name: "Florian, Unlok", email: "florian@mail.unlokbasketball.com" } as const;
export const BREVO_REPLY_TO = { name: "Florian, Unlok", email: "unlok.basketball@gmail.com" } as const;

export function isBrevoReady(): boolean {
  return Boolean(process.env["LOVABLE_API_KEY"] && process.env["BREVO_API_KEY"]);
}

export function brevoPayload(message: EmailMessage & { to: string; tag: string; unsubscribeUrl?: string }) {
  return {
    sender: BREVO_SENDER,
    replyTo: BREVO_REPLY_TO,
    to: [{ email: message.to }],
    subject: message.subject,
    htmlContent: message.html,
    textContent: message.text,
    tags: [message.tag],
    ...(message.unsubscribeUrl
      ? { headers: { "List-Unsubscribe": `<${message.unsubscribeUrl}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } }
      : {}),
  };
}

export async function sendBrevoEmail(message: Parameters<typeof brevoPayload>[0]): Promise<void> {
  if (!isBrevoReady()) throw new Error("Brevo non relié");
  const response = await fetch(`${BREVO_GATEWAY_URL}/smtp/email`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env["LOVABLE_API_KEY"]}`,
      "X-Connection-Api-Key": process.env["BREVO_API_KEY"]!,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(brevoPayload(message)),
  });
  if (!response.ok) {
    console.error(`Brevo send failed [${response.status}]: ${(await response.text()).slice(0, 300)}`);
    throw new Error(`Échec Brevo [${response.status}]`);
  }
}

/** Email envoyé une seule fois par adresse et par campagne. Ne bloque jamais l'inscription ni l'achat. */
export async function sendOnce(campaign: string, message: Parameters<typeof brevoPayload>[0]): Promise<boolean> {
  if (!isBrevoReady()) return false;
  const { claimSend, releaseSend } = await import("./follow-up-log.server");
  try {
    if (!(await claimSend(campaign, message.to))) return false;
  } catch (err) {
    console.error("Send log error:", err instanceof Error ? err.message : err);
    return false;
  }
  try {
    await sendBrevoEmail(message);
    return true;
  } catch (err) {
    console.error("Tunnel email error:", err instanceof Error ? err.message : err);
    // Refus clair : on libère, pour pouvoir réessayer. Sinon l'email est peut être parti.
    if (err instanceof Error && /^Échec Brevo \[4\d\d\]/.test(err.message)) await releaseSend(campaign, message.to);
    return false;
  }
}
