import React, { useMemo, useRef, useState } from 'react';
import { Employee, User } from '../../types';
import { Upload, UserPlus, Search, Trash2, Edit2, Save, X, Loader2, Users } from 'lucide-react';
import { useToast } from '../../hooks/useToast';
import ConfirmDialog from '../shared/ConfirmDialog';
import UnitSelect from '../shared/UnitSelect';
import { useEmployees, saveEmployee, deleteEmployee, importEmployees } from '../../services/employeeService';
import { searchEmployees } from '../../utils/staff';
import { parseStaffWorkbook } from '../../utils/staffImport';
import { getFirebaseErrorMessage } from '../../utils/firebaseErrors';

interface Props { currentUser: User }

type Draft = { id?: string; name: string; matricule: string; unit: string; site: string };
const EMPTY: Draft = { name: '', matricule: '', unit: '', site: '' };

const PersonnelTab: React.FC<Props> = ({ currentUser }) => {
  const toast = useToast();
  const { employees } = useEmployees();
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState<Employee | null>(null);
  const [pendingImport, setPendingImport] = useState<Omit<Employee, 'id'>[] | null>(null);
  const [importing, setImporting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const list = useMemo(() => (search.trim() ? searchEmployees(employees, search, 500, true) : employees), [employees, search]);

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try {
      setPendingImport(await parseStaffWorkbook(await f.arrayBuffer()));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Fichier illisible.');
    }
  };

  const runImport = async () => {
    if (!pendingImport) return;
    const data = pendingImport;
    setPendingImport(null);
    setImporting(true);
    try {
      const n = await importEmployees(data, currentUser);
      toast.success(`${n} agent(s) importé(s).`);
    } catch (err) {
      toast.error(getFirebaseErrorMessage(err));
    } finally {
      setImporting(false);
    }
  };

  const save = async () => {
    if (!draft) return;
    const name = draft.name.trim();
    if (name.length < 3) { toast.warning('Saisissez le nom complet.'); return; }
    if (!draft.id && employees.some(e => e.name.toLowerCase() === name.toLowerCase())) { toast.warning('Cet agent existe déjà.'); return; }
    setSaving(true);
    try {
      await saveEmployee({ id: draft.id, name, matricule: draft.matricule.trim() || undefined, unit: draft.unit || undefined, site: draft.site.trim() || undefined }, currentUser);
      toast.success(draft.id ? 'Agent modifié.' : 'Agent ajouté.');
      setDraft(null);
    } catch (err) {
      toast.error(getFirebaseErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!toDelete) return;
    const e = toDelete;
    setToDelete(null);
    try { await deleteEmployee(e, currentUser); toast.success('Agent supprimé.'); }
    catch (err) { toast.error(getFirebaseErrorMessage(err)); }
  };

  return (
    <div className="animate-fade-in bg-white p-4 md:p-6 rounded shadow max-w-5xl">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-3 mb-4">
        <div>
          <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2"><Users size={20} /> Personnel ({employees.length})</h3>
          <p className="text-sm text-gray-600">
            Liste des agents proposés dans le champ Détenteur. Seuls les administrateurs peuvent ajouter ou modifier un agent.
          </p>
        </div>
        <div className="flex gap-2 shrink-0">
          <input ref={fileRef} type="file" accept=".xlsx,.xls" hidden onChange={onFile} aria-label="Importer le fichier du personnel" />
          <button onClick={() => fileRef.current?.click()} disabled={importing}
            className="flex items-center gap-2 px-3 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 disabled:opacity-50">
            {importing ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />} Importer le fichier RH
          </button>
          <button onClick={() => setDraft({ ...EMPTY })}
            className="flex items-center gap-2 px-3 py-2 bg-edc-orange text-white rounded text-sm hover:bg-orange-700">
            <UserPlus size={16} /> Ajouter
          </button>
        </div>
      </div>

      {draft && (
        <div className="border-l-4 border-edc-blue bg-blue-50/40 p-4 rounded mb-4">
          <p className="font-semibold mb-3">{draft.id ? 'Modifier un agent' : 'Nouvel agent'}</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="text-sm text-gray-700">Nom et prénom *</label>
              <input value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} placeholder="NOM Prénom"
                className="mt-1 w-full border rounded p-2" />
            </div>
            <div>
              <label className="text-sm text-gray-700">Matricule</label>
              <input value={draft.matricule} disabled={!!draft.id} onChange={e => setDraft({ ...draft, matricule: e.target.value })}
                className="mt-1 w-full border rounded p-2 disabled:bg-gray-100" />
            </div>
            <div>
              <label className="text-sm text-gray-700">Unité</label>
              <UnitSelect value={draft.unit} onChange={v => setDraft({ ...draft, unit: v })} />
            </div>
            <div>
              <label className="text-sm text-gray-700">Site</label>
              <input value={draft.site} onChange={e => setDraft({ ...draft, site: e.target.value })} className="mt-1 w-full border rounded p-2" />
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-3">
            <button onClick={() => setDraft(null)} className="px-3 py-1.5 border rounded text-sm flex items-center gap-1"><X size={14} /> Annuler</button>
            <button onClick={save} disabled={saving} className="px-3 py-1.5 bg-green-600 text-white rounded text-sm flex items-center gap-1 disabled:opacity-50">
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Enregistrer
            </button>
          </div>
        </div>
      )}

      <div className="relative mb-3">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher un agent (nom, prénom, matricule)..."
          className="w-full border rounded pl-9 pr-3 py-2 text-sm" />
      </div>

      <div className="border rounded overflow-x-auto max-h-[60vh] overflow-y-auto">
        <table className="w-full text-sm min-w-[640px]">
          <thead className="bg-gray-100 sticky top-0">
            <tr>
              <th className="p-2 text-left">Nom</th>
              <th className="p-2 text-left">Matricule</th>
              <th className="p-2 text-left">Unité</th>
              <th className="p-2 text-left">Site</th>
              <th className="p-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {list.map(e => (
              <tr key={e.id} className="border-t hover:bg-gray-50">
                <td className="p-2 font-medium text-gray-800">{e.name}</td>
                <td className="p-2 text-gray-600">{e.matricule || '-'}</td>
                <td className="p-2 text-gray-600">{e.unit || '-'}</td>
                <td className="p-2 text-gray-600">{e.site || '-'}</td>
                <td className="p-2">
                  <div className="flex justify-end gap-2">
                    <button title="Modifier" onClick={() => setDraft({ id: e.id, name: e.name, matricule: e.matricule || '', unit: e.unit || '', site: e.site || '' })}
                      className="text-blue-600 hover:text-blue-800"><Edit2 size={16} /></button>
                    <button title="Supprimer" onClick={() => setToDelete(e)} className="text-red-500 hover:text-red-700"><Trash2 size={16} /></button>
                  </div>
                </td>
              </tr>
            ))}
            {!list.length && (
              <tr><td colSpan={5} className="p-6 text-center text-gray-500">
                {employees.length ? 'Aucun agent trouvé.' : 'Aucun agent : importez le fichier RH « Liste du personnel ».'}
              </td></tr>
            )}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        isOpen={!!pendingImport}
        title="Importer le personnel"
        message={`${pendingImport?.length ?? 0} agent(s) trouvé(s) dans le fichier (nom, matricule, unité, site uniquement). Les agents déjà présents avec le même matricule seront mis à jour. Continuer ?`}
        variant="warning"
        confirmLabel="Importer"
        onConfirm={runImport}
        onCancel={() => setPendingImport(null)}
      />
      <ConfirmDialog
        isOpen={!!toDelete}
        title="Supprimer cet agent ?"
        message={`« ${toDelete?.name ?? ''} » ne sera plus proposé comme détenteur. Les biens déjà attribués gardent ce nom.`}
        variant="danger"
        confirmLabel="Supprimer"
        onConfirm={remove}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
};

export default PersonnelTab;
