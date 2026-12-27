import { makeCode } from '../src/site/access.ts';
import { makeTicket } from '../src/site/ticket.ts';

/**
 * `npm run code -- 31` prints a code that gives 31 days. `npm run code -- ad` prints one for a single AI website ad.
 * ACCESS_SECRET must be the same one the site has.
 */
const secret = process.env.ACCESS_SECRET ?? '';
console.log(process.argv[2] === 'ad' ? makeTicket(secret) : makeCode(Number(process.argv[2] || 31), secret));
