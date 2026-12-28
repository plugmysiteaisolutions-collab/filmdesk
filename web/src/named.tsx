import { type ReactNode, useMemo, useState } from 'react';
import { Brand as Business } from '../../src/core/schema.ts';
import { type Brand, call, useData } from './api.ts';
import { Field } from './ui.tsx';

/**
 * Lets someone use a page before we know their business. The name is asked for once, next to the button that makes
 * something, and saved only then.
 */
export function useNamed(hint = 'It goes on the last card.'): { brand: Brand | undefined; own: Brand | null | undefined; error: string; naming: ReactNode; ready: () => Promise<void> } {
  const { data: own, error, set } = useData<Brand | null>('/brand'), [typed, setTyped] = useState('');
  const brand = useMemo(() => (own === undefined ? undefined : own ?? Business.parse({ name: typed.trim() || 'Your business' })), [own, typed]);
  const naming = own === null ? <Field label="Your business name" hint={hint}><input maxLength={80} value={typed} onChange={(e) => setTyped(e.target.value)} /></Field> : null;
  const ready = async () => { if (own) return; if (!typed.trim()) throw new Error('Type your business name first.'); const saved = await call<Brand>('/brand', 'PUT', brand); set(saved); };
  return { brand, own, error, naming, ready };
}
