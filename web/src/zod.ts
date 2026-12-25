import { config } from 'zod';

// Loaded before any schema. Keeps zod from generating code, which the page's security policy blocks.
config({ jitless: true });
