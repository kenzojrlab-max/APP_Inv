import { Asset } from '../types';

export type HarmonizeField = 'holder' | 'door';

export interface NameVariant {
  value: string;   // valeur telle qu'elle est saisie (espaces superflus retires)
  count: number;   // nombre de biens qui l'utilisent
}

export interface NameGroup {
  id: string;
  variants: NameVariant[];   // triees par frequence decroissante
  suggested: string;         // nom propose pour tout le groupe
  total: number;             // nombre total de biens concernes
  fuzzy: boolean;            // true = rapprochement par faute de frappe probable (a verifier)
}

/** Espaces superflus retires : c'est la forme qu'on compare et qu'on affiche. */
export const cleanName = (v: string | undefined | null) => (v || '').trim().replace(/\s+/g, ' ');

/** Cle de comparaison : sans accents, sans casse, sans ponctuation ni espaces. */
export const looseKey = (v: string) =>
  cleanName(v).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

function levenshtein(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      rowMin = Math.min(rowMin, cur[j]);
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

/** Tolerance de faute de frappe selon la longueur du nom (aucune pour les noms courts). */
const typoTolerance = (len: number) => (len >= 12 ? 2 : len >= 6 ? 1 : 0);

/** Les chiffres doivent etre identiques : "Bureau 12" et "Bureau 13" ne sont jamais rapproches. */
const digitsOf = (k: string) => k.replace(/[^0-9]/g, '');

function pickSuggested(variants: NameVariant[]): string {
  const hasAccent = (s: string) => /[À-ſ]/.test(s);
  return [...variants].sort((x, y) =>
    y.count - x.count ||
    Number(hasAccent(y.value)) - Number(hasAccent(x.value)) ||
    y.value.length - x.value.length
  )[0].value;
}

/**
 * Repere les noms ecrits differemment mais qui designent la meme chose.
 * - groupes "surs" : meme nom aux accents, majuscules, espaces et ponctuation pres ;
 * - groupes "a verifier" (fuzzy) : une ou deux lettres de difference (faute de frappe probable).
 */
export function findNameGroups(assets: Asset[], field: HarmonizeField): NameGroup[] {
  const counts = new Map<string, number>();
  for (const a of assets) {
    const v = cleanName(a[field]);
    if (v) counts.set(v, (counts.get(v) || 0) + 1);
  }

  // 1. Regroupement exact sur la cle "souple"
  const byKey = new Map<string, NameVariant[]>();
  counts.forEach((count, value) => {
    const k = looseKey(value);
    if (!k) return;
    if (!byKey.has(k)) byKey.set(k, []);
    byKey.get(k)!.push({ value, count });
  });

  // 2. Rapprochement des cles proches (fautes de frappe), par union-find
  const keys = [...byKey.keys()];
  const parent = new Map(keys.map(k => [k, k]));
  const find = (k: string): string => { let r = k; while (parent.get(r) !== r) r = parent.get(r)!; parent.set(k, r); return r; };
  for (let i = 0; i < keys.length; i++) {
    for (let j = i + 1; j < keys.length; j++) {
      const a = keys[i], b = keys[j];
      if (digitsOf(a) !== digitsOf(b)) continue;
      const tol = typoTolerance(Math.min(a.length, b.length));
      if (tol && levenshtein(a, b, tol) <= tol) {
        const ra = find(a), rb = find(b);
        if (ra !== rb) parent.set(rb, ra);
      }
    }
  }

  // Un groupe qui reunit plusieurs cles differentes vient d'un rapprochement par faute de frappe
  const merged = new Map<string, { variants: NameVariant[]; keyCount: number }>();
  for (const k of keys) {
    const r = find(k);
    if (!merged.has(r)) merged.set(r, { variants: [], keyCount: 0 });
    const m = merged.get(r)!;
    m.variants.push(...byKey.get(k)!);
    m.keyCount++;
  }

  const groups: NameGroup[] = [];
  merged.forEach((m, root) => {
    if (m.variants.length < 2) return;
    const variants = m.variants.sort((x, y) => y.count - x.count || x.value.localeCompare(y.value));
    groups.push({
      id: `${field}:${root}`,
      variants,
      suggested: pickSuggested(variants),
      total: variants.reduce((s, v) => s + v.count, 0),
      fuzzy: m.keyCount > 1,
    });
  });

  // Les groupes surs d'abord, puis par nombre de biens concernes
  return groups.sort((x, y) => Number(x.fuzzy) - Number(y.fuzzy) || y.total - x.total);
}

/** Biens a modifier pour qu'un groupe porte le nom choisi. */
export function assetsToRename(assets: Asset[], field: HarmonizeField, group: NameGroup, target: string): Asset[] {
  const from = new Set(group.variants.map(v => v.value));
  return assets.filter(a => {
    const v = cleanName(a[field]);
    return from.has(v) && (a[field] || '') !== target;
  });
}
