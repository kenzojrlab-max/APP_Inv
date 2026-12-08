import { doc, setDoc, collection, query, where, orderBy, limit, startAfter, getDocs, QueryConstraint } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { Log, User } from '../types';
import { getUserDisplayName } from '../utils/formatters';
import { withRetry } from '../utils/retry';

type LogAction = Log['action'];

interface LogChange {
  field: string;
  before: string | number | boolean | null;
  after: string | number | boolean | null;
}

export async function addLog(
  user: User | null,
  action: LogAction,
  description: string,
  targetCode?: string,
  changes?: LogChange[]
): Promise<void> {
  const safeUserId = user?.id || auth.currentUser?.uid || 'ID_INCONNU';
  const safeUserEmail = user?.email || auth.currentUser?.email || 'email_inconnu';
  const userName = getUserDisplayName(user);

  const safeChanges = changes
    ? changes.map(c => ({
        field: c.field ?? 'Inconnu',
        before: c.before === undefined ? null : c.before,
        after: c.after === undefined ? null : c.after,
      }))
    : null;

  const newLog: Record<string, unknown> = {
    id: Date.now().toString(),
    timestamp: Date.now(),
    userId: safeUserId,
    userEmail: safeUserEmail,
    userName,
    action,
    description,
    targetCode: targetCode ?? 'N/A',
  };
  if (safeChanges) newLog.changes = safeChanges;

  await withRetry(() => setDoc(doc(db, 'logs', newLog.id as string), newLog));
}

export const LOGS_PAGE_SIZE = 100;

/**
 * Charge une page de logs, du plus recent au plus ancien.
 * - before : timestamp du dernier log deja affiche (pour "Charger plus")
 * - from / to : bornes de periode en millisecondes (incluses)
 */
export async function fetchLogsPage(opts: { before?: number; from?: number; to?: number; pageSize?: number } = {}): Promise<{ logs: Log[]; hasMore: boolean }> {
  const size = opts.pageSize ?? LOGS_PAGE_SIZE;
  const constraints: QueryConstraint[] = [];
  if (opts.from !== undefined) constraints.push(where('timestamp', '>=', opts.from));
  if (opts.to !== undefined) constraints.push(where('timestamp', '<=', opts.to));
  constraints.push(orderBy('timestamp', 'desc'));
  if (opts.before !== undefined) constraints.push(startAfter(opts.before));
  constraints.push(limit(size));
  const snap = await getDocs(query(collection(db, 'logs'), ...constraints));
  return {
    logs: snap.docs.map(d => ({ ...(d.data() as Log), id: d.id })),
    hasMore: snap.size === size,
  };
}
