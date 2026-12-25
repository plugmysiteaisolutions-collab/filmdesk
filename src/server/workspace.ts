import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PLUGMYSITE } from '../core/plugmysite.ts';
import { openStudio } from './open.ts';

/** npm run workspace -- add "Business name"   |   npm run workspace -- list */
process.env.STUDIO_RENDER = 'off';
const [command, name] = process.argv.slice(2), { store, studio } = openStudio();
if (command === 'add' && name) { const ws = store.createWorkspace(name);
  // The company's own workspace starts with its real profile and logo.
  if (name.toLowerCase() === 'plugmysite') studio.saveBrand(ws, { ...PLUGMYSITE, logo: studio.addAsset(ws, 'PlugMySite logo.png', readFileSync(resolve(import.meta.dirname, '../../brand/plugmysite.png'))).id });
  console.log(`${name}\nAccess key (shown once): ${store.createKey(ws, 'Owner').key}`); }
else if (command === 'list') for (const w of store.workspaces()) console.log(w.id, w.name);
else { console.error('Use: add "Business name", or list'); process.exitCode = 1; }
