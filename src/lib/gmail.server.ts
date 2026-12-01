const GMAIL_GATEWAY_URL = "https://connector-gateway.lovable.dev/google_mail/gmail/v1";
const DEFAULT_SEND_AS_EMAIL = "unlok.basketball@gmail.com";

function gmailHeaders(): Record<string, string> {
  const lovableApiKey = process.env["LOVABLE_API_KEY"];
  if (!lovableApiKey) throw new Error("LOVABLE_API_KEY manquant");
  const gmailApiKey = process.env["GOOGLE_MAIL_API_KEY"];
  if (!gmailApiKey) throw new Error("GOOGLE_MAIL_API_KEY manquant");
  return {
    Authorization: `Bearer ${lovableApiKey}`,
    "X-Connection-Api-Key": gmailApiKey,
    "Content-Type": "application/json",
  };
}

type GmailSendAsEntry = {
  sendAsEmail?: string;
  signature?: string;
  isPrimary?: boolean;
  isDefault?: boolean;
};

export async function getGmailSignature(preferredEmail = DEFAULT_SEND_AS_EMAIL): Promise<string | null> {
  try {
    const response = await fetch(`${GMAIL_GATEWAY_URL}/users/me/settings/sendAs`, {
      method: "GET",
      headers: gmailHeaders(),
    });
    if (!response.ok) {
      const errorBody = await response.text();
      console.error(`Gmail sendAs read failed [${response.status}]: ${errorBody}`);
      return null;
    }
    const data = (await response.json()) as { sendAs?: GmailSendAsEntry[] };
    const list = data.sendAs ?? [];
    const target = preferredEmail.trim().toLowerCase();
    const match =
      list.find((entry) => entry.sendAsEmail?.trim().toLowerCase() === target && entry.signature?.trim()) ??
      list.find((entry) => entry.isPrimary && entry.signature?.trim()) ??
      list.find((entry) => entry.isDefault && entry.signature?.trim()) ??
      list.find((entry) => entry.signature?.trim());
    return match?.signature?.trim() || null;
  } catch (err) {
    console.error("Gmail signature lookup failed:", err);
    return null;
  }
}

export async function sendGmailMessage(raw: string): Promise<{ id: string }> {
  const response = await fetch(`${GMAIL_GATEWAY_URL}/users/me/messages/send`, {
    method: "POST",
    headers: gmailHeaders(),
    body: JSON.stringify({ raw }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    console.error(`Gmail send failed [${response.status}]: ${errorBody}`);
    throw new Error(`Échec Gmail [${response.status}]`);
  }

  const data = (await response.json()) as { id?: string };
  return { id: data.id ?? "" };
}