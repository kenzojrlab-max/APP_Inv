import React, { useMemo, useState } from 'react';
import { Asset, AppConfig, User } from '../types';
import { Search, UserRound, DoorOpen, FileDown, ArrowLeft, MapPin, Loader2, Package } from 'lucide-react';
import { useToast } from '../hooks/useToast';
import { buildGroups, downloadSheetPdf, formatAmount, categoryLabel, SheetMode, SheetGroup } from '../utils/holderSheet';

interface HolderSheetsProps {
  assets: Asset[];
  config: AppConfig;
  user: User;
}

const HolderSheets: React.FC<HolderSheetsProps> = ({ assets, config, user }) => {
  const toast = useToast();
  const [mode, setMode] = useState<SheetMode>('holder');
  const [search, setSearch] = useState('');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  const groups = useMemo(() => buildGroups(assets, mode), [assets, mode]);

  const visibleGroups = useMemo(() => {
    const s = search.trim().toLowerCase();
    if (!s) return groups;
    return groups.filter(g => g.label.toLowerCase().includes(s) || g.locations.some(l => l.toLowerCase().includes(s)));
  }, [groups, search]);

  const selected: SheetGroup | undefined = groups.find(g => g.key === selectedKey);

  const switchMode = (m: SheetMode) => { setMode(m); setSelectedKey(null); setSearch(''); };

  const handleDownload = async () => {
    if (!selected) return;
    setDownloading(true);
    try {
      await downloadSheetPdf(selected, mode, config, `${user.firstName} ${user.lastName}`.trim());
    } catch (e) {
      console.error('Erreur generation PDF:', e);
      toast.error('Impossible de generer le PDF.');
    } finally {
      setDownloading(false);
    }
  };

  const otherLabel = mode === 'holder' ? 'Porte' : 'Détenteur';
  const ModeIcon = mode === 'holder' ? UserRound : DoorOpen;

  return (
    <div className="p-3 md:p-6 min-h-screen">
      <h2 className="text-xl md:text-2xl font-bold text-edc-blue mb-4">Fiches Détenteur</h2>

      {/* Onglets */}
      <div className="flex gap-2 mb-4" role="tablist">
        {([['holder', 'Par détenteur', UserRound], ['door', 'Par porte / bureau', DoorOpen]] as const).map(([m, label, Icon]) => (
          <button key={m} role="tab" aria-selected={mode === m} onClick={() => switchMode(m)}
            className={`flex items-center gap-2 px-4 py-2 rounded text-sm font-semibold border transition-colors ${mode === m ? 'bg-edc-blue text-white border-edc-blue' : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'}`}>
            <Icon size={16} aria-hidden="true" /> {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-4">
        {/* Liste des detenteurs / portes */}
        <div className={`bg-white rounded-lg shadow border border-edc-border flex flex-col lg:max-h-[calc(100vh-180px)] ${selected ? 'hidden lg:flex' : 'flex'}`}>
          <div className="p-3 border-b">
            <div className="relative">
              <Search size={16} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden="true" />
              <input value={search} onChange={e => setSearch(e.target.value)}
                placeholder={mode === 'holder' ? 'Rechercher un détenteur...' : 'Rechercher une porte...'}
                aria-label="Rechercher" className="w-full border rounded pl-8 pr-2 py-2 text-sm" />
            </div>
            <p className="text-xs text-gray-500 mt-2">{visibleGroups.length} {mode === 'holder' ? 'détenteur(s)' : 'porte(s)'}</p>
          </div>
          <ul className="overflow-y-auto flex-1">
            {visibleGroups.map(g => (
              <li key={g.key || '__empty'}>
                <button onClick={() => setSelectedKey(g.key)}
                  className={`w-full text-left px-3 py-2.5 border-b hover:bg-blue-50 flex items-start justify-between gap-2 ${g.key === selectedKey ? 'bg-blue-50 border-l-4 border-l-edc-orange' : ''}`}>
                  <span className="min-w-0">
                    <span className={`block font-semibold text-sm truncate ${g.key ? 'text-gray-800' : 'text-gray-400 italic'}`}>{g.label}</span>
                    <span className="block text-xs text-gray-500 truncate">{g.locations.join(', ') || '-'}</span>
                  </span>
                  <span className="shrink-0 text-xs bg-gray-100 text-gray-700 rounded-full px-2 py-0.5">{g.assets.length}</span>
                </button>
              </li>
            ))}
            {!visibleGroups.length && <li className="p-4 text-sm text-gray-500 text-center">Aucun résultat.</li>}
          </ul>
        </div>

        {/* Fiche */}
        <div className={`min-w-0 bg-white rounded-lg shadow border border-edc-border ${selected ? 'block' : 'hidden lg:block'}`}>
          {!selected ? (
            <div className="h-full min-h-[300px] flex flex-col items-center justify-center text-gray-400 p-8 text-center">
              <ModeIcon size={48} aria-hidden="true" />
              <p className="mt-3 text-sm">Sélectionnez {mode === 'holder' ? 'un détenteur' : 'une porte'} pour afficher sa fiche.</p>
            </div>
          ) : (
            <div className="p-4 md:p-6">
              <button onClick={() => setSelectedKey(null)} className="lg:hidden flex items-center gap-1 text-sm text-edc-blue mb-3">
                <ArrowLeft size={16} aria-hidden="true" /> Retour à la liste
              </button>

              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-4">
                <div>
                  <p className="text-xs uppercase tracking-wide text-edc-orange font-bold">{mode === 'holder' ? 'Fiche détenteur' : 'Fiche porte / bureau'}</p>
                  <h3 className="text-xl md:text-2xl font-bold text-edc-blue">{selected.label}</h3>
                  <p className="text-sm text-gray-600 flex items-center gap-1 mt-1">
                    <MapPin size={14} aria-hidden="true" /> {selected.locations.join(', ') || 'Localisation non renseignée'}
                  </p>
                </div>
                {user.permissions.canExport && (
                  <button onClick={handleDownload} disabled={downloading}
                    className="flex items-center justify-center gap-2 px-4 py-2 bg-edc-orange text-white rounded hover:bg-orange-700 shadow-sm text-sm font-semibold disabled:opacity-60">
                    {downloading ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <FileDown size={16} aria-hidden="true" />}
                    Télécharger le PDF
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-4">
                <div className="bg-gray-50 rounded p-3 border">
                  <p className="text-xs text-gray-500">Nombre de biens</p>
                  <p className="text-lg font-bold text-gray-800 flex items-center gap-1"><Package size={16} aria-hidden="true" /> {selected.assets.length}</p>
                </div>
                <div className="bg-gray-50 rounded p-3 border">
                  <p className="text-xs text-gray-500">Localisations</p>
                  <p className="text-lg font-bold text-gray-800">{selected.locations.length}</p>
                </div>
                <div className="bg-gray-50 rounded p-3 border col-span-2 md:col-span-1">
                  <p className="text-xs text-gray-500">Valeur totale</p>
                  <p className="text-lg font-bold text-gray-800">{formatAmount(selected.total)}</p>
                </div>
              </div>

              <div className="overflow-x-auto border rounded">
                <table className="w-full min-w-[760px] text-sm">
                  <thead className="bg-edc-blue text-white">
                    <tr>
                      <th className="p-2 text-left">N°</th>
                      <th className="p-2 text-left">Code</th>
                      <th className="p-2 text-left">Désignation</th>
                      <th className="p-2 text-left">Catégorie</th>
                      <th className="p-2 text-left">Localisation</th>
                      <th className="p-2 text-left">{otherLabel}</th>
                      <th className="p-2 text-left">État</th>
                      <th className="p-2 text-right">Montant</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selected.assets.map((a, i) => (
                      <tr key={a.id} className="border-t odd:bg-white even:bg-gray-50">
                        <td className="p-2 text-gray-500">{i + 1}</td>
                        <td className="p-2 font-mono text-xs">{a.code}</td>
                        <td className="p-2">{a.name}</td>
                        <td className="p-2 text-gray-600">{categoryLabel(a, config)}</td>
                        <td className="p-2">{a.location || '-'}</td>
                        <td className="p-2">{(mode === 'holder' ? a.door : a.holder) || '-'}</td>
                        <td className="p-2">{a.state || '-'}</td>
                        <td className="p-2 text-right whitespace-nowrap">{a.amount ? formatAmount(Number(a.amount)) : '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t bg-gray-100 font-bold">
                      <td colSpan={7} className="p-2 text-right">TOTAL</td>
                      <td className="p-2 text-right whitespace-nowrap">{formatAmount(selected.total)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default HolderSheets;
