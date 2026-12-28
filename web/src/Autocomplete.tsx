import { apart } from './local/whose.ts';
import { useEffect, useRef, useState } from 'react';
import { complete, type Kind, library } from '../../src/core/typing.ts';

type Box = HTMLInputElement | HTMLTextAreaElement;
const KEY = apart('filmdesk.typed');
/** What this person typed before. It stays in their browser. */
const past = (kind: Kind): string[] => { try { return (JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, string[]>)[kind] ?? []; } catch { return []; } };
function remember(kind: Kind, text: string) {
  const line = text.trim(); if (line.length < 4 || line.length > 160) return;
  try { const all = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, string[]>; all[kind] = [line, ...(all[kind] ?? []).filter((x) => x.toLowerCase() !== line.toLowerCase())].slice(0, 60); localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* Storage is off. */ }
}
/** The line the cursor is on, so lists typed one per line complete line by line. */
const current = (el: Box) => { const at = el.selectionStart ?? el.value.length, from = el.value.lastIndexOf('\n', at - 1) + 1, next = el.value.indexOf('\n', at); return { from, to: next < 0 ? el.value.length : next, text: el.value.slice(from, at) }; };

/** One list under whichever field marked `data-suggest` is being typed in. */
export function Autocomplete() {
  const [state, set] = useState<{ el: Box; list: string[]; on: number; top: number; left: number; width: number } | null>(null), now = useRef(state), typed = useRef(new WeakSet<Box>()), filling = useRef(false);
  now.current = state;
  const take = (x: string) => {
    const s = now.current; if (!s) return; const { from, to } = current(s.el), value = s.el.value.slice(0, from) + x + s.el.value.slice(to), max = s.el.maxLength > 0 ? s.el.maxLength : value.length;
    // Set it the way typing would, so the page hears about the change.
    filling.current = true; Object.getOwnPropertyDescriptor(Object.getPrototypeOf(s.el) as object, 'value')!.set!.call(s.el, value.slice(0, max)); s.el.dispatchEvent(new Event('input', { bubbles: true })); filling.current = false;
    remember(s.el.dataset.suggest as Kind, x); set(null); s.el.focus();
  };
  useEffect(() => {
    const field = (t: EventTarget | null) => ((t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement) && t.dataset.suggest ? t : null);
    const show = (el: Box) => {
      const kind = el.dataset.suggest as Kind, list = complete(current(el).text, past(kind), library()[kind]), r = el.getBoundingClientRect(), width = Math.max(r.width, Math.min(280, innerWidth - 24));
      set(list.length ? { el, list, on: -1, top: r.bottom + 4, left: Math.max(8, Math.min(r.left, innerWidth - width - 8)), width } : null);
    };
    const input = (e: Event) => { const el = field(e.target); if (el && !filling.current) { el.autocomplete = 'off'; typed.current.add(el); show(el); } };
    const leave = (e: FocusEvent) => { const el = field(e.target); if (!el) return; if (typed.current.has(el)) remember(el.dataset.suggest as Kind, current(el).text); set(null); };
    const key = (e: KeyboardEvent) => {
      const s = now.current; if (!s || e.target !== s.el) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const n = s.list.length; set({ ...s, on: e.key === 'ArrowDown' ? (s.on + 1) % n : (s.on <= 0 ? n : s.on) - 1 }); }
      else if ((e.key === 'Enter' || e.key === 'Tab') && s.on >= 0) { e.preventDefault(); take(s.list[s.on]!); }
      else if (e.key === 'Escape') { e.preventDefault(); set(null); }
      else if (e.key === 'Enter') set(null);
    };
    const away = () => set(null);
    document.addEventListener('input', input); document.addEventListener('focusout', leave); document.addEventListener('keydown', key, true); addEventListener('scroll', away, true); addEventListener('resize', away);
    return () => { document.removeEventListener('input', input); document.removeEventListener('focusout', leave); document.removeEventListener('keydown', key, true); removeEventListener('scroll', away, true); removeEventListener('resize', away); };
  }, []);
  if (!state) return null;
  return <ul className="typeahead" role="listbox" aria-label="Suggestions" style={{ top: state.top, left: state.left, width: state.width }}>{state.list.map((x, i) => <li key={x} role="option" aria-selected={i === state.on} onPointerDown={(e) => { e.preventDefault(); take(x); }}>{x}</li>)}</ul>;
}
