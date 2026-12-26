import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';

/** Connects an assistant on this computer to the studio that is already running. It never opens the data itself, so two copies cannot make the same film. */
const root = resolve(import.meta.dirname, '../..'), file = resolve(root, process.env.STUDIO_DATA || 'data', 'owner-key.txt');
const key = process.env.STUDIO_KEY || (existsSync(file) ? readFileSync(file, 'utf8').trim() : '');
if (!key) { console.error('Set STUDIO_KEY to your access key.'); process.exit(1); }
const here = new StdioServerTransport(), studio = new StreamableHTTPClientTransport(new URL(process.env.STUDIO_URL || `http://127.0.0.1:${process.env.PORT || 4310}/mcp`), { requestInit: { headers: { authorization: `Bearer ${key}` } } });
studio.onmessage = (m) => void here.send(m);
here.onmessage = (m) => void studio.send(m).catch((e: Error) => {
  console.error(e.message); if (!('method' in m) || !('id' in m)) return;
  const off = !/40[13]|Sign in|access key/i.test(e.message); return here.send({ jsonrpc: '2.0', id: m.id, error: { code: -32000, message: off ? 'Plug Studio is not running. Open it on this computer, then try again.' : 'Plug Studio did not accept the access key.' } });
});
here.onclose = () => process.exit(0);
await studio.start(); await here.start();
