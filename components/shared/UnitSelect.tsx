import React, { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Search, X, AlertTriangle } from 'lucide-react';
import { searchUnits, officialUnit, UnitOption } from '../../utils/orgUnits';

interface UnitSelectProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  id?: string;
  placeholder?: string;
}

/** Liste deroulante des unites officielles (directions / sous-directions) avec recherche intelligente. */
const UnitSelect: React.FC<UnitSelectProps> = ({ value, onChange, disabled, id, placeholder = 'Sélectionner une unité...' }) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  // Position du panneau : rendu dans <body> pour ne pas etre coupe par le modal qui defile
  const [pos, setPos] = useState<{ left: number; width: number; top?: number; bottom?: number; listMax: number } | null>(null);
  const listId = useId();

  const results = useMemo(() => searchUnits(query), [query]);
  const isOfficial = !value || Boolean(officialUnit(value));

  // Regroupement par direction, dans l'ordre des resultats
  const grouped = useMemo(() => {
    const map = new Map<string, UnitOption[]>();
    results.forEach(o => { if (!map.has(o.direction)) map.set(o.direction, []); map.get(o.direction)!.push(o); });
    return [...map.entries()];
  }, [results]);
  const flat = useMemo(() => grouped.flatMap(([, opts]) => opts), [grouped]);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!rootRef.current?.contains(t) && !panelRef.current?.contains(t)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  // Calcule la place disponible et ouvre vers le haut si le bas manque de place
  useLayoutEffect(() => {
    if (!open) { setPos(null); return; }
    const update = () => {
      const r = buttonRef.current?.getBoundingClientRect();
      if (!r) return;
      const margin = 8, header = 52;
      const below = window.innerHeight - r.bottom - margin;
      const above = r.top - margin;
      const width = Math.max(r.width, 280);
      const left = Math.min(r.left, window.innerWidth - width - margin);
      if (below < 260 && above > below) {
        setPos({ left, width, bottom: window.innerHeight - r.top + 4, listMax: Math.min(320, above - header - 4) });
      } else {
        setPos({ left, width, top: r.bottom + 4, listMax: Math.min(320, below - header - 4) });
      }
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => { window.removeEventListener('resize', update); window.removeEventListener('scroll', update, true); };
  }, [open]);

  useEffect(() => { setActive(0); }, [query]);
  useEffect(() => { if (open && pos) inputRef.current?.focus({ preventScroll: true }); }, [open, pos !== null]);
  useEffect(() => {
    // Fait defiler uniquement la liste (scrollIntoView ferait aussi defiler le modal)
    const list = listRef.current;
    const item = list?.querySelector<HTMLElement>(`[data-idx="${active}"]`);
    if (!list || !item) return;
    const top = item.offsetTop, bottom = top + item.offsetHeight;
    if (top < list.scrollTop) list.scrollTop = top;
    else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
  }, [active]);

  const choose = (v: string) => { onChange(v); setOpen(false); setQuery(''); };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(a => Math.min(a + 1, flat.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a => Math.max(a - 1, 0)); }
    else if (e.key === 'Enter') { e.preventDefault(); if (flat[active]) choose(flat[active].value); }
    else if (e.key === 'Escape') { setOpen(false); }
  };

  let idx = -1;
  return (
    <div ref={rootRef} className="relative">
      <button ref={buttonRef} type="button" id={id} disabled={disabled} onClick={() => setOpen(o => !o)}
        aria-haspopup="listbox" aria-expanded={open}
        className="mt-1 w-full border border-gray-300 rounded-md shadow-sm p-2 bg-white text-left flex items-center gap-2 disabled:bg-gray-100 disabled:text-gray-500">
        <span className={`flex-1 truncate ${value ? 'text-gray-900' : 'text-gray-400'}`} title={value}>{value || placeholder}</span>
        {value && !disabled && (
          <span role="button" tabIndex={-1} aria-label="Effacer l'unité" onClick={e => { e.stopPropagation(); onChange(''); }}
            className="text-gray-400 hover:text-red-500"><X size={14} /></span>
        )}
        <ChevronDown size={16} className="text-gray-400 shrink-0" />
      </button>

      {!isOfficial && (
        <p className="mt-1 text-xs text-amber-700 flex items-center gap-1">
          <AlertTriangle size={12} /> Unité hors référentiel : choisissez l'unité officielle dans la liste.
        </p>
      )}

      {open && pos && createPortal(
        <div ref={panelRef} style={{ position: 'fixed', left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom, zIndex: 10000 }}
          className="bg-white border border-gray-300 rounded-md shadow-lg">
          <div className="p-2 border-b relative">
            <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
            <input ref={inputRef} value={query} onChange={e => setQuery(e.target.value)} onKeyDown={onKeyDown}
              placeholder="Rechercher (nom ou sigle : DAG, SDC...)" aria-controls={listId}
              className="w-full border rounded pl-7 pr-2 py-1.5 text-sm" />
          </div>
          <ul ref={listRef} id={listId} role="listbox" style={{ maxHeight: Math.max(120, pos.listMax) }} className="relative overflow-y-auto py-1 text-sm">
            {grouped.map(([direction, opts]) => (
              <li key={direction} role="presentation">
                <p className="px-3 pt-2 pb-1 text-[11px] font-bold uppercase tracking-wide text-gray-400">{direction}</p>
                <ul role="presentation">
                  {opts.map(o => {
                    idx++;
                    const i = idx;
                    const selected = o.value === value;
                    return (
                      <li key={o.value} role="option" aria-selected={selected} data-idx={i}
                        onMouseEnter={() => setActive(i)} onMouseDown={e => { e.preventDefault(); choose(o.value); }}
                        className={`cursor-pointer px-3 py-1.5 flex items-center justify-between gap-2 ${i === active ? 'bg-blue-50' : ''} ${selected ? 'font-semibold text-edc-blue' : 'text-gray-800'} ${o.isDirection ? '' : 'pl-6'}`}>
                        <span>{o.value}</span>
                        <span className="text-[10px] text-gray-400 font-mono shrink-0">{o.acronym}</span>
                      </li>
                    );
                  })}
                </ul>
              </li>
            ))}
            {!flat.length && <li className="px-3 py-3 text-gray-500 text-center">Aucune unité trouvée.</li>}
          </ul>
        </div>,
        document.body
      )}
    </div>
  );
};

export default UnitSelect;
