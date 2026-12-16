import React, { useEffect, useMemo, useState } from 'react';
import { Asset, User } from '../../types';
import { Wand2, UserRound, DoorOpen, AlertTriangle, CheckCircle2, Loader2, Building2 } from 'lucide-react';
import UnitHarmonize from './UnitHarmonize';
import HolderStaffMatch from './HolderStaffMatch';
import { useToast } from '../../hooks/useToast';
import ConfirmDialog from '../shared/ConfirmDialog';
import { findNameGroups, assetsToRename, cleanName, HarmonizeField, NameGroup } from '../../utils/nameHarmonize';
import { harmonizeField } from '../../services/assetService';
import { getFirebaseErrorMessage } from '../../utils/firebaseErrors';

interface HarmonizeTabProps {
  assets: Asset[];
  currentUser: User;
}

interface Choice { selected: boolean; target: string }

const HarmonizeTab: React.FC<HarmonizeTabProps> = ({ assets, currentUser }) => {
  const toast = useToast();
  const [field, setField] = useState<HarmonizeField | 'unit'>('holder');
  const [choices, setChoices] = useState<Record<string, Choice>>({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [applying, setApplying] = useState(false);

  const groups = useMemo(() => (field === 'unit' ? [] : findNameGroups(assets, field)), [assets, field]);

  // Valeurs par defaut : groupes surs coches, groupes "a verifier" decoches
  useEffect(() => {
    setChoices(prev => {
      const next: Record<string, Choice> = {};
      groups.forEach(g => { next[g.id] = prev[g.id] ?? { selected: !g.fuzzy, target: g.suggested }; });
      return next;
    });
  }, [groups]);

  const setChoice = (id: string, patch: Partial<Choice>) =>
    setChoices(prev => ({ ...prev, [id]: { ...prev[id], ...patch } }));

  const plan = useMemo(() => groups
    .filter(g => choices[g.id]?.selected && cleanName(choices[g.id].target))
    .map(g => {
      const target = cleanName(choices[g.id].target);
      return { group: g, target, toUpdate: field === 'unit' ? [] : assetsToRename(assets, field, g, target) };
    })
    .filter(p => p.toUpdate.length > 0), [groups, choices, assets, field]);

  const totalAssets = plan.reduce((s, p) => s + p.toUpdate.length, 0);
  const label = field === 'holder' ? 'détenteur' : 'porte';

  const apply = async () => {
    setConfirmOpen(false);
    setApplying(true);
    let done = 0;
    try {
      for (const p of plan) {
        if (field === 'unit') break;
        done += await harmonizeField(field, p.target, p.toUpdate, p.group.variants.map(v => v.value), currentUser);
      }
      toast.success(`${plan.length} nom(s) harmonisé(s), ${done} bien(s) mis à jour.`);
    } catch (err) {
      console.error('Erreur harmonisation:', err);
      toast.error(`${getFirebaseErrorMessage(err)} (${done} bien(s) déjà mis à jour)`);
    } finally {
      setApplying(false);
    }
  };

  const renderGroup = (g: NameGroup) => {
    const c = choices[g.id];
    if (!c) return null;
    return (
      <div key={g.id} className={`border rounded p-3 ${c.selected ? 'border-edc-blue bg-blue-50/40' : 'border-gray-200 bg-white'}`}>
        <label className="flex items-start gap-3 cursor-pointer">
          <input type="checkbox" className="mt-1" checked={c.selected} onChange={e => setChoice(g.id, { selected: e.target.checked })} />
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap gap-2 mb-2">
              {g.variants.map(v => (
                <button type="button" key={v.value} onClick={() => setChoice(g.id, { target: v.value, selected: true })}
                  title="Utiliser cette écriture"
                  className={`text-sm px-2 py-1 rounded border ${cleanName(c.target) === v.value ? 'bg-edc-blue text-white border-edc-blue' : 'bg-white text-gray-700 border-gray-300 hover:border-edc-blue'}`}>
                  « {v.value} » <span className="opacity-70">({v.count})</span>
                </button>
              ))}
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 text-sm">
              <span className="text-gray-600 shrink-0">Nom retenu :</span>
              <input value={c.target} onChange={e => setChoice(g.id, { target: e.target.value })}
                className="border rounded px-2 py-1 flex-1 min-w-0" aria-label="Nom retenu" />
              <span className="text-xs text-gray-500 shrink-0">{g.total} bien(s)</span>
            </div>
          </div>
        </label>
      </div>
    );
  };

  const sure = groups.filter(g => !g.fuzzy);
  const fuzzy = groups.filter(g => g.fuzzy);

  return (
    <div className="animate-fade-in bg-white p-4 md:p-6 rounded shadow max-w-5xl">
      <h3 className="text-xl font-bold mb-1 text-gray-800 flex items-center gap-2"><Wand2 size={20} /> Harmoniser les noms</h3>
      <p className="text-sm text-gray-600 mb-4">
        Repère les noms écrits différemment qui désignent la même chose (accents, majuscules, espaces, ponctuation, fautes de frappe).
        Choisissez l'écriture à garder, décochez ce qui ne doit pas être fusionné, puis appliquez.
      </p>

      <div className="flex gap-2 mb-4" role="tablist">
        {([['holder', 'Détenteurs', UserRound], ['door', 'Portes', DoorOpen], ['unit', 'Unités', Building2]] as const).map(([f, text, Icon]) => (
          <button key={f} role="tab" aria-selected={field === f} onClick={() => setField(f)}
            className={`flex items-center gap-2 px-4 py-2 rounded text-sm font-semibold border ${field === f ? 'bg-edc-blue text-white border-edc-blue' : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'}`}>
            <Icon size={16} aria-hidden="true" /> {text}
          </button>
        ))}
      </div>

      {field === 'holder' && <HolderStaffMatch assets={assets} currentUser={currentUser} />}
      {field === 'holder' && groups.length > 0 && (
        <h4 className="font-semibold text-gray-800 mb-2">Autres écritures différentes du même nom</h4>
      )}

      {field === 'unit' ? (
        <UnitHarmonize assets={assets} currentUser={currentUser} />
      ) : !groups.length ? (
        <div className="flex items-center gap-2 text-green-700 bg-green-50 border border-green-200 rounded p-4 text-sm">
          <CheckCircle2 size={18} /> Aucun nom de {label} à harmoniser.
        </div>
      ) : (
        <>
          {sure.length > 0 && (
            <section className="mb-6">
              <h4 className="font-semibold text-gray-800 mb-2">Même nom, écriture différente ({sure.length})</h4>
              <div className="space-y-2">{sure.map(renderGroup)}</div>
            </section>
          )}
          {fuzzy.length > 0 && (
            <section className="mb-6">
              <h4 className="font-semibold text-gray-800 mb-1 flex items-center gap-2">
                <AlertTriangle size={16} className="text-amber-500" /> Fautes de frappe possibles — à vérifier ({fuzzy.length})
              </h4>
              <p className="text-xs text-gray-500 mb-2">Décochés par défaut : cochez seulement si ce sont bien les mêmes.</p>
              <div className="space-y-2">{fuzzy.map(renderGroup)}</div>
            </section>
          )}

          <div className="sticky bottom-0 bg-white border-t pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-gray-700">
              {plan.length ? <><strong>{plan.length}</strong> nom(s) à harmoniser, <strong>{totalAssets}</strong> bien(s) modifié(s).</> : 'Rien de sélectionné.'}
            </p>
            <button onClick={() => setConfirmOpen(true)} disabled={!plan.length || applying}
              className="flex items-center justify-center gap-2 px-4 py-2 bg-edc-orange text-white rounded hover:bg-orange-700 font-semibold text-sm disabled:opacity-50">
              {applying ? <Loader2 size={16} className="animate-spin" /> : <Wand2 size={16} />} Appliquer
            </button>
          </div>
        </>
      )}

      <ConfirmDialog
        isOpen={confirmOpen}
        title="Confirmer l'harmonisation"
        message={`${totalAssets} bien(s) vont recevoir le nom de ${label} retenu (${plan.length} groupe(s)). Chaque changement est enregistré dans les Logs. Continuer ?`}
        variant="warning"
        confirmLabel="Appliquer"
        onConfirm={apply}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
};

export default HarmonizeTab;
