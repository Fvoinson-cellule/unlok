import { createHmac, timingSafeEqual } from "node:crypto";
import { isValidEmail, normalizeEmail } from "./unsubscribe";

// Jeton de désinscription : l'email est chiffré (AES GCM) puis signé (HMAC SHA 256).
// Il ne contient donc jamais l'adresse en clair et n'expire pas.
const MAX_TOKEN_LENGTH = 1200;

function getSecret(): string {
  const secret = process.env["UNSUBSCRIBE_SECRET"];
  if (!secret || secret.length < 32) throw new Error("UNSUBSCRIBE_SECRET manquant");
  return secret;
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function fromHex(hex: string): Uint8Array<ArrayBuffer> | null {
  if (hex.length % 2 !== 0 || !/^[0-9a-f]*$/.test(hex)) return null;
  const out = new Uint8Array(new ArrayBuffer(hex.length / 2));
  for (let i = 0; i < out.length; i += 1) out[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

function sign(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(`unlok-unsubscribe-mac:${payload}`).digest("hex");
}

async function encryptionKey(secret: string): Promise<CryptoKey> {
  const raw = createHmac("sha256", secret).update("unlok-unsubscribe-enc").digest();
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  bytes.set(raw);
  return crypto.subtle.importKey("raw", bytes, "AES-GCM", false, ["encrypt", "decrypt"]);
}

export async function createUnsubscribeToken(email: string, secret: string = getSecret()): Promise<string> {
  const normalized = normalizeEmail(email);
  if (!isValidEmail(normalized)) throw new Error("email");
  const iv = crypto.getRandomValues(new Uint8Array(new ArrayBuffer(12)));
  const plain = new TextEncoder().encode(normalized);
  const data = new Uint8Array(new ArrayBuffer(plain.length));
  data.set(plain);
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await encryptionKey(secret), data));
  const payload = toHex(iv) + toHex(cipher);
  return `${payload}.${sign(payload, secret)}`;
}

/** Renvoie l'email normalisé d'un jeton authentique, sinon null. Comparaison à temps constant. */
export async function verifyUnsubscribeToken(token: unknown, secret?: string): Promise<string | null> {
  try {
    if (typeof token !== "string" || !token || token.length > MAX_TOKEN_LENGTH) return null;
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [payload, signature] = parts as [string, string];
    const key = secret ?? getSecret();
    const expected = Buffer.from(sign(payload, key), "utf8");
    const given = Buffer.from(signature, "utf8");
    if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
    const bytes = fromHex(payload);
    if (!bytes || bytes.length <= 12 + 16) return null;
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes.slice(0, 12) }, await encryptionKey(key), bytes.slice(12));
    const email = new TextDecoder().decode(plain);
    return isValidEmail(email) && normalizeEmail(email) === email ? email : null;
  } catch {
    return null;
  }
}

const PAGE = 1000;

/** Toutes les adresses désinscrites. Lève une erreur si la lecture échoue : l'appelant ne doit alors rien envoyer. */
export async function readUnsubscribedEmails(): Promise<Set<string>> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const emails = new Set<string>();
  let last: string | null = null;
  for (;;) {
    let query = supabaseAdmin.from("email_unsubscribes").select("email").order("email", { ascending: true }).limit(PAGE);
    if (last !== null) query = query.gt("email", last);
    const { data, error } = await query;
    if (error || !data) throw new Error("Lecture des désinscriptions impossible");
    for (const row of data) emails.add(row.email);
    if (data.length === 0) break;
    last = data[data.length - 1]!.email;
  }
  return emails;
}

/** Vérification unitaire juste avant un envoi. Lève une erreur si la lecture échoue. */
export async function isEmailUnsubscribed(email: string): Promise<boolean> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.from("email_unsubscribes").select("email").eq("email", normalizeEmail(email)).limit(1);
  if (error || !data) throw new Error("Lecture des désinscriptions impossible");
  return data.length > 0;
}

/** Idempotent : une adresse déjà désinscrite reste désinscrite, sans erreur. */
export async function recordUnsubscribe(email: string): Promise<void> {
  const normalized = normalizeEmail(email);
  if (!isValidEmail(normalized)) throw new Error("email");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.from("email_unsubscribes").upsert({ email: normalized }, { onConflict: "email", ignoreDuplicates: true });
  if (error) throw new Error("Enregistrement de la désinscription impossible");
}
