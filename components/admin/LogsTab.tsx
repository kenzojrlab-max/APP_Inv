import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { Log } from '../../types';
import { Search, Calendar, RotateCcw, ChevronDown, Loader2 } from 'lucide-react';
import { fetchLogsPage } from '../../services/logService';
import { useToast } from '../../hooks/useToast';
import { getFirebaseErrorMessage } from '../../utils/firebaseErrors';

interface LogsTabProps {
  /** Les 100 logs les plus recents, mis a jour en temps reel par App. */
  logs: Log[];
}

const toStartOfDay = (d: string) => new Date(`${d}T00:00:00`).getTime();
const toEndOfDay = (d: string) => new Date(`${d}T23:59:59.999`).getTime();

/** Fusionne sans doublon et trie du plus recent au plus ancien. */
function mergeLogs(...lists: Log[][]): Log[] {
  const map = new Map<string, Log>();
  lists.flat().forEach(l => map.set(l.id || `${l.timestamp}-${l.userEmail}`, l));
  return [...map.values()].sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
}

const LogsTab: React.FC<LogsTabProps> = ({ logs }) => {
  const toast = useToast();
  // Ref : l'objet toast change a chaque rendu, il ne doit pas relancer les requetes
  const toastRef = useRef(toast);
  toastRef.current = toast;
  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Logs plus anciens charges a la demande (mode normal)
  const [olderLogs, setOlderLogs] = useState<Log[]>([]);
  const [olderHasMore, setOlderHasMore] = useState(true);
  // Logs de la periode choisie (mode periode)
  const [periodLogs, setPeriodLogs] = useState<Log[]>([]);
  const [periodHasMore, setPeriodHasMore] = useState(false);
  const [loading, setLoading] = useState(false);

  const periodActive = Boolean(dateFrom || dateTo);
  const range = useMemo(() => ({
    from: dateFrom ? toStartOfDay(dateFrom) : undefined,
    to: dateTo ? toEndOfDay(dateTo) : undefined,
  }), [dateFrom, dateTo]);

  // Nouvelle periode : on recharge depuis Firestore
  useEffect(() => {
    if (!periodActive) { setPeriodLogs([]); setPeriodHasMore(false); return; }
    if (range.from !== undefined && range.to !== undefined && range.from > range.to) return;
    let cancelled = false;
    setLoading(true);
    fetchLogsPage(range)
      .then(r => { if (!cancelled) { setPeriodLogs(r.logs); setPeriodHasMore(r.hasMore); } })
      .catch(err => { if (!cancelled) toastRef.current.error(getFirebaseErrorMessage(err)); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [periodActive, range]);

  const baseLogs = useMemo(
    () => (periodActive ? periodLogs : mergeLogs(logs, olderLogs)),
    [periodActive, periodLogs, logs, olderLogs]
  );
  const hasMore = periodActive ? periodHasMore : olderHasMore && logs.length > 0;

  const loadMore = useCallback(async () => {
    const last = baseLogs[baseLogs.length - 1];
    if (!last) return;
    setLoading(true);
    try {
      const r = await fetchLogsPage({ ...(periodActive ? range : {}), before: last.timestamp });
      if (periodActive) {
        setPeriodLogs(prev => mergeLogs(prev, r.logs));
        setPeriodHasMore(r.hasMore);
      } else {
        setOlderLogs(prev => mergeLogs(prev, r.logs));
        setOlderHasMore(r.hasMore);
      }
    } catch (err) {
      toastRef.current.error(getFirebaseErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [baseLogs, periodActive, range]);

  const filteredLogs = useMemo(() => {
    const s = search.trim().toLowerCase();
    if (!s) return baseLogs;
    return baseLogs.filter(log =>
      (log.userEmail || '').toLowerCase().includes(s) ||
      (log.description || '').toLowerCase().includes(s) ||
      (log.targetCode || '').toLowerCase().includes(s) ||
      (log.action || '').toLowerCase().includes(s));
  }, [baseLogs, search]);

  const reset = () => { setSearch(''); setDateFrom(''); setDateTo(''); };
  const badRange = range.from !== undefined && range.to !== undefined && range.from > range.to;

  return (
    <div className="animate-fade-in space-y-4">
      {/* Filtres */}
      <div className="bg-white p-4 rounded-lg shadow border border-gray-200 flex flex-col md:flex-row gap-3 md:items-center">
        <div className="flex-1 w-full relative">
          <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
          <input type="text" placeholder="Rechercher un utilisateur, une action, un code..."
            className="w-full pl-10 pr-4 py-2 border rounded-md focus:ring-1 focus:ring-edc-blue outline-none text-sm"
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="flex items-center gap-2">
          <Calendar className="text-gray-400 shrink-0" size={18} aria-hidden="true" />
          <label className="sr-only" htmlFor="log-from">Du</label>
          <input id="log-from" type="date" title="Du" max={dateTo || undefined}
            className="w-full md:w-40 px-2 py-2 border rounded-md text-sm" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
          <span className="text-gray-400 text-sm">au</span>
          <label className="sr-only" htmlFor="log-to">Au</label>
          <input id="log-to" type="date" title="Au" min={dateFrom || undefined}
            className="w-full md:w-40 px-2 py-2 border rounded-md text-sm" value={dateTo} onChange={e => setDateTo(e.target.value)} />
        </div>
        {(search || periodActive) && (
          <button onClick={reset} className="p-2 text-red-500 hover:bg-red-50 rounded-md self-start md:self-auto" title="Réinitialiser">
            <RotateCcw size={18} />
          </button>
        )}
      </div>

      <p className="text-xs text-gray-500 px-1">
        {badRange ? <span className="text-red-600">La date de début est après la date de fin.</span> : <>
          {filteredLogs.length} action(s) affichée(s){search && ` sur ${baseLogs.length} chargée(s)`}
          {periodActive ? ' pour la période choisie' : ', de la plus récente à la plus ancienne'}.
          {hasMore && ' Cliquez sur « Charger plus » pour remonter plus loin.'}
        </>}
      </p>

      {/* Tableau */}
      <div className="bg-white rounded shadow overflow-hidden overflow-x-auto">
        <table className="w-full text-sm min-w-[600px]">
          <thead className="bg-gray-100">
            <tr>
              <th className="p-3 text-left">Date</th>
              <th className="p-3 text-left">Utilisateur</th>
              <th className="p-3 text-left">Action</th>
              <th className="p-3 text-left">Cible</th>
              <th className="p-3 text-left">Détails</th>
            </tr>
          </thead>
          <tbody>
            {filteredLogs.length === 0 ? (
              <tr><td colSpan={5} className="p-8 text-center text-gray-500">
                {loading ? 'Chargement...' : 'Aucun historique trouvé.'}
              </td></tr>
            ) : (
              filteredLogs.map((log, index) => (
                <tr key={log.id || index} className="border-t hover:bg-gray-50">
                  <td className="p-3 whitespace-nowrap text-gray-600 font-mono text-xs">
                    {log.timestamp ? <>
                      {new Date(log.timestamp).toLocaleDateString('fr-FR')} <span className="text-gray-400">{new Date(log.timestamp).toLocaleTimeString('fr-FR')}</span>
                    </> : '-'}
                  </td>
                  <td className="p-3 font-medium text-gray-800">{log.userEmail}</td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                      log.action === 'UPDATE' ? 'bg-orange-100 text-orange-800' :
                      log.action === 'DELETE' ? 'bg-red-100 text-red-800' : 'bg-blue-100 text-blue-800'}`}>
                      {log.action}
                    </span>
                  </td>
                  <td className="p-3 font-mono text-gray-600">{log.targetCode || '-'}</td>
                  <td className="p-3 max-w-xs truncate" title={log.description}>
                    {log.description}
                    {log.changes && (
                      <div className="text-xs text-gray-500 mt-1">
                        {log.changes.map((c, i) => <div key={i}>{c.field}: {String(c.before)} &rarr; {String(c.after)}</div>)}
                      </div>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {hasMore && !badRange && (
        <div className="flex justify-center">
          <button onClick={loadMore} disabled={loading}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded shadow-sm text-sm font-semibold text-edc-blue hover:bg-gray-50 disabled:opacity-60">
            {loading ? <Loader2 size={16} className="animate-spin" /> : <ChevronDown size={16} />} Charger plus
          </button>
        </div>
      )}
    </div>
  );
};

export default LogsTab;
