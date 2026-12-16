import React, { useEffect, useMemo, useState } from 'react';
import { Asset, User } from '../../types';
import { Wand2, Loader2, AlertTriangle, CheckCircle2, Users } from 'lucide-react';
import { useToast } from '../../hooks/useToast';
import ConfirmDialog from '../shared/ConfirmDialog';
import HolderSelect from '../shared/HolderSelect';
import { useEmployees } from '../../services/employeeService';
import { suggestEmployee } from '../../utils/staff';
import { cleanName } from '../../utils/nameHarmonize';
import { harmonizeField } from '../../services/assetService';
import { getFirebaseErrorMessage } from '../../utils/firebaseErrors';

interface Props { assets: Asset[]; currentUser: User }
interface Row { value: string; count: number; suggestion: string; confidence: number }
interface Choice { selected: boolean; target: string }

/** Rattache chaque detenteur saisi librement au nom exact d'un agent du referentiel du personnel. */
const HolderStaffMatch: React.FC<Props> = ({ assets, currentUser }) => {
  const toast = useToast();
  const { employees } = useEmployees();
  const [choices, setChoices] = useState<Record<string, Choice>>({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [applying, setApplying] = useState(false);
  const [showUnmatched, setShowUnmatched] = useState(false);

  const rows: Row[] = useMemo(() => {
    if (!employees.length) return [];
    const counts = new Map<string, number>();
    assets.forEach(a => { const v = cleanName(a.holder); if (v) counts.set(v, (counts.get(v) || 0) + 1); });
    const out: Row[] = [];
    counts.forEach((count, value) => {
      const s = suggestEmployee(employees, value);
      if (s && s.employee.name === value) return; // deja le nom exact
      out.push({ value, count, suggestion: s?.employee.name || '', confidence: s?.confidence || 0 });
    });
    return out.sort((a, b) => b.confidence - a.confidence || b.count - a.count);
  }, [assets, employees]);

  useEffect(() => {
    setChoices(prev => {
      const next: Record<string, Choice> = {};
      rows.forEach(r => { next[r.value] = prev[r.value] ?? { selected: r.confidence >= 0.9, target: r.suggestion }; });
      return next;
    });
  }, [rows]);

  const setChoice = (v: string, patch: Partial<Choice>) => setChoices(p => ({ ...p, [v]: { ...p[v], ...patch } }));

  const plan = useMemo(() => {
    const byTarget = new Map<string, { from: string[]; assets: Asset[] }>();
    rows.forEach(r => {
      const c = choices[r.value];
      if (!c?.selected || !c.target) return;
      if (!byTarget.has(c.target)) byTarget.set(c.target, { from: [], assets: [] });
      const entry = byTarget.get(c.target)!;
      entry.from.push(r.value);
      entry.assets.push(...assets.filter(a => cleanName(a.holder) === r.value && a.holder !== c.target));
    });
    return [...byTarget.entries()].map(([target, e]) => ({ target, ...e })).filter(p => p.assets.length);
  }, [rows, choices, assets]);
  const total = plan.reduce((s, p) => s + p.assets.length, 0);

  const apply = async () => {
    setConfirmOpen(false);
    setApplying(true);
    let done = 0;
    try {
      for (const p of plan) done += await harmonizeField('holder', p.target, p.assets, p.from, currentUser);
      toast.success(`${done} bien(s) rattaché(s) au nom exact de l'agent.`);
    } catch (err) {
      toast.error(`${getFirebaseErrorMessage(err)} (${done} bien(s) déjà mis à jour)`);
    } finally {
      setApplying(false);
    }
  };

  if (!employees.length) {
    return (
      <div className="flex items-center gap-2 text-amber-800 bg-amber-50 border border-amber-200 rounded p-4 text-sm mb-6">
        <Users size={18} /> Importez d'abord le fichier du personnel (onglet Personnel) pour rapprocher les détenteurs.
      </div>
    );
  }

  const matched = rows.filter(r => r.suggestion);
  const unmatched = rows.filter(r => !r.suggestion);

  const renderRow = (r: Row) => {
    const c = choices[r.value];
    if (!c) return null;
    return (
      <div key={r.value} className={`border rounded p-3 grid grid-cols-1 md:grid-cols-[auto_1fr_1fr] gap-3 md:items-center ${c.selected ? 'border-edc-blue bg-blue-50/40' : 'border-gray-200'}`}>
        <input type="checkbox" checked={c.selected} disabled={!c.target} aria-label={`Rattacher ${r.value}`}
          onChange={e => setChoice(r.value, { selected: e.target.checked })} />
        <div className="min-w-0">
          <p className="text-sm text-gray-800 break-words">« {r.value} »</p>
          <p className="text-xs text-gray-500">
            {r.count} bien(s){r.suggestion && r.confidence < 0.9 && <span className="text-amber-700"> · plusieurs agents possibles</span>}
          </p>
        </div>
        <div className="min-w-0">
          <HolderSelect value={c.target} user={currentUser} onChange={v => setChoice(r.value, { target: v, selected: !!v })} />
        </div>
      </div>
    );
  };

  return (
    <section className="mb-8">
      <h4 className="font-semibold text-gray-800 mb-1 flex items-center gap-2"><Users size={16} /> Rapprochement avec le personnel</h4>
      <p className="text-xs text-gray-500 mb-3">
        Chaque détenteur est rattaché au nom exact de l'agent dans le fichier du personnel (ex. « Ngassa Georges » → nom complet).
        Cochées : un seul agent correspond. Décochées : à vérifier.
      </p>
      {!rows.length ? (
        <div className="flex items-center gap-2 text-green-700 bg-green-50 border border-green-200 rounded p-3 text-sm">
          <CheckCircle2 size={16} /> Tous les détenteurs correspondent au référentiel.
        </div>
      ) : (
        <>
          <div className="space-y-2">{matched.map(renderRow)}</div>
          {unmatched.length > 0 && (
            <div className="mt-4">
              <button onClick={() => setShowUnmatched(s => !s)} className="text-sm text-edc-blue font-semibold flex items-center gap-1">
                <AlertTriangle size={14} className="text-amber-500" /> {unmatched.length} détenteur(s) sans correspondance (sites, structures, agents absents du fichier)
                {showUnmatched ? ' — masquer' : ' — afficher'}
              </button>
              {showUnmatched && <div className="space-y-2 mt-2">{unmatched.map(renderRow)}</div>}
            </div>
          )}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t mt-4 pt-3">
            <p className="text-sm text-gray-700">
              {plan.length ? <><strong>{total}</strong> bien(s) vers <strong>{plan.length}</strong> agent(s).</> : 'Rien de sélectionné.'}
            </p>
            <button onClick={() => setConfirmOpen(true)} disabled={!plan.length || applying}
              className="flex items-center justify-center gap-2 px-4 py-2 bg-edc-orange text-white rounded hover:bg-orange-700 font-semibold text-sm disabled:opacity-50">
              {applying ? <Loader2 size={16} className="animate-spin" /> : <Wand2 size={16} />} Appliquer le rapprochement
            </button>
          </div>
        </>
      )}
      <ConfirmDialog
        isOpen={confirmOpen}
        title="Confirmer le rapprochement"
        message={`${total} bien(s) vont recevoir le nom exact de l'agent (${plan.length} agent(s)). Chaque changement est enregistré dans les Logs. Continuer ?`}
        variant="warning"
        confirmLabel="Appliquer"
        onConfirm={apply}
        onCancel={() => setConfirmOpen(false)}
      />
    </section>
  );
};

export default HolderStaffMatch;
