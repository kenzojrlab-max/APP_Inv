import { Asset, AppConfig } from '../types';

export type SheetMode = 'holder' | 'door';

export interface SheetGroup {
  key: string;          // cle normalisee (majuscules, espaces reduits)
  label: string;        // libelle affiche (forme la plus frequente)
  assets: Asset[];
  locations: string[];
  total: number;
}

export const EMPTY_LABEL: Record<SheetMode, string> = {
  holder: '(Sans détenteur)',
  door: '(Sans porte)',
};

const normalize = (v: string) => v.trim().replace(/\s+/g, ' ').toUpperCase();

/** Regroupe les actifs non archives par detenteur ou par porte (insensible a la casse et aux espaces). */
export function buildGroups(assets: Asset[], mode: SheetMode): SheetGroup[] {
  const map = new Map<string, { assets: Asset[]; labels: Map<string, number> }>();
  for (const a of assets) {
    if (a.isArchived) continue;
    const raw = (mode === 'holder' ? a.holder : a.door) || '';
    const key = normalize(raw);
    let g = map.get(key);
    if (!g) { g = { assets: [], labels: new Map() }; map.set(key, g); }
    g.assets.push(a);
    const label = raw.trim().replace(/\s+/g, ' ');
    g.labels.set(label, (g.labels.get(label) || 0) + 1);
  }
  const groups: SheetGroup[] = [];
  map.forEach((g, key) => {
    const label = key
      ? [...g.labels.entries()].sort((x, y) => y[1] - x[1])[0][0]
      : EMPTY_LABEL[mode];
    const sorted = [...g.assets].sort((x, y) =>
      (x.location || '').localeCompare(y.location || '') || x.code.localeCompare(y.code));
    groups.push({
      key, label, assets: sorted,
      locations: [...new Set(sorted.map(a => a.location).filter(Boolean))].sort(),
      total: sorted.reduce((s, a) => s + (Number(a.amount) || 0), 0),
    });
  });
  // Les groupes vides (sans detenteur / sans porte) en dernier
  return groups.sort((x, y) => (x.key ? 0 : 1) - (y.key ? 0 : 1) || x.label.localeCompare(y.label));
}

/** Format monetaire compatible avec les polices standard de jsPDF (pas d'espace insecable fine). */
export const formatAmount = (n: number) =>
  `${Math.round(n).toLocaleString('fr-FR').replace(/[  ]/g, ' ')} FCFA`;

export const categoryLabel = (a: Asset, config: AppConfig) =>
  config.categoriesDescriptions?.[a.category] ? `${a.category} - ${config.categoriesDescriptions[a.category]}` : a.category;

async function loadLogo(src: string): Promise<string | null> {
  if (!src) return null;
  if (src.startsWith('data:')) return src;
  try {
    const blob = await (await fetch(src)).blob();
    return await new Promise(resolve => {
      const r = new FileReader();
      r.onloadend = () => resolve(typeof r.result === 'string' ? r.result : null);
      r.onerror = () => resolve(null);
      r.readAsDataURL(blob);
    });
  } catch { return null; }
}

/** Genere et telecharge la fiche PDF d'un detenteur ou d'une porte. */
export async function downloadSheetPdf(group: SheetGroup, mode: SheetMode, config: AppConfig, generatedBy: string) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 12;
  const blue: [number, number, number] = [0, 51, 102];
  const orange: [number, number, number] = [234, 88, 12];

  // --- En-tete ---
  // Logo officiel EDC (le meme que le favicon : public/logo.png, 165x187 px)
  const logo = await loadLogo('/logo.png');
  if (logo) {
    try { doc.addImage(logo, 'PNG', margin, 9, 17.6, 20); } catch { /* image illisible : on ignore le logo */ }
  }
  doc.setTextColor(...blue);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(config.companyName || 'EDC', margin + 22, 16);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(90);
  doc.text('Inventaire des immobilisations', margin + 22, 21);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(...orange);
  doc.setFontSize(mode === 'holder' ? 16 : 14);
  doc.text(mode === 'holder' ? 'FICHE DÉTENTEUR' : 'FICHE PORTE / BUREAU', pageW - margin, 16, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(90);
  doc.text(`Éditée le ${new Date().toLocaleDateString('fr-FR')}`, pageW - margin, 21, { align: 'right' });

  doc.setDrawColor(...blue);
  doc.setLineWidth(0.6);
  doc.line(margin, 31, pageW - margin, 31);

  // --- Bloc d'identification ---
  doc.setTextColor(30);
  doc.setFontSize(10);
  const info: Array<[string, string]> = [
    [mode === 'holder' ? 'Détenteur' : 'Porte / Bureau', group.label],
    ['Localisation(s)', group.locations.join(', ') || '-'],
    ['Nombre de biens', String(group.assets.length)],
    ['Valeur totale', formatAmount(group.total)],
  ];
  let y = 38;
  info.forEach(([k, v]) => {
    doc.setFont('helvetica', 'bold');
    doc.text(`${k} :`, margin, y);
    doc.setFont('helvetica', 'normal');
    const lines = doc.splitTextToSize(v, pageW - margin * 2 - 40);
    doc.text(lines, margin + 38, y);
    y += 5.5 * Math.max(1, lines.length);
  });

  // --- Tableau des biens ---
  const otherCol = mode === 'holder' ? 'Porte' : 'Détenteur';
  autoTable(doc, {
    startY: y + 2,
    margin: { left: margin, right: margin, bottom: 18 },
    head: [['N°', 'Code inventaire', 'Désignation', 'Catégorie', 'Localisation', otherCol, 'État', 'Montant']],
    body: group.assets.map((a, i) => [
      String(i + 1), a.code, a.name, categoryLabel(a, config), a.location || '-',
      (mode === 'holder' ? a.door : a.holder) || '-', a.state || '-',
      a.amount ? formatAmount(Number(a.amount)) : '-',
    ]),
    foot: [['', '', '', '', '', '', 'TOTAL', formatAmount(group.total)]],
    showFoot: 'lastPage',
    styles: { font: 'helvetica', fontSize: 7.5, cellPadding: 1.5, overflow: 'linebreak' },
    headStyles: { fillColor: blue, textColor: 255, fontStyle: 'bold' },
    footStyles: { fillColor: [240, 240, 240], textColor: 20, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [247, 249, 252] },
    columnStyles: { 0: { cellWidth: 8, halign: 'center' }, 1: { cellWidth: 30 }, 7: { halign: 'right', cellWidth: 25 } },
  });

  // --- Signatures ---
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let sy = ((doc as any).lastAutoTable?.finalY ?? y) + 12;
  if (sy + 30 > pageH - 18) { doc.addPage(); sy = 20; }
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30);
  const colW = (pageW - margin * 2) / 2;
  const left = mode === 'holder' ? 'Le détenteur' : 'Le responsable du bureau';
  doc.text(left, margin, sy);
  doc.text('Le chargé des inventaires', margin + colW, sy);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(110);
  doc.text('Nom, date et signature', margin, sy + 5);
  doc.text('Nom, date et signature', margin + colW, sy + 5);
  doc.setDrawColor(160);
  doc.setLineWidth(0.3);
  doc.line(margin, sy + 25, margin + colW - 15, sy + 25);
  doc.line(margin + colW, sy + 25, pageW - margin, sy + 25);

  // --- Pied de page ---
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    doc.setFontSize(7.5);
    doc.setTextColor(130);
    doc.text(`Générée par ${generatedBy} - ${config.companyName || 'EDC'}`, margin, pageH - 8);
    doc.text(`Page ${p} / ${pages}`, pageW - margin, pageH - 8, { align: 'right' });
  }

  const safe = group.label.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '');
  const prefix = mode === 'holder' ? 'Fiche_Detenteur' : 'Fiche_Porte';
  doc.save(`${prefix}_${safe || 'sans_nom'}_${new Date().toISOString().slice(0, 10)}.pdf`);
}
