import React, { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { UserPlus, X, DoorOpen } from 'lucide-react';
import { useEmployees, saveEmployee } from '../../services/employeeService';
import { searchEmployees, exactEmployee } from '../../utils/staff';
import { User } from '../../types';
import { useToast } from '../../hooks/useToast';

interface HolderSelectProps {
  value: string;
  onChange: (value: string) => void;
  user: User;
  readOnly?: boolean;
  id?: string;
}

/**
 * Champ Detenteur : suggestions du referentiel du personnel pendant la saisie.
 * - un agent se choisit dans la liste (pas de nom de personne saisi librement) ;
 * - quand le bien n'a pas de detenteur, on saisit librement un numero de porte ou un lieu ;
 * - l'administrateur peut ajouter un nouvel agent au personnel.
 */
const HolderSelect: React.FC<HolderSelectProps> = ({ value, onChange, user, readOnly, id }) => {
  const toast = useToast();
  const { employees } = useEmployees();
  const isAdmin = user.permissions.isAdmin;
  const [text, setText] = useState(value || '');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [adding, setAdding] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const [pos, setPos] = useState<{ left: number; width: number; top?: number; bottom?: number; maxH: number } | null>(null);

  // Referentiel vide (pas encore importe) : on ne bloque pas la saisie
  const noReferential = employees.length === 0;

  useEffect(() => { setText(value || ''); }, [value]);

  const results = useMemo(() => searchEmployees(employees, text), [employees, text]);
  const typedIsKnown = Boolean(exactEmployee(employees, text));
  const typed = text.trim();
  const canFree = typed.length > 0 && !typedIsKnown;               // porte ou lieu
  const canAdd = isAdmin && typed.length >= 3 && !typedIsKnown && !/^\d/.test(typed);
  const freeIdx = results.length;                                  // position de l'option porte / lieu
  const addIdx = results.length + (canFree ? 1 : 0);
  const optionCount = addIdx + (canAdd ? 1 : 0);
  const valueIsPlace = Boolean(value) && !noReferential && !exactEmployee(employees, value);

  useEffect(() => { setActive(0); }, [text]);

  useLayoutEffect(() => {
    if (!open) { setPos(null); return; }
    const update = () => {
      const r = inputRef.current?.getBoundingClientRect();
      if (!r) return;
      const m = 8, below = window.innerHeight - r.bottom - m, above = r.top - m;
      const width = Math.max(r.width, 280), left = Math.min(r.left, window.innerWidth - width - m);
      if (below < 220 && above > below) setPos({ left, width, bottom: window.innerHeight - r.top + 4, maxH: Math.min(300, above - 4) });
      else setPos({ left, width, top: r.bottom + 4, maxH: Math.min(300, below - 4) });
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => { window.removeEventListener('resize', update); window.removeEventListener('scroll', update, true); };
  }, [open]);

  const choose = (name: string) => { onChange(name); setText(name); setOpen(false); };
  const chooseFree = () => choose(typed.replace(/\s+/g, ' '));

  const addNew = async () => {
    const name = text.trim();
    setAdding(true);
    try {
      const e = await saveEmployee({ name }, user);
      toast.success(`« ${e.name} » ajouté au personnel.`);
      choose(e.name);
    } catch (err) {
      console.error(err);
      toast.error("Impossible d'ajouter cet agent.");
    } finally {
      setAdding(false);
    }
  };

  // En quittant le champ sans choisir : on revient a la valeur retenue
  const onBlur = (e: React.FocusEvent) => {
    if (panelRef.current?.contains(e.relatedTarget as Node)) return;
    setOpen(false);
    if (noReferential) { if (text !== value) onChange(text); return; }
    if (text.trim() === '') { if (value) onChange(''); return; }
    const exact = exactEmployee(employees, text);
    if (exact) { if (exact.name !== value) onChange(exact.name); setText(exact.name); return; }
    if (text === value) return;
    // Aucun agent ne correspond : c'est un numero de porte ou un lieu, saisie libre acceptee
    if (!results.length) { chooseFree(); return; }
    setText(value || '');
    toast.warning("Choisissez un agent dans la liste, ou l'option « Porte / lieu ».");
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open && (e.key === 'ArrowDown' || e.key === 'Enter')) { setOpen(true); return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(a => Math.min(a + 1, optionCount - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a => Math.max(a - 1, 0)); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      if (active < results.length) { if (results[active]) choose(results[active].name); }
      else if (active === freeIdx && canFree) chooseFree();
      else if (active === addIdx && canAdd) addNew();
      else if (!results.length && canFree) chooseFree();
    } else if (e.key === 'Escape') { setOpen(false); setText(value || ''); }
  };

  if (readOnly) {
    return <input id={id} readOnly value={value} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 bg-gray-100 text-gray-500" />;
  }

  return (
    <div className="relative">
      <div className="relative">
        <input ref={inputRef} id={id} type="text" value={text} autoComplete="off"
          placeholder={noReferential ? 'Nom, numéro de porte ou lieu' : 'Tapez un nom, un numéro de porte ou un lieu...'}
          role="combobox" aria-expanded={open} aria-controls={listId} aria-autocomplete="list"
          onChange={e => { setText(e.target.value); setOpen(!noReferential && e.target.value.trim().length > 0); }}
          onFocus={() => { if (!noReferential && text.trim() && text !== value) setOpen(true); }}
          onBlur={onBlur} onKeyDown={onKeyDown}
          className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 pr-8 bg-white" />
        {value && (
          <button type="button" aria-label="Effacer le détenteur" onClick={() => { onChange(''); setText(''); inputRef.current?.focus(); }}
            className="absolute right-2 top-1/2 -translate-y-1/2 mt-0.5 text-gray-400 hover:text-red-500"><X size={14} /></button>
        )}
      </div>

      {valueIsPlace && (
        <p className="mt-1 text-xs text-gray-500 flex items-center gap-1">
          <DoorOpen size={12} /> Porte ou lieu (pas un agent du personnel).
        </p>
      )}
      {noReferential && (
        <p className="mt-1 text-xs text-gray-500">Le référentiel du personnel n'est pas encore importé (Paramètre → Personnel).</p>
      )}

      {open && pos && createPortal(
        <div ref={panelRef} tabIndex={-1}
          style={{ position: 'fixed', left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom, zIndex: 10000 }}
          className="bg-white border border-gray-300 rounded-md shadow-lg">
          <ul id={listId} role="listbox" style={{ maxHeight: Math.max(120, pos.maxH) }} className="overflow-y-auto py-1 text-sm">
            {results.map((e, i) => (
              <li key={e.id} role="option" aria-selected={e.name === value}
                onMouseEnter={() => setActive(i)} onMouseDown={ev => { ev.preventDefault(); choose(e.name); }}
                className={`cursor-pointer px-3 py-1.5 ${i === active ? 'bg-blue-50' : ''}`}>
                <span className="block text-gray-800">{e.name}</span>
                {e.unit && <span className="block text-[11px] text-gray-500 truncate">{e.unit}</span>}
              </li>
            ))}
            {canFree && (
              <li role="option" aria-selected={false}
                onMouseEnter={() => setActive(freeIdx)} onMouseDown={ev => { ev.preventDefault(); chooseFree(); }}
                className={`cursor-pointer px-3 py-2 ${results.length ? 'border-t' : ''} text-gray-700 flex items-center gap-2 ${active === freeIdx ? 'bg-blue-50' : ''}`}>
                <DoorOpen size={14} className="text-gray-500" />
                <span>Porte / lieu : <strong>« {typed} »</strong></span>
              </li>
            )}
            {canAdd && (
              <li role="option" aria-selected={false}
                onMouseEnter={() => setActive(addIdx)} onMouseDown={ev => { ev.preventDefault(); if (!adding) addNew(); }}
                className={`cursor-pointer px-3 py-2 border-t text-edc-blue flex items-center gap-2 ${active === addIdx ? 'bg-blue-50' : ''}`}>
                <UserPlus size={14} /> {adding ? 'Ajout en cours...' : <>Ajouter « {text.trim()} » au personnel</>}
              </li>
            )}
          </ul>
        </div>,
        document.body
      )}
    </div>
  );
};

export default HolderSelect;
