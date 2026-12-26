import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { EVERY_SIZE } from '../core/blueprint.ts';
import { PLUGMYSITE, PLUGMYSITE_STORIES } from '../core/plugmysite.ts';
import { Film } from '../core/schema.ts';
import { randomUUID } from 'node:crypto';
import { openStudio } from './open.ts';

/** npm run workspace -- add "Business name"   |   npm run workspace -- list */
process.env.STUDIO_RENDER = 'off';
const [command, name] = process.argv.slice(2), { store, studio } = openStudio();
if (command === 'add' && name) { const ws = store.createWorkspace(name);
  // The company's own workspace starts with its real profile, logo, screens and the approved film as a blueprint.
  const file = (name: string, path: string) => studio.addAsset(ws, name, readFileSync(resolve(import.meta.dirname, '../../brand', path))).id;
  if (name.toLowerCase() === 'plugmysite') studio.saveBrand(ws, { ...PLUGMYSITE, logo: file('PlugMySite logo.png', 'plugmysite.png'), screens: { site: file('Sample website.png', 'website-sample.png'), app: file('Dashboard with sample data.png', 'dashboard.png'), note: 'Real product, shown with sample data' } }), studio.autopilot.importBlueprint(ws, EVERY_SIZE), PLUGMYSITE_STORIES.forEach((x) => store.put(ws, 'film', randomUUID(), Film.parse(x)));
  console.log(`${name}\nAccess key (shown once): ${store.createKey(ws, 'Owner').key}`); }
else if (command === 'list') for (const w of store.workspaces()) console.log(w.id, w.name);
else { console.error('Use: add "Business name", or list'); process.exitCode = 1; }
