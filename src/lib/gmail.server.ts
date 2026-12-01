const GMAIL_GATEWAY_URL = "https://connector-gateway.lovable.dev/google_mail/gmail/v1";

export async function sendGmailMessage(raw: string): Promise<{ id: string }> {
  const lovableApiKey = process.env["LOVABLE_API_KEY"];
  if (!lovableApiKey) throw new Error("LOVABLE_API_KEY manquant");
  const gmailApiKey = process.env["GOOGLE_MAIL_API_KEY"];
  if (!gmailApiKey) throw new Error("GOOGLE_MAIL_API_KEY manquant");

  const response = await fetch(`${GMAIL_GATEWAY_URL}/users/me/messages/send`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${lovableApiKey}`,
      "X-Connection-Api-Key": gmailApiKey,
      "Content-Type": "application/json",
    },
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