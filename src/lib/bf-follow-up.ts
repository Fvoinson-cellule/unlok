import { detectFollowUpKind, type FollowUpCustomer } from "./follow-up";

export const BF_SEGMENT_IDS = [1, 2, 5, 6, 3, 4] as const;
export type BfSegmentId = (typeof BF_SEGMENT_IDS)[number];
export type BfCustomer = FollowUpCustomer & {
  followed_up_bf_at: string | null;
  followed_up_step2_at?: string | null;
};
export const BF_OFFER_URL = "https://unlokbasketball.com/coach?src=autre";
export const BF_TEST_RECIPIENT = "f.voinson@gmail.com";

export const BF_TEMPLATES: Record<BfSegmentId, { step: string; label: string; audience: string; subject: string; body: string }> = {
  1: {
    step: "Étape 1",
    label: "Relance Extrait Tir",
    audience: "Coachs ayant téléchargé l'extrait Tir sans achat",
    subject: "Tu as testé l'extrait du Book Tir ?",
    body: "Salut,\n\nTu as téléchargé l'extrait du Book Tir. Je voulais savoir si tu as pu le tester avec tes joueurs.\n\nLe Book complet, c'est 30 exercices de tir prêts à poser en séance, avec le but, la consigne et les variantes. Tu ouvres, tu choisis, tu fais.\n\nBook Tir : 14,90 €\nPack Tir + RAMP : 24,90 € (le plus populaire)\n\nTu les trouves ici : https://unlokbasketball.com/coach?src=autre\n\nUne question ? Réponds simplement à ce mail, je lis tout.\n\nSportivement,",
  },
  2: {
    step: "Étape 1",
    label: "Relance Extrait RAMP",
    audience: "Coachs ayant téléchargé l'extrait RAMP sans achat",
    subject: "Tu as testé l'extrait du Book RAMP ?",
    body: "Salut,\n\nTu as téléchargé l'extrait du Book RAMP. Je voulais savoir si tu as pu l'utiliser pour préparer tes échauffements.\n\nLe Book complet, c'est 40 échauffements, 10 par lettre R A M P. Chacun assemble le sien comme il faut.\n\nBook RAMP : 14,90 €\nPack Tir + RAMP : 24,90 € (le plus populaire)\n\nTu les trouves ici : https://unlokbasketball.com/coach?src=autre\n\nUne question ? Réponds simplement à ce mail, je lis tout.\n\nSportivement,",
  },
  5: {
    step: "Étape 2",
    label: "Découverte RAMP après extrait Tir",
    audience: "Extrait Tir déjà relancé en étape 1, sans achat",
    subject: "Et pour tes échauffements en début de séance ?",
    body: "Salut,\n\nTu as téléchargé l'extrait du Book Tir récemment. Si tu veux aussi structurer tes débuts de séance sans perdre de temps, j'ai conçu un deuxième book dédié à l'échauffement.\n\nLe Book RAMP, c'est 40 échauffements en 4 familles (10 par lettre R A M P) que j'utilise avec mes équipes. Tu pioches et tu assembles ta séance en quelques minutes.\n\nBook RAMP : 14,90 €\nPack Tir + RAMP : 24,90 € (le plus populaire)\n\nTu les trouves ici : https://unlokbasketball.com/coach?src=autre\n\nUne question ? Réponds simplement à ce mail, je lis tout.\n\nSportivement,",
  },
  6: {
    step: "Étape 2",
    label: "Découverte Tir après extrait RAMP",
    audience: "Extrait RAMP déjà relancé en étape 1, sans achat",
    subject: "Et pour tes séances de tir ?",
    body: "Salut,\n\nTu as téléchargé l'extrait du Book RAMP récemment. Si tu veux aussi renouveler ton travail sur le tir avec tes joueurs, j'ai conçu un deuxième book dédié au tir.\n\nLe Book Tir, c'est 30 exercices de tir prêts à poser en séance, avec le but, la consigne et les variantes. Tu ouvres, tu choisis, tu fais.\n\nBook Tir : 14,90 €\nPack Tir + RAMP : 24,90 € (le plus populaire)\n\nTu les trouves ici : https://unlokbasketball.com/coach?src=autre\n\nUne question ? Réponds simplement à ce mail, je lis tout.\n\nSportivement,",
  },
  3: {
    step: "Clients",
    label: "RAMP pour acheteurs du Book Tir",
    audience: "Coachs ayant acheté le Book Tir seul",
    subject: "Et ton échauffement ?",
    body: "Salut,\n\nMerci d'avoir pris le Book Tir. Tes séances de tir sont prêtes, et pour l'échauffement ?\n\nLe Book RAMP, c'est 40 échauffements en 4 familles, que j'utilise avec mes équipes. Tu assembles celui qu'il te faut avant chaque séance.\n\nBook RAMP : 14,90 €\n\nTu le trouves ici : https://unlokbasketball.com/coach?src=autre\n\nUne question ? Réponds simplement à ce mail, je lis tout.\n\nSportivement,",
  },
  4: {
    step: "Clients",
    label: "Tir pour acheteurs du Book RAMP",
    audience: "Coachs ayant acheté le Book RAMP seul",
    subject: "Et tes séances de tir ?",
    body: "Salut,\n\nMerci d'avoir pris le Book RAMP. Tes échauffements sont prêts, et pour le tir ?\n\nLe Book Tir, c'est 30 exercices de tir prêts à poser en séance, avec le but, la consigne et les variantes.\n\nBook Tir : 14,90 €\n\nTu le trouves ici : https://unlokbasketball.com/coach?src=autre\n\nUne question ? Réponds simplement à ce mail, je lis tout.\n\nSportivement,",
  },
};

export function isBfSegmentId(value: unknown): value is BfSegmentId {
  return BF_SEGMENT_IDS.some((id) => id === value);
}

export function getFollowUpColumn(segment: BfSegmentId): "followed_up_bf_at" | "followed_up_step2_at" {
  return segment === 5 || segment === 6 ? "followed_up_step2_at" : "followed_up_bf_at";
}

function bookKinds(customer: BfCustomer): Set<"tir" | "ramp"> {
  const kinds = new Set<"tir" | "ramp">();
  const kind = detectFollowUpKind(customer);
  if (kind === "tir" || kind === "ramp") kinds.add(kind);
  // A combined pack owns both books, although the existing detector returns Tir first.
  if (kind === "tir" && /ramp/i.test(customer.detail ?? "")) {
    const other = detectFollowUpKind({ ...customer, detail: customer.detail?.replace(/tir/gi, "") ?? null });
    if (other === "ramp") kinds.add(other);
  }
  return kinds;
}

export function getBfFollowUpGroups(customers: BfCustomer[]) {
  const contacts = new Map<string, BfCustomer[]>();
  for (const customer of customers) {
    const email = customer.email.trim().toLowerCase();
    if (!email) continue;
    const records = contacts.get(email) ?? [];
    records.push(customer);
    contacts.set(email, records);
  }
  const groups = BF_SEGMENT_IDS.map((id) => ({
    id, ...BF_TEMPLATES[id], emails: [] as string[], ids: [] as string[], gmailUrl: null as string | null,
  }));
  for (const [email, records] of contacts) {
    const hasStep1 = records.some((record) => Boolean(record.followed_up_bf_at));
    const hasStep2 = records.some((record) => Boolean(record.followed_up_step2_at));
    const purchased = new Set<"tir" | "ramp">();
    const excerpts = new Set<"tir" | "ramp">();
    for (const record of records) {
      const kinds = bookKinds(record);
      if (record.amount_cents != null) {
        for (const kind of kinds) purchased.add(kind);
      } else if (/^(video|free)-(tir|ramp):/i.test(record.source_id ?? "") || /extrait/i.test(record.detail ?? "")) {
        for (const kind of kinds) excerpts.add(kind);
      }
    }
    let segment: BfSegmentId | null = null;
    if (purchased.size > 0) {
      if (!hasStep1) {
        if (purchased.has("tir") && !purchased.has("ramp") && !excerpts.has("ramp")) segment = 3;
        else if (purchased.has("ramp") && !purchased.has("tir") && !excerpts.has("tir")) segment = 4;
      }
    } else if (!hasStep1) {
      if (excerpts.has("tir")) segment = 1;
      else if (excerpts.has("ramp")) segment = 2;
    } else if (!hasStep2) {
      if (excerpts.has("tir") && !excerpts.has("ramp")) segment = 5;
      else if (excerpts.has("ramp") && !excerpts.has("tir")) segment = 6;
    }
    const group = groups.find((g) => g.id === segment);
    if (!group) continue;
    group.emails.push(email);
    group.ids.push(...records.map((record) => record.id));
  }
  for (const group of groups) {
    group.emails.sort();
    group.ids = [...new Set(group.ids)];
    if (!group.emails.length) continue;
    const params = new URLSearchParams({
      authuser: "unlok.basketball@gmail.com", view: "cm", fs: "1",
      bcc: group.emails.join(","), su: group.subject, body: group.body,
    });
    group.gmailUrl = `https://mail.google.com/mail/?${params.toString()}`;
  }
  return groups;
}

// Recheck eligibility at confirmation time, retaining all records for each selected email.
export function getBfMarkIds(customers: BfCustomer[], segment: BfSegmentId, selectedIds: string[]): string[] {
  const group = getBfFollowUpGroups(customers).find((g) => g.id === segment);
  if (!group) return [];
  const selected = new Set(selectedIds);
  const emails = new Set(customers.filter((c) => selected.has(c.id) && group.ids.includes(c.id)).map((c) => c.email.trim().toLowerCase()));
  return customers.filter((c) => emails.has(c.email.trim().toLowerCase())).map((c) => c.id);
}
