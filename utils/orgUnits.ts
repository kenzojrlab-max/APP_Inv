/**
 * Referentiel officiel des unites EDC : directions et sous-directions
 * (divisions et antennes rattachees a la Direction Generale incluses).
 * Source : fichier RH « Liste du personnel.xlsx », colonnes DIRECTION et SOUSDIRECTION.
 */
export interface OrgDirection {
  direction: string;
  subUnits: string[];
}

export const ORG_UNITS: OrgDirection[] = [
  {
    direction: 'Direction Générale',
    subUnits: [
      "Division de l'Audit Interne",
      'Division de la Communication et des Relations Publiques',
      'Division des Affaires Juridiques et du Contentieux',
      'Division des Marchés',
      "Division des Systèmes d'Informations",
      'Division Qualité, Hygiène, Sécurité et Environnement',
      "Antenne Régionale de l'Est",
      'Antenne Régionale du Sud',
      "Antenne de l'Ouest",
    ],
  },
  {
    direction: 'Direction des Affaires Générales',
    subUnits: [
      'Sous-Direction des Achats et des Approvisionnements',
      'Sous-Direction de la Logistique et de la Maintenance des Bâtiments',
    ],
  },
  {
    direction: 'Direction des Études et des Projets',
    subUnits: [
      "Sous-Direction de la Planification, de l'Appui Technique et de la Régulation",
      "Sous-Direction des Études et de l'Ingénierie des Projets",
      'Sous-Direction Ingénierie des Aménagements Hydroélectriques',
      "Sous-Direction de l'Ingénierie des Réseaux Électriques",
      'Sous-Direction de la Gestion Administrative et Financière des Projets',
    ],
  },
  {
    direction: 'Direction Financière, Comptable et Commerciale',
    subUnits: [
      'Sous-Direction Financière et Commerciale',
      'Sous-Direction de la Comptabilité',
      'Sous-Direction du Budget et du Contrôle de Gestion',
    ],
  },
  {
    direction: 'Direction des Ressources Humaines',
    subUnits: [
      "Sous-Direction de l'Administration RH et de l'Assistance Sociale",
      'Sous-Direction de la Gestion Prévisionnelle des Emplois, des Compétences et des Talents',
      'Sous-Direction de la Rémunération et des Avantages Sociaux',
    ],
  },
  {
    direction: "Direction de l'Exploitation",
    subUnits: [
      'Sous-Direction de la Gestion des Barrages Réservoirs',
      "Sous-Direction de la Gestion de l'Eau",
      'Sous-Direction de la Planification de la Production',
      "Sous-Direction de la Gestion de l'Aménagement Hydroélectrique de Lom Pangar",
      "Sous-Direction de la Gestion de l'Aménagement Hydroélectrique de Memve'ele",
      'Sous-Direction de la Maintenance et de la Sécurité des Barrages',
    ],
  },
];

export interface UnitOption {
  value: string;       // libelle officiel enregistre dans l'actif
  direction: string;   // direction de rattachement
  isDirection: boolean;
  acronym: string;     // ex. "DAG", "SDC"
}

const STOP = new Set(['de', 'la', 'le', 'les', 'des', 'du', 'l', 'd', 'et', 'en', 'a', 'au', 'aux']);

export const fold = (s: string) =>
  (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Mots significatifs, avec "sous-direction" traite comme un seul mot. */
export function tokens(s: string): string[] {
  return fold(s)
    .replace(/\([^)]*\)/g, ' ')
    .replace(/sous[\s-]*directions?/g, 'sousdirection')
    .replace(/[^a-z0-9]+/g, ' ')
    .split(' ')
    .filter(t => t && !STOP.has(t))
    .map(t => (t.length > 4 && t.endsWith('s') ? t.slice(0, -1) : t)); // pluriel -> singulier
}

/** Sigle : "Direction des Affaires Générales" -> "DAG", "Sous-Direction de la Comptabilité" -> "SDC". */
export function acronymOf(s: string): string {
  return tokens(s).map(t => (t === 'sousdirection' ? 'SD' : t[0].toUpperCase())).join('');
}

export const UNIT_OPTIONS: UnitOption[] = ORG_UNITS.flatMap(d => [
  { value: d.direction, direction: d.direction, isDirection: true, acronym: acronymOf(d.direction) },
  ...d.subUnits.map(u => ({ value: u, direction: d.direction, isDirection: false, acronym: acronymOf(u) })),
]);

const OFFICIAL = new Map(UNIT_OPTIONS.map(o => [fold(o.value).replace(/[^a-z0-9]/g, ''), o.value]));

/** Libelle officiel si la valeur correspond exactement (aux accents, casse et ponctuation pres). */
export function officialUnit(value: string): string | undefined {
  return OFFICIAL.get(fold(value).replace(/[^a-z0-9]/g, ''));
}

/** Recherche intelligente : sans accents, dans le libelle, la direction ou le sigle. */
export function searchUnits(query: string): UnitOption[] {
  const q = fold(query).trim();
  if (!q) return UNIT_OPTIONS;
  const words = q.split(/\s+/).filter(w => w && !STOP.has(w));
  const qUpper = query.trim().toUpperCase().replace(/[^A-Z]/g, '');
  return UNIT_OPTIONS
    .map(o => {
      const hay = `${fold(o.value)} ${fold(o.direction)}`;
      let score = 0;
      if (qUpper && o.acronym === qUpper) score += 100;
      else if (qUpper.length >= 2 && o.acronym.startsWith(qUpper)) score += 40;
      if (fold(o.value).includes(q)) score += 50;
      const hit = (w: string) => hay.includes(w) || (w.length >= 6 && hay.includes(w.slice(0, 6)));
      if (words.length && words.every(hit)) score += 20 + words.length;
      return { o, score };
    })
    .filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map(x => x.o);
}

/**
 * Propose l'unite officielle la plus proche d'une valeur saisie librement.
 * confidence : 1 = certain (meme libelle ou sigle exact), < 0.75 = a verifier.
 */
export function suggestUnit(value: string): { unit: string; confidence: number } | null {
  const exact = officialUnit(value);
  if (exact) return { unit: exact, confidence: 1 };
  const raw = (value || '').trim();
  if (!raw) return null;

  const upper = raw.toUpperCase().replace(/[^A-Z]/g, '');
  if (raw === raw.toUpperCase() && upper.length >= 2 && upper.length <= 6) {
    const byAcronym = UNIT_OPTIONS.filter(o => o.acronym === upper);
    if (byAcronym.length === 1) return { unit: byAcronym[0].value, confidence: 0.95 };
  }

  const vt = new Set(tokens(raw));
  if (!vt.size) return null;
  let best: { unit: string; confidence: number } | null = null;
  for (const o of UNIT_OPTIONS) {
    const ot = new Set(tokens(o.value));
    let inter = 0;
    vt.forEach(t => { if (ot.has(t)) inter++; });
    // Jaccard, avec un bonus quand tous les mots de l'officiel sont presents
    let score = inter / (vt.size + ot.size - inter);
    if (inter === ot.size) score = Math.max(score, 0.85);
    // Le niveau (direction / sous-direction) doit correspondre
    if (vt.has('sousdirection') !== ot.has('sousdirection')) score *= 0.6;
    if (!best || score > best.confidence) best = { unit: o.value, confidence: score };
  }
  return best && best.confidence >= 0.3 ? best : null;
}
