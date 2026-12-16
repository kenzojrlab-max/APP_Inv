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


/**
 * Services et cellules de l'organigramme (fichier RH, feuille « Répartition organisation »)
 * avec leur sous-direction ou division de rattachement : sert au rapprochement des unites saisies.
 * Les services au nom ambigu (presents dans plusieurs structures) sont exclus.
 */
export const ORG_SERVICES: Record<string, string> = {
  "Service des Approvisionnements": "Sous-Direction des Achats et des Approvisionnements",
  "Service de la Documentation et des Archives": "Sous-Direction des Achats et des Approvisionnements",
  "Service du Stock et de la Logistique": "Sous-Direction de la Logistique et de la Maintenance des Bâtiments",
  "Service de la Maintenance des Bâtiments et des Équipements": "Sous-Direction de la Logistique et de la Maintenance des Bâtiments",
  "Service Planification et Etudes Économiques": "Sous-Direction de la Planification, de l'Appui Technique et de la Régulation",
  "Service de la Régulation": "Sous-Direction de la Planification, de l'Appui Technique et de la Régulation",
  "Service Tarification et Études Économiques": "Sous-Direction de la Planification, de l'Appui Technique et de la Régulation",
  "Service de la Programmation d'Investissement et Business Plan": "Sous-Direction de la Planification, de l'Appui Technique et de la Régulation",
  "Service du Suivi et Évaluation Projets et Programmes": "Sous-Direction de la Planification, de l'Appui Technique et de la Régulation",
  "Service Design et Études Génie Civil": "Sous-Direction des Études et de l'Ingénierie des Projets",
  "Service Design et Études Électromécaniques": "Sous-Direction des Études et de l'Ingénierie des Projets",
  "Service Cartographie et SIG": "Sous-Direction des Études et de l'Ingénierie des Projets",
  "Service Ligne HT": "Sous-Direction de l'Ingénierie des Réseaux Électriques",
  "Service Ligne MT/BT": "Sous-Direction de l'Ingénierie des Réseaux Électriques",
  "Service Postes de Transformation": "Sous-Direction de l'Ingénierie des Réseaux Électriques",
  "Service de la Trésorerie et du Budget des Projets": "Sous-Direction de la Gestion Administrative et Financière des Projets",
  "Service de la Comptabilité des Projets": "Sous-Direction de la Gestion Administrative et Financière des Projets",
  "Service Passation des Marchés et Contrats Projets": "Sous-Direction de la Gestion Administrative et Financière des Projets",
  "Service d'Ingénierie et de Modélisation Financière (Nouvellement Créé)": "Direction Financière, Comptable et Commerciale",
  "Service de la Trésorerie et de la Gestion de la Dette": "Sous-Direction Financière et Commerciale",
  "Service Commercial": "Sous-Direction Financière et Commerciale",
  "Service de la Comptabilité Siège": "Sous-Direction de la Comptabilité",
  "Service de la Comptabilité Extérieure": "Sous-Direction de la Comptabilité",
  "Service de la Comptabilité Analytique, de la Fiscalité et de la Consolidation": "Sous-Direction de la Comptabilité",
  "Service CAPEX et Immobilisations": "Sous-Direction de la Comptabilité",
  "Service de la Programmation et du Suivi Budgétaire": "Sous-Direction du Budget et du Contrôle de Gestion",
  "Service du Contrôle de Gestion": "Sous-Direction du Budget et du Contrôle de Gestion",
  "Service de l'Administration RH": "Sous-Direction de l'Administration RH et de l'Assistance Sociale",
  "Service de l'Assistance Sociale": "Sous-Direction de l'Administration RH et de l'Assistance Sociale",
  "Service de la Gestion des Compétences et des Carrières": "Sous-Direction de la Gestion Prévisionnelle des Emplois, des Compétences et des Talents",
  "Service de la Gestion des Performances et du Développement des Compétences": "Sous-Direction de la Gestion Prévisionnelle des Emplois, des Compétences et des Talents",
  "Service de la Paie": "Sous-Direction de la Rémunération et des Avantages Sociaux",
  "Service des Avantages Sociaux": "Sous-Direction de la Rémunération et des Avantages Sociaux",
  "Cellule de la Communication Digitale et de l'Infographie": "Division de la Communication et des Relations Publiques",
  "Cellule de la Communication Externe": "Division de la Communication et des Relations Publiques",
  "Cellule de la Communication Interne": "Division de la Communication et des Relations Publiques",
  "Cellule des Relations Publiques": "Division de la Communication et des Relations Publiques",
  "Cellule Qualité": "Division Qualité, Hygiène, Sécurité et Environnement",
  "Cellule Hygiène, Sécurité et Environnement": "Division Qualité, Hygiène, Sécurité et Environnement",
  "Cellule des Études d'Évaluation Environnementale et Sociale des Projets": "Division Qualité, Hygiène, Sécurité et Environnement",
  "Cellule des Equipements Informatiques": "Division des Systèmes d'Informations",
  "Cellule des Applications Informatiques": "Division des Systèmes d'Informations",
  "Cellule Administration des Réseaux": "Division des Systèmes d'Informations",
  "Cellule des Affaires Juridiques": "Division des Affaires Juridiques et du Contentieux",
  "Cellule du Contentieux": "Division des Affaires Juridiques et du Contentieux",
  "Cabinet": "Direction Générale",
  "Service Accueil, Courrier et Liaison": "Direction Générale",
  "Cellule des Appels d'Offres": "Division des Marchés",
  "Cellule des Contrats": "Division des Marchés",
  "Cellule des Archives et des Statistiques": "Division des Marchés",
  "Service de l'Exploitation et de la Maintenance du Réservoir de Mapé": "Sous-Direction de la Gestion des Barrages Réservoirs",
  "Service de l'Exploitation et de la Maintenance du Réservoir de Mbakaou": "Sous-Direction de la Gestion des Barrages Réservoirs",
  "Service de l'Exploitation et de la Maintenance du Réservoir de Bamendjin": "Sous-Direction de la Gestion des Barrages Réservoirs",
  "Service de la Gestion du Système d'Informations sur l'Eau": "Sous-Direction de la Gestion de l'Eau",
  "Service de la Gestion des Flux d'Eau": "Sous-Direction de la Gestion de l'Eau",
  "Service Analyse et Optimisation des Systèmes Électriques": "Sous-Direction de la Planification de la Production",
  "Service Développement SCADA, Automatismes et Protections": "Sous-Direction de la Planification de la Production",
  "Service Supervision (Lom Pangar)": "Sous-Direction de la Gestion de l'Aménagement Hydroélectrique de Lom Pangar",
  "Service Intervention et Inspection (Lom Pangar)": "Sous-Direction de la Gestion de l'Aménagement Hydroélectrique de Lom Pangar",
  "Service Administratif et HSE (Lom Pangar)": "Sous-Direction de la Gestion de l'Aménagement Hydroélectrique de Lom Pangar",
  "Service Automatisme, SCADA et Régulation": "Sous-Direction de la Gestion de l'Aménagement Hydroélectrique de Lom Pangar",
  "Service Supervision (MEMVE'ELE)": "Sous-Direction de la Gestion de l'Aménagement Hydroélectrique de Memve'ele",
  "Service Intervention et Inspection (MEMVE'ELE)": "Sous-Direction de la Gestion de l'Aménagement Hydroélectrique de Memve'ele",
  "Service Administratif et HSE (MEMVE'ELE)": "Sous-Direction de la Gestion de l'Aménagement Hydroélectrique de Memve'ele",
  "Service Planification et Suivi de Maintenance": "Sous-Direction de la Maintenance et de la Sécurité des Barrages",
  "Service Maintenance Transformation Électrique": "Sous-Direction de la Maintenance et de la Sécurité des Barrages",
  "Service Inspection et Auscultation": "Sous-Direction de la Maintenance et de la Sécurité des Barrages",
};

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

/** Synonymes courants rencontres dans les saisies libres -> unite officielle. */
const ALIASES: Array<[string, string]> = [
  ['qualite', 'Division Qualité, Hygiène, Sécurité et Environnement'],
  ['qhse', 'Division Qualité, Hygiène, Sécurité et Environnement'],
  ['hse', 'Division Qualité, Hygiène, Sécurité et Environnement'],
  ['informatique', "Division des Systèmes d'Informations"],
  ['juridique', 'Division des Affaires Juridiques et du Contentieux'],
  ['contentieux', 'Division des Affaires Juridiques et du Contentieux'],
  ['audit', "Division de l'Audit Interne"],
  ['communication', 'Division de la Communication et des Relations Publiques'],
  ['tresorerie', 'Sous-Direction Financière et Commerciale'],
  ['personnel', 'Direction des Ressources Humaines'],
  ['paie', 'Sous-Direction de la Rémunération et des Avantages Sociaux'],
];

/** Mots qui indiquent seulement le type de structure : ignores pour le rapprochement. */
const GENERIC = new Set(['sousdirection', 'direction', 'division', 'service', 'cellule', 'antenne', 'bureau', 'regionale', 'general', 'generale']);

const significant = (s: string) => {
  const all = tokens(s);
  const sig = all.filter(t => !GENERIC.has(t));
  return sig.length ? sig : all; // "Direction Generale" : uniquement des mots generiques, on les garde
};

/** Deux mots correspondent s'ils sont egaux ou partagent une racine d'au moins 5 lettres (finances / financiere). */
function sameWord(a: string, b: string): boolean {
  if (a === b) return true;
  const n = Math.min(a.length, b.length);
  if (n < 5) return false;
  let k = 0;
  while (k < n && a[k] === b[k]) k++;
  return k >= 5 || (k >= 4 && k === n);
}

interface Candidate { label: string; target: string; sig: string[]; initials: string; isSub: boolean; isDirection: boolean }

const CANDIDATES: Candidate[] = [
  ...UNIT_OPTIONS.map(o => ({ label: o.value, target: o.value, isSub: /sous-direction/i.test(o.value), isDirection: o.isDirection })),
  ...Object.entries(ORG_SERVICES).map(([label, target]) => ({ label, target, isSub: /sous-direction/i.test(target), isDirection: false })),
].map(c => {
  const sig = significant(c.label);
  return { ...c, sig, initials: sig.map(t => t[0]).join('') };
});

/** Score de ressemblance (0 a 1) entre une saisie et un candidat, sur les mots significatifs. */
function scoreAgainst(vSig: string[], c: Candidate): number {
  if (!vSig.length || !c.sig.length) return 0;
  // Sigle : "QHSE" == initiales de "Qualite Hygiene Securite Environnement"
  if (vSig.some(t => t.length >= 3 && t === c.initials)) return 0.95;
  let matched = 0;
  const used = new Set<number>();
  vSig.forEach(t => {
    const j = c.sig.findIndex((w, idx) => !used.has(idx) && sameWord(t, w));
    if (j >= 0) { used.add(j); matched++; }
  });
  if (!matched) return 0;
  // Dice, et bonus quand tous les mots de la saisie sont retrouves
  let score = (2 * matched) / (vSig.length + c.sig.length);
  if (matched === vSig.length) score = Math.max(score, 0.6 + 0.3 * (matched / c.sig.length));
  return score;
}

/**
 * Propose l'unite officielle la plus proche d'une valeur saisie librement.
 * Rapprochement sur les directions, sous-directions, divisions, mais aussi sur les services
 * et cellules du fichier RH (rattaches a leur sous-direction), les sigles et quelques synonymes.
 * confidence : 1 = certain, < 0.75 = a verifier.
 */
export function suggestUnit(value: string): { unit: string; confidence: number } | null {
  const exact = officialUnit(value);
  if (exact) return { unit: exact, confidence: 1 };
  const raw = (value || '').trim();
  if (!raw) return null;

  // Sigle seul ("DAG", "SDC", "DRH")
  const upper = raw.toUpperCase().replace(/[^A-Z]/g, '');
  if (raw === raw.toUpperCase() && upper.length >= 2 && upper.length <= 6) {
    const byAcronym = UNIT_OPTIONS.filter(o => o.acronym === upper);
    if (byAcronym.length === 1) return { unit: byAcronym[0].value, confidence: 0.95 };
  }

  const valueIsSub = /sous[\s-]*direction/i.test(fold(raw));
  // Texte principal et texte entre parentheses evalues separement
  const parts = [raw.replace(/\([^)]*\)/g, ' '), ...(raw.match(/\(([^)]*)\)/g) || []).map(p => p.slice(1, -1))];

  let best: { unit: string; confidence: number } | null = null;
  const consider = (unit: string, confidence: number) => {
    if (!best || confidence > best.confidence) best = { unit, confidence };
  };

  for (const part of parts) {
    const vSig = significant(part);
    // Synonymes : un mot de la saisie suffit
    vSig.forEach(t => ALIASES.forEach(([k, unit]) => { if (sameWord(t, k)) consider(unit, vSig.length === 1 ? 0.9 : 0.8); }));
    for (const c of CANDIDATES) {
      let sc = scoreAgainst(vSig, c);
      if (!sc) continue;
      // "Sous-Direction X" vise plutot une sous-direction ; une direction seule reste possible mais moins probable
      if (valueIsSub && c.isDirection) sc *= 0.85;
      if (!valueIsSub && c.isSub && /^direction/i.test(fold(raw))) sc *= 0.85;
      consider(c.target, sc);
    }
  }
  const b = best as { unit: string; confidence: number } | null;
  return b && b.confidence >= 0.3 ? { unit: b.unit, confidence: Math.min(1, b.confidence) } : null;
}
