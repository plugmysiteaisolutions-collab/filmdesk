import { type ButtonHTMLAttributes, cloneElement, type ReactElement, type ReactNode, useEffect, useId, useRef } from 'react';
import { studioName } from './api.ts';

export function Button({ kind = 'plain', busy, children, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { kind?: 'main' | 'plain' | 'quiet' | 'danger'; busy?: boolean }) {
  return <button type="button" {...p} className={`btn ${kind} ${p.className ?? ''}`} aria-busy={busy || undefined} disabled={p.disabled || busy}>{children}</button>;
}
export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactElement<{ id?: string; 'aria-describedby'?: string }> }) {
  const id = useId();
  return <div className="field"><label htmlFor={id}>{label}</label>{cloneElement(children, { id, ...(hint ? { 'aria-describedby': `${id}h` } : {}) })}{hint && <small id={`${id}h`}>{hint}</small>}</div>;
}
export const Problem = ({ children }: { children?: ReactNode }) => (children ? <p className="problem" role="alert">{children}</p> : null);
export const Waiting = ({ error }: { error?: string }) => (error ? <Problem>{error}</Problem> : <p className="wait" role="status">Loading</p>);
/** *Stars* mark the words that get the accent lettering. */
export const Starred = ({ text }: { text: string }) => <>{text.split('*').map((t, i) => (i % 2 ? <em key={i}>{t}</em> : t))}</>;
/** `side` is a picture next to the title, and `under` sits right below it. Both are for the pages people start from. */
export function Page({ title, lead, action, side, under, children }: { title: string; lead?: ReactNode; action?: ReactNode; side?: ReactNode; under?: ReactNode; children?: ReactNode }) {
  useEffect(() => { document.title = `${title.replaceAll('*', '')} | ${studioName()}`; }, [title]);
  return <main id="main" className="page"><header className={`head${side ? ' lead-in' : ''}`}><div><h1><Starred text={title} /></h1>{lead && <p>{lead}</p>}{under}</div>{side}{action && <div className="acts">{action}</div>}</header>{children}</main>;
}
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return <dialog ref={ref} onClose={onClose} aria-label={title}><div className="dhead"><h2>{title}</h2><button type="button" className="btn quiet" onClick={() => ref.current?.close()}>Close</button></div>{children}</dialog>;
}
export function Pick<T extends string>({ label, options, value, onChange }: { label: string; options: { id: T; name: string }[]; value: T; onChange: (v: T) => void }) {
  const name = useId();
  return <fieldset className="chips"><legend>{label}</legend>{options.map((o) => <label key={o.id}><input type="radio" name={name} checked={o.id === value} onChange={() => onChange(o.id)} /><span>{o.name}</span></label>)}</fieldset>;
}
export function PickMany({ label, options, value, onChange }: { label: string; options: { id: string; name: string; note?: string }[]; value: string[]; onChange: (v: string[]) => void }) {
  return <fieldset className="chips"><legend>{label}</legend>{options.map((o) => <label key={o.id} title={o.note}><input type="checkbox" checked={value.includes(o.id)} onChange={(e) => onChange(e.target.checked ? [...value, o.id] : value.filter((x) => x !== o.id))} /><span>{o.name}</span></label>)}</fieldset>;
}
export async function copy(text: string, el: HTMLButtonElement) { const was = el.textContent; try { await navigator.clipboard.writeText(text); el.textContent = 'Copied'; } catch { el.textContent = 'Select and copy it'; } setTimeout(() => { el.textContent = was; }, 1600); }
