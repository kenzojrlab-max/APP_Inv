import React, { useEffect, useMemo, useState } from 'react';
import { Asset, User } from '../../types';
import { Wand2, CheckCircle2, Loader2, AlertTriangle } from 'lucide-react';
import { useToast } from '../../hooks/useToast';
import ConfirmDialog from '../shared/ConfirmDialog';
import UnitSelect from '../shared/UnitSelect';
import { suggestUnit } from '../../utils/orgUnits';
import { cleanName } from '../../utils/nameHarmonize';
import { harmonizeField } from '../../services/assetService';
import { getFirebaseErrorMessage } from '../../utils/firebaseErrors';

interface Props { assets: Asset[]; currentUser: User }

interface Row { value: string; count: number; suggestion: string; confidence: number }
interface Choice { selected: boolean; target: string }

const SURE = 0.75;

/** Remplace les unites saisies librement par les unites officielles (directions / sous-directions). */
const UnitHarmonize: React.FC<Props> = ({ assets, currentUser }) => {
  const toast = useToast();
  const [choices, setChoices] = useState<Record<string, Choice>>({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [applying, setApplying] = useState(false);

  // Valeurs distinctes qui ne sont pas exactement un libelle officiel
  const rows: Row[] = useMemo(() => {
    const counts = new Map<string, number>();
    assets.forEach(a => { const v = cleanName(a.unit); if (v) counts.set(v, (counts.get(v) || 0) + 1); });
    const out: Row[] = [];
    counts.forEach((count, value) => {
      const s = suggestUnit(value);
      if (s && s.unit === value) return; // deja officielle
      out.push({ value, count, suggestion: s?.unit || '', confidence: s?.confidence || 0 });
    });
    return out.sort((a, b) => b.confidence - a.confidence || b.count - a.count);
  }, [assets]);

  useEffect(() => {
    setChoices(prev => {
      const next: Record<string, Choice> = {};
      rows.forEach(r => { next[r.value] = prev[r.value] ?? { selected: r.confidence >= SURE && !!r.suggestion, target: r.suggestion }; });
      return next;
    });
  }, [rows]);

  const setChoice = (v: string, patch: Partial<Choice>) => setChoices(p => ({ ...p, [v]: { ...p[v], ...patch } }));

  // Biens a modifier, regroupes par unite cible
  const plan = useMemo(() => {
    const byTarget = new Map<string, { from: string[]; assets: Asset[] }>();
    rows.forEach(r => {
      const c = choices[r.value];
      if (!c?.selected || !c.target) return;
      if (!byTarget.has(c.target)) byTarget.set(c.target, { from: [], assets: [] });
      const entry = byTarget.get(c.target)!;
      entry.from.push(r.value);
      entry.assets.push(...assets.filter(a => cleanName(a.unit) === r.value && a.unit !== c.target));
    });
    return [...byTarget.entries()].map(([target, e]) => ({ target, ...e })).filter(p => p.assets.length);
  }, [rows, choices, assets]);
  const total = plan.reduce((s, p) => s + p.assets.length, 0);

  const apply = async () => {
    setConfirmOpen(false);
    setApplying(true);
    let done = 0;
    try {
      for (const p of plan) done += await harmonizeField('unit', p.target, p.assets, p.from, currentUser);
      toast.success(`${done} bien(s) rattaché(s) à leur unité officielle.`);
    } catch (err) {
      console.error('Erreur harmonisation unites:', err);
      toast.error(`${getFirebaseErrorMessage(err)} (${done} bien(s) déjà mis à jour)`);
    } finally {
      setApplying(false);
    }
  };

  if (!rows.length) {
    return (
      <div className="flex items-center gap-2 text-green-700 bg-green-50 border border-green-200 rounded p-4 text-sm">
        <CheckCircle2 size={18} /> Toutes les unités sont déjà conformes au référentiel.
      </div>
    );
  }

  const renderRow = (r: Row) => {
    const c = choices[r.value];
    if (!c) return null;
    return (
      <div key={r.value} className={`border rounded p-3 grid grid-cols-1 md:grid-cols-[auto_1fr_1fr] gap-3 md:items-center ${c.selected ? 'border-edc-blue bg-blue-50/40' : 'border-gray-200'}`}>
        <input type="checkbox" checked={c.selected} disabled={!c.target} aria-label={`Corriger ${r.value}`}
          onChange={e => setChoice(r.value, { selected: e.target.checked })} />
        <div className="min-w-0">
          <p className="text-sm text-gray-800 break-words">« {r.value} »</p>
          <p className="text-xs text-gray-500">{r.count} bien(s)</p>
        </div>
        <div className="min-w-0">
          <UnitSelect value={c.target} onChange={v => setChoice(r.value, { target: v, selected: !!v })} placeholder="Choisir l'unité officielle..." />
        </div>
      </div>
    );
  };

  const sure = rows.filter(r => r.confidence >= SURE && r.suggestion);
  const toCheck = rows.filter(r => !(r.confidence >= SURE && r.suggestion));

  return (
    <div>
      <p className="text-sm text-gray-600 mb-4">
        Le référentiel contient les directions et sous-directions issues du fichier du personnel. Chaque unité saisie
        librement est rattachée à l'unité officielle la plus proche : vérifiez, corrigez si besoin, puis appliquez.
      </p>
      {sure.length > 0 && (
        <section className="mb-6">
          <h4 className="font-semibold text-gray-800 mb-2">Correspondance trouvée ({sure.length})</h4>
          <div className="space-y-2">{sure.map(renderRow)}</div>
        </section>
      )}
      {toCheck.length > 0 && (
        <section className="mb-6">
          <h4 className="font-semibold text-gray-800 mb-1 flex items-center gap-2">
            <AlertTriangle size={16} className="text-amber-500" /> À vérifier ({toCheck.length})
          </h4>
          <p className="text-xs text-gray-500 mb-2">Correspondance incertaine ou absente : choisissez l'unité dans la liste pour cocher la ligne.</p>
          <div className="space-y-2">{toCheck.map(renderRow)}</div>
        </section>
      )}

      <div className="sticky bottom-0 bg-white border-t pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-sm text-gray-700">
          {plan.length ? <><strong>{total}</strong> bien(s) vers <strong>{plan.length}</strong> unité(s) officielle(s).</> : 'Rien de sélectionné.'}
        </p>
        <button onClick={() => setConfirmOpen(true)} disabled={!plan.length || applying}
          className="flex items-center justify-center gap-2 px-4 py-2 bg-edc-orange text-white rounded hover:bg-orange-700 font-semibold text-sm disabled:opacity-50">
          {applying ? <Loader2 size={16} className="animate-spin" /> : <Wand2 size={16} />} Appliquer
        </button>
      </div>

      <ConfirmDialog
        isOpen={confirmOpen}
        title="Confirmer l'harmonisation des unités"
        message={`${total} bien(s) vont être rattachés à leur unité officielle (${plan.length} unité(s)). Chaque changement est enregistré dans les Logs. Continuer ?`}
        variant="warning"
        confirmLabel="Appliquer"
        onConfirm={apply}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
};

export default UnitHarmonize;
