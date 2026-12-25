import { serve } from '@hono/node-server';
import { api } from './api.ts';
import { openStudio } from './open.ts';

const { studio, store, port } = openStudio();
if (!store.workspaces().length) {
  const { key } = store.createKey(store.createWorkspace('My business'), 'Owner');
  console.log(`\nWelcome to Plug Studio. This is your access key. It is shown only once, so save it now:\n\n  ${key}\n`);
}
serve({ fetch: api(studio).fetch, port, hostname: process.env.HOST || '127.0.0.1' }, () => console.log(`Plug Studio is running at ${studio.publicUrl}`));
