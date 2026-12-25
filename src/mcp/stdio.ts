import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { openStudio } from '../server/open.ts';
import { mcpServer } from './tools.ts';

const { studio, store } = openStudio();
const ws = process.env.STUDIO_KEY ? store.byKey(process.env.STUDIO_KEY) : store.workspaces().length === 1 ? store.workspaces()[0]!.id : undefined;
if (!ws) { console.error('Set STUDIO_KEY to the access key of the workspace to use.'); process.exit(1); }
await mcpServer(studio, ws).connect(new StdioServerTransport());
