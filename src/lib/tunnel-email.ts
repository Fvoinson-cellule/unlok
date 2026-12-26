// Emails du tunnel de vente, envoyés par Brevo : simples, sans image, écrits comme un message de Florian.
import type { BfSegmentId } from "./bf-follow-up";
import { escapeHtml } from "./bf-follow-up-email";
import { UNSUBSCRIBE_ACTION, UNSUBSCRIBE_QUESTION, unsubscribeTextLine } from "./unsubscribe";

const SITE = "https://unlokbasketball.com";
export const TUNNEL_LINKS = {
  tir: `${SITE}/book-tir?src=email#prix`,
  ramp: `${SITE}/book-ramp?src=email#prix`,
  extraitTir: `${SITE}/extraits/Extrait-Book-Tir-Unlok.pdf`,
  extraitRamp: `${SITE}/extraits/Echauffement-defensif-RAMP-Unlok.pdf`,
  playbook: "https://playbook.unlokbasketball.com/auth?compte=nouveau",
} as const;

export type EmailButton = { label: string; url: string };
export type EmailMessage = { subject: string; text: string; html: string };
/** Bouton pour livrer un PDF. Simple lien dans les relances : un vrai message n'a pas de gros bouton. */
const DELIVERY: ReadonlySet<string> = new Set(["extrait-tir", "extrait-ramp", "achat"]);
type Template = { subject: string; lines: readonly string[]; button?: EmailButton };

const QUESTION = "Une question ? Réponds à ce mail, je lis tout.";
const LAST = {
  subject: "Un coach qui l’utilise",
  lines: [
    "Clément, coach, a écrit ça sur le Book RAMP : « Document détaillé qui me permet de choisir rapidement les exercices adaptés à la séance à venir. »",
    "Si tu veux gagner ce temps là aussi, le pack avec les deux books est à 19,90 €.",
    "C’est mon dernier mail sur les books. Si ce n’est pas le moment, pas de souci.",
  ],
} as const;

export const TUNNEL_EMAILS = {
  "extrait-tir": {
    subject: "Ton extrait du Book de Tir",
    lines: [
      "Voici ton extrait : Passeur opposé, Fontaine de tir, Poussée de plots, et 3 outils pour les faire évoluer.",
      "Si tu ne dois en tester qu’un, commence par Poussée de plots. Deux équipes, et chaque tir compte.",
      QUESTION,
    ],
    button: { label: "Ouvrir mon extrait", url: TUNNEL_LINKS.extraitTir },
  },
  "extrait-ramp": {
    subject: "Ton échauffement RAMP",
    lines: [
      "Voici ton extrait, un échauffement défensif complet : Loup Ballon, Touche basse, Slide aux plots, Chasseur et chassé.",
      "Un exercice par lettre, dans l’ordre. Tu peux le poser tel quel à ta prochaine séance.",
      QUESTION,
    ],
    button: { label: "Ouvrir mon extrait", url: TUNNEL_LINKS.extraitRamp },
  },
  "tir-2": {
    subject: "Tu as testé Poussée de plots ?",
    lines: [
      "Une idée pour ta prochaine séance de tir : un swish vaut 3 points, un panier qui touche l’anneau vaut 1 point.",
      "Même exercice, mais tes joueurs cherchent la précision. C’est un des 10 leviers du Book de Tir.",
      "Si tu veux voir les 40 exercices, ils sont ici :",
    ],
    button: { label: "Voir le Book de Tir", url: TUNNEL_LINKS.tir },
  },
  "ramp-2": {
    subject: "Tu as testé Loup Ballon ?",
    lines: [
      "Tu as un échauffement prêt. Le problème, c’est la séance d’après : tes joueurs le connaissent déjà.",
      "Dans le Book RAMP, tu as 10 exercices pour chaque lettre. Tu en changes un, et l’échauffement est nouveau.",
      "Si tu veux voir les 40 échauffements, ils sont ici :",
    ],
    button: { label: "Voir le Book RAMP", url: TUNNEL_LINKS.ramp },
  },
  "tir-5": {
    subject: "Et avant de tirer ?",
    lines: [
      "Tu as l’extrait du Book de Tir. Mais avant de tirer, il y a l’échauffement.",
      "Le Book RAMP, c’est 40 échauffements, 10 pour chaque lettre. Tu en prends un par lettre et ton échauffement est prêt.",
      "Les deux books ensemble sont à 19,90 €. C’est 5 € de plus que le Book de Tir seul.",
    ],
    button: { label: "Voir le pack", url: TUNNEL_LINKS.tir },
  },
  "ramp-5": {
    subject: "Et après l’échauffement ?",
    lines: [
      "Ton échauffement est fait. Et pour le tir ?",
      "Le Book de Tir, c’est 40 exercices : seul ou à deux, avec un défenseur, ou en équipe.",
      "Les deux books ensemble sont à 19,90 €. C’est 5 € de plus que le Book RAMP seul.",
    ],
    button: { label: "Voir le pack", url: TUNNEL_LINKS.ramp },
  },
  "dernier": { ...LAST, button: { label: "Voir le pack", url: TUNNEL_LINKS.tir } },
  "achat": {
    subject: "Tes books Unlok",
    lines: [
      "Merci pour ta confiance. Voici tes PDF, garde ce mail pour les retrouver.",
      "Un souci pour les ouvrir ? Réponds, je m’en occupe.",
    ],
  },
  "playbook": {
    subject: "Ta séance, prête pour le gymnase",
    lines: [
      "Tu as tes exercices. Pour construire ta séance et la dérouler au gymnase avec le chrono, il y a le Playbook Unlok.",
      "Tu peux créer ton compte gratuitement et préparer ta prochaine séance.",
    ],
    button: { label: "Créer mon compte", url: TUNNEL_LINKS.playbook },
  },
} as const satisfies Record<string, Template>;
export type TunnelEmailId = keyof typeof TUNNEL_EMAILS;

/** Les relances des prospects gardent leurs règles d'envoi, seul le texte change. Les autres segments gardent leur email. */
export const TUNNEL_BY_SEGMENT: Partial<Record<BfSegmentId, TunnelEmailId>> = { 1: "tir-2", 2: "ramp-2", 5: "tir-5", 6: "ramp-5" };

export function buildTunnelEmail(id: TunnelEmailId, options: { unsubscribeUrl?: string; buttons?: readonly EmailButton[] } = {}): EmailMessage {
  const template: Template = TUNNEL_EMAILS[id];
  const buttons = options.buttons ?? (template.button ? [template.button] : []);
  const paragraph = (content: string) => `<p style="margin:0 0 16px 0;">${content}</p>`;
  const text = [
    "Salut,",
    ...template.lines,
    ...buttons.map((b) => `${b.label} : ${b.url}`),
    "Sportivement,\nFlorian, Unlok",
    ...(options.unsubscribeUrl ? [unsubscribeTextLine(options.unsubscribeUrl)] : []),
  ].join("\n\n");
  const html = [
    `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width,initial-scale=1.0" /><title>${escapeHtml(template.subject)}</title></head>`,
    `<body style="margin:0;padding:0;background-color:#ffffff;"><div style="max-width:560px;margin:0 auto;padding:24px 16px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;color:#0A0A0A;">`,
    paragraph("Salut,"),
    ...template.lines.map((line) => paragraph(escapeHtml(line))),
    ...buttons.map((b) => !DELIVERY.has(id) ? paragraph(`<a href="${escapeHtml(b.url)}">${escapeHtml(b.label)}</a>`) : `<p style="margin:0 0 16px 0;"><a href="${escapeHtml(b.url)}" style="display:inline-block;background-color:#0A0A0A;color:#FAF8F5;font-weight:700;text-decoration:none;padding:13px 22px;">${escapeHtml(b.label)}</a></p>`),
    paragraph("Sportivement,<br />Florian, Unlok"),
    options.unsubscribeUrl
      ? `<p style="margin:28px 0 0 0;font-size:13px;color:#5f5f5f;">${escapeHtml(UNSUBSCRIBE_QUESTION)} <a href="${escapeHtml(options.unsubscribeUrl)}" style="color:#5f5f5f;">${escapeHtml(UNSUBSCRIBE_ACTION)}</a></p>`
      : "",
    `</div></body></html>`,
  ].join("");
  return { subject: template.subject, text, html };
}
