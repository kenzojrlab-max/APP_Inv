import React, { useEffect, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { X, Coins } from 'lucide-react';
import { Asset } from '../../types';

interface Props {
  assets: Asset[];                 // actifs non archives
  valueOf: (a: Asset) => number;   // meme calcul que la carte « Valeur Patrimoine »
  onClose: () => void;
}

const fmt = (n: number) => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(n);
const compact = (n: number) => new Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 1 }).format(n);

/** Valeur du patrimoine par annee d'acquisition, avec cumul. */
const ValueByYearModal: React.FC<Props> = ({ assets, valueOf, onClose }) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const { rows, total } = useMemo(() => {
    const map = new Map<string, { count: number; value: number }>();
    assets.forEach(a => {
      const y = /^\d{4}$/.test(String(a.acquisitionYear || '').trim()) ? String(a.acquisitionYear).trim() : 'Non renseignée';
      const r = map.get(y) || { count: 0, value: 0 };
      r.count++;
      r.value += valueOf(a);
      map.set(y, r);
    });
    const years = [...map.keys()].sort((a, b) => (a === 'Non renseignée' ? 1 : b === 'Non renseignée' ? -1 : a.localeCompare(b)));
    let cumul = 0;
    const rows = years.map(year => {
      const r = map.get(year)!;
      cumul += r.value;
      return { year, count: r.count, value: r.value, cumul };
    });
    return { rows, total: cumul };
  }, [assets, valueOf]);

  const chartData = rows.filter(r => r.year !== 'Non renseignée');

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-labelledby="value-year-title"
        className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 id="value-year-title" className="text-lg font-bold text-gray-800 flex items-center gap-2">
            <Coins size={20} className="text-yellow-600" /> Valeur du patrimoine par année d'acquisition
          </h3>
          <button onClick={onClose} aria-label="Fermer" className="text-gray-500 hover:text-gray-800"><X size={20} /></button>
        </div>

        <div className="overflow-y-auto p-4 md:p-6 space-y-6">
          <p className="text-sm text-gray-600">
            Total : <strong className="text-yellow-700">{fmt(total)} FCFA</strong> pour {assets.length} bien(s).
          </p>

          {chartData.length > 0 && (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                  <YAxis tickFormatter={compact} tick={{ fontSize: 11 }} width={60} />
                  <Tooltip formatter={(v: number) => [`${fmt(v)} FCFA`, 'Valeur']} labelFormatter={l => `Année ${l}`} />
                  <Bar dataKey="value" fill="#CA8A04" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          <div className="border rounded overflow-x-auto">
            <table className="w-full text-sm min-w-[520px]">
              <thead className="bg-gray-100">
                <tr>
                  <th className="p-2 text-left">Année</th>
                  <th className="p-2 text-right">Nombre de biens</th>
                  <th className="p-2 text-right">Valeur (FCFA)</th>
                  <th className="p-2 text-right">% du total</th>
                  <th className="p-2 text-right">Cumul (FCFA)</th>
                </tr>
              </thead>
              <tbody>
                {[...rows].reverse().map(r => (
                  <tr key={r.year} className="border-t hover:bg-gray-50">
                    <td className={`p-2 font-semibold ${r.year === 'Non renseignée' ? 'text-gray-400 italic' : 'text-gray-800'}`}>{r.year}</td>
                    <td className="p-2 text-right">{r.count}</td>
                    <td className="p-2 text-right font-semibold text-gray-800 whitespace-nowrap">{fmt(r.value)}</td>
                    <td className="p-2 text-right text-gray-600">{total ? ((r.value / total) * 100).toFixed(1) : '0'} %</td>
                    <td className="p-2 text-right text-gray-600 whitespace-nowrap">{fmt(r.cumul)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t bg-gray-100 font-bold">
                  <td className="p-2">Total</td>
                  <td className="p-2 text-right">{assets.length}</td>
                  <td className="p-2 text-right whitespace-nowrap">{fmt(total)}</td>
                  <td className="p-2 text-right">100 %</td>
                  <td className="p-2" />
                </tr>
              </tfoot>
            </table>
          </div>
          <p className="text-xs text-gray-500">Le cumul additionne la valeur des biens acquis jusqu'à l'année indiquée (biens non archivés).</p>
        </div>
      </div>
    </div>
  );
};

export default ValueByYearModal;
