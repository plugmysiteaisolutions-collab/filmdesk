import { writeFileSync } from 'node:fs';
import { createServer } from 'node:http';

/** Stands in for the website while an app is tried on a simulated phone. No account is needed, and each step the app reports is printed. */
const steps: object[] = [], out = process.env.OUT ?? 'steps.json';
createServer((req, res) => {
  res.setHeader('access-control-allow-origin', '*'); res.setHeader('access-control-allow-headers', 'content-type');
  if (req.method === 'OPTIONS') { res.statusCode = 204; return res.end(); }
  if (req.url === '/api/plan') { res.setHeader('content-type', 'application/json'); return res.end(JSON.stringify({ price: '', payUrl: '', signin: '' })); }
  if (req.url === '/report') { let s = ''; req.on('data', (d) => { s += d; }); return req.on('end', () => { console.log(s); steps.push(JSON.parse(s)); writeFileSync(out, JSON.stringify(steps, null, 1)); res.end(); }); }
  res.statusCode = 404; res.setHeader('content-type', 'application/json'); res.end('{"error":"There is nothing here."}');
}).listen(4330, () => console.log('Waiting on 4330'));
