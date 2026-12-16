import { Employee } from '../types';
import { suggestUnit } from './orgUnits';

/** Nom affiche : NOM en majuscules + prenoms avec majuscule initiale. */
export function formatEmployeeName(nom: string, prenom?: string): string {
  const n = (nom || '').trim().replace(/\s+/g, ' ').toUpperCase();
  const p = (prenom || '').trim().replace(/\s+/g, ' ').toLowerCase()
    .replace(/(^|[\s-])(\p{L})/gu, (_m, sep, c) => sep + c.toUpperCase());
  return [n, p].filter(Boolean).join(' ');
}

const norm = (s: unknown) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, '');

/** Lit le fichier RH : colonnes MATRICULE, NOM, PRENOM, SOUSDIRECTION, DIRECTION, SITE. */
export async function parseStaffWorkbook(data: ArrayBuffer): Promise<Omit<Employee, 'id'>[]> {
  const XLSX = await import('xlsx');
  const wb = XLSX.read(data, { type: 'array' });
  for (const sheetName of wb.SheetNames) {
    const rows = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[sheetName], { header: 1, blankrows: false });
    const headerIdx = rows.findIndex(r => Array.isArray(r) && r.some(c => norm(c) === 'NOM') && r.some(c => norm(c) === 'PRENOM'));
    if (headerIdx < 0) continue;
    const h = (rows[headerIdx] as unknown[]).map(norm);
    const col = (name: string) => h.indexOf(name);
    const iNom = col('NOM'), iPre = col('PRENOM'), iMat = col('MATRICULE'), iSd = col('SOUSDIRECTION'), iDir = col('DIRECTION'), iSite = col('SITE');
    const out: Omit<Employee, 'id'>[] = [];
    const seen = new Set<string>();
    for (const r of rows.slice(headerIdx + 1) as unknown[][]) {
      const nom = String(r[iNom] ?? '').trim();
      if (!nom) continue;
      const name = formatEmployeeName(nom, String(r[iPre] ?? ''));
      const matricule = iMat >= 0 && r[iMat] != null ? String(r[iMat]).trim() : '';
      const key = matricule || name;
      if (seen.has(key)) continue;
      seen.add(key);
      const rawUnit = String((iSd >= 0 && r[iSd]) || (iDir >= 0 && r[iDir]) || '').trim();
      const s = rawUnit ? suggestUnit(rawUnit) : null;
      out.push({
        name,
        ...(matricule ? { matricule } : {}),
        ...(s && s.confidence >= 0.75 ? { unit: s.unit } : {}),
        ...(iSite >= 0 && r[iSite] ? { site: String(r[iSite]).trim() } : {}),
      });
    }
    if (out.length) return out;
  }
  throw new Error('Aucune feuille avec les colonnes NOM et PRENOM.');
}

