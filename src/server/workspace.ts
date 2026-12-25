import { openStudio } from './open.ts';

/** npm run workspace -- add "Business name"   |   npm run workspace -- list */
process.env.STUDIO_RENDER = 'off';
const [command, name] = process.argv.slice(2), { store } = openStudio();
if (command === 'add' && name) { const ws = store.createWorkspace(name); console.log(`${name}\nAccess key (shown once): ${store.createKey(ws, 'Owner').key}`); }
else if (command === 'list') for (const w of store.workspaces()) console.log(w.id, w.name);
else { console.error('Use: add "Business name", or list'); process.exitCode = 1; }
