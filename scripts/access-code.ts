import { makeCode } from '../src/site/access.ts';

/** `npm run code -- 31` prints a code that gives 31 days. ACCESS_SECRET must be the same one the site has. */
console.log(makeCode(Number(process.argv[2] || 31), process.env.ACCESS_SECRET ?? ''));
