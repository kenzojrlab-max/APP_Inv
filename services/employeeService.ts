import { useSyncExternalStore } from 'react';
import { collection, doc, onSnapshot, setDoc, deleteDoc, writeBatch } from 'firebase/firestore';
import { db } from '../firebase';
import { Employee, User } from '../types';
import { addLog } from './logService';
import { getUserDisplayName } from '../utils/formatters';

/**
 * Referentiel du personnel (collection Firestore "employees").
 * Lecture : tout utilisateur connecte. Ecriture : administrateurs (regles Firestore).
 * Un seul abonnement temps reel partage par tous les composants (useEmployees).
 */
let cache: Employee[] = [];
let loaded = false;
let unsubscribe: (() => void) | null = null;
const listeners = new Set<() => void>();

function start() {
  if (unsubscribe) return;
  unsubscribe = onSnapshot(
    collection(db, 'employees'),
    snap => {
      cache = snap.docs.map(d => ({ ...(d.data() as Employee), id: d.id }))
        .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
      loaded = true;
      listeners.forEach(l => l());
    },
    err => { console.error('Erreur chargement du personnel:', err); loaded = true; listeners.forEach(l => l()); }
  );
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  start();
  return () => {
    listeners.delete(listener);
    if (!listeners.size && unsubscribe) { unsubscribe(); unsubscribe = null; }
  };
}

/** Liste du personnel, mise a jour en temps reel. */
export function useEmployees(): { employees: Employee[]; loaded: boolean } {
  const employees = useSyncExternalStore(subscribe, () => cache);
  return { employees, loaded };
}

export { formatEmployeeName } from '../utils/staffImport';

const idFor = (e: Omit<Employee, 'id'>) =>
  e.matricule ? `m_${String(e.matricule).replace(/[^A-Za-z0-9_-]/g, '')}` : doc(collection(db, 'employees')).id;

export async function saveEmployee(e: Omit<Employee, 'id'> & { id?: string }, user: User): Promise<Employee> {
  const id = e.id || idFor(e);
  const data: Record<string, unknown> = { name: e.name.trim(), createdAt: e.createdAt || Date.now() };
  if (e.matricule) data.matricule = String(e.matricule).trim();
  if (e.unit) data.unit = e.unit;
  if (e.site) data.site = e.site;
  await setDoc(doc(db, 'employees', id), data);
  await addLog(user, e.id ? 'UPDATE' : 'CREATE', `Personnel : ${e.id ? 'modification' : 'ajout'} de "${data.name}" par ${getUserDisplayName(user)}`, 'PERSONNEL');
  return { ...(data as Omit<Employee, 'id'>), id } as Employee;
}

export async function deleteEmployee(e: Employee, user: User): Promise<void> {
  await deleteDoc(doc(db, 'employees', e.id));
  await addLog(user, 'DELETE', `Personnel : suppression de "${e.name}" par ${getUserDisplayName(user)}`, 'PERSONNEL');
}

/** Import en masse (fichier RH). Les agents deja presents (meme matricule) sont mis a jour. */
export async function importEmployees(list: Omit<Employee, 'id'>[], user: User): Promise<number> {
  const BATCH = 450;
  const now = Date.now();
  for (let i = 0; i < list.length; i += BATCH) {
    const batch = writeBatch(db);
    list.slice(i, i + BATCH).forEach(e => {
      const data: Record<string, unknown> = { name: e.name, createdAt: now };
      if (e.matricule) data.matricule = String(e.matricule);
      if (e.unit) data.unit = e.unit;
      if (e.site) data.site = e.site;
      batch.set(doc(db, 'employees', idFor(e)), data, { merge: true });
    });
    await batch.commit();
  }
  await addLog(user, 'CONFIG', `Import du personnel : ${list.length} agents par ${getUserDisplayName(user)}`, 'PERSONNEL');
  return list.length;
}

// Tests locaux uniquement (jamais en production) : injecter une liste sans Firestore
if (import.meta.env.DEV && typeof window !== 'undefined') {
  (window as unknown as Record<string, unknown>).__setEmployeesForTest = (list: Employee[]) => {
    cache = list; loaded = true; listeners.forEach(l => l());
  };
}
