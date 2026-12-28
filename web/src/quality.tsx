import { type ReactNode, useState } from 'react';
import { onPhone } from './Share.tsx';
import { Pick } from './ui.tsx';

export type Size = 'final' | '4k';
/** 4K unless this is a phone, where it takes long and fills the memory. Anyone can switch. */
export function useSize(): [Size, ReactNode] {
  const [size, set] = useState<Size>(() => (onPhone() ? 'final' : '4k'));
  return [size, <Pick key="size" label="Quality" options={[{ id: '4k', name: '4K' }, { id: 'final', name: '1080p, quicker' }]} value={size} onChange={set} />];
}
