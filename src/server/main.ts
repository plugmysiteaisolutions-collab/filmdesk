import { serve } from '@hono/node-server';
import { api, customerSite } from './api.ts';
import { join, resolve } from 'node:path';
import { openStudio } from './open.ts';
import { Personal } from './personal.ts';

const { studio, store, port } = openStudio();
if (!store.workspaces().length) {
  const { key } = store.createKey(store.createWorkspace('My business'), 'Owner');
  console.log(`\nWelcome to Plug Studio. This is your access key. It is shown only once, so save it now:\n\n  ${key}\n`);
}
studio.autopilot.begin();
let closing = false;
for (const s of ['SIGINT', 'SIGTERM'] as const) process.on(s, () => { if (closing) process.exit(1); closing = true; studio.autopilot.end(); personal?.close(); void (studio.renderer?.close() ?? Promise.resolve()).finally(() => process.exit(0)); });
// Off unless asked for: set PERSONAL=1 on your own computer. The steps live in data/personal/pipelines.json.
const personal = process.env.PERSONAL === '1' ? new Personal(join(resolve(process.env.STUDIO_DATA || 'data'), 'personal')) : undefined;
const app = api(studio, undefined, personal);
serve({ fetch: app.fetch, port, hostname: process.env.HOST || '127.0.0.1' }, () => console.log(`Plug Studio is running at ${studio.publicUrl}`));
// A second door for customers. Point a public tunnel at this port, never at the studio's own port.
const door = Number(process.env.SHOP_PORT || 0); if (door) serve({ fetch: customerSite(app).fetch, port: door, hostname: '127.0.0.1' }, () => console.log(`The customer site alone is at http://localhost:${door}`));
