import { Employee } from '../types';

const fold = (s: string) => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const nameTokens = (s: string) => fold(s).split(/[^a-z0-9]+/).filter(t => t.length >= 2);

/** Cle d'egalite : memes mots, dans n'importe quel ordre, sans accents ni casse. */
export const nameKey = (s: string) => nameTokens(s).sort().join(' ');

/** Recherche pendant la saisie : chaque mot tape doit commencer un mot du nom. */
export function searchEmployees(list: Employee[], query: string, max = 12, withMatricule = false): Employee[] {
  const q = nameTokens(query);
  if (!q.length) return [];
  const scored: Array<{ e: Employee; score: number }> = [];
  for (const e of list) {
    const toks = [...nameTokens(e.name), ...(withMatricule && e.matricule ? [fold(String(e.matricule))] : [])];
    let score = 0;
    const ok = q.every(w => {
      const exact = toks.includes(w);
      const prefix = toks.some(t => t.startsWith(w));
      if (exact) score += 3; else if (prefix) score += 1;
      return exact || prefix;
    });
    if (ok) scored.push({ e, score: score + (fold(e.name).startsWith(q[0]) ? 2 : 0) });
  }
  return scored.sort((a, b) => b.score - a.score || a.e.name.localeCompare(b.e.name, 'fr')).slice(0, max).map(x => x.e);
}

/** L'employe dont le nom correspond exactement (mots dans n'importe quel ordre). */
export function exactEmployee(list: Employee[], value: string): Employee | undefined {
  const k = nameKey(value);
  return k ? list.find(e => nameKey(e.name) === k) : undefined;
}

function close(a: string, b: string): boolean {
  if (a === b) return true;
  if (a.length >= 4 && (b.startsWith(a) || a.startsWith(b))) return true; // nom abrege
  if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false;
  // une seule lettre de difference (faute de frappe)
  let i = 0, j = 0, diff = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++diff > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return diff + (a.length - i) + (b.length - j) <= 1;
}

/**
 * Propose l'agent du referentiel qui correspond a un detenteur saisi librement.
 * Exige au moins deux mots retrouves (nom + prenom) pour eviter les rapprochements hasardeux.
 * confidence : 1 = meme nom ; 0.9 = un seul agent correspond ; 0.5 = plusieurs agents possibles.
 */
export function suggestEmployee(list: Employee[], value: string): { employee: Employee; confidence: number } | null {
  const exact = exactEmployee(list, value);
  if (exact) return { employee: exact, confidence: 1 };
  const v = nameTokens(value);
  if (v.length < 2) return null;
  const hits: Array<{ e: Employee; matched: number }> = [];
  for (const e of list) {
    const toks = nameTokens(e.name);
    const used = new Set<number>();
    let matched = 0;
    v.forEach(t => {
      const j = toks.findIndex((w, idx) => !used.has(idx) && close(t, w));
      if (j >= 0) { used.add(j); matched++; }
    });
    const needed = v.length >= 4 ? v.length - 1 : v.length;
    if (matched >= 2 && matched >= needed) hits.push({ e, matched });
  }
  if (!hits.length) return null;
  hits.sort((a, b) => b.matched - a.matched);
  const top = hits.filter(h => h.matched === hits[0].matched);
  return { employee: top[0].e, confidence: top.length === 1 ? 0.9 : 0.5 };
}
