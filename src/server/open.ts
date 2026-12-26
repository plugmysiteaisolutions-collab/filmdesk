import { resolve } from 'node:path';
import { Queue } from '../render/queue.ts';
import { Store } from './db.ts';
import { Studio } from './service.ts';

export function openStudio() {
  const port = Number(process.env.PORT || 4310), store = new Store(resolve(process.env.STUDIO_DATA || 'data'));
  const studio = new Studio(store, (process.env.PUBLIC_URL || `http://localhost:${port}`).replace(/\/$/, ''), process.env.SHOP_URL?.replace(/\/$/, '') || undefined);
  if (process.env.STUDIO_RENDER !== 'off') studio.renderer = new Queue(studio);
  return { studio, store, port };
}
