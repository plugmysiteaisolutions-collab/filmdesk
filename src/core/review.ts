import { z } from 'zod';
import { Brand, Film } from './schema.ts';

/**
 * Work an agency sends to a client to look at. The link holds the work itself, so nothing is uploaded. The client's answer is a second
 * link, which they send back from their own email, and opening it writes the answer down.
 */
const line = (n: number) => z.string().trim().max(n);
export const Agency = z.object({ name: line(80).default(''), email: z.union([z.literal(''), z.email()]).default('') });
export type Agency = z.infer<typeof Agency>;
export const Review = z.object({ title: line(120).min(1), what: z.enum(['film', 'campaign']), item: line(80), sent: z.iso.date(), answer: z.enum(['', 'yes', 'change']).default(''), note: line(600).default(''), by: line(80).default(''), answered: z.union([z.literal(''), z.iso.date()]).default('') });
export type Review = z.infer<typeof Review>;
export const Asked = z.object({ client: line(60), id: line(60), title: line(120), from: Agency, items: z.array(z.object({ name: line(80), film: Film })).min(1).max(6), brand: Brand });
export type Asked = z.infer<typeof Asked>;
export const Answer = z.object({ client: line(60), id: line(60), title: line(120), answer: z.enum(['yes', 'change']), note: line(600).default(''), by: line(80).min(1, 'Add your name') }).refine((x) => x.answer === 'yes' || x.note, { message: 'Say what to change' });
export type Answer = z.infer<typeof Answer>;
/** The email the client sends back, ready to go. */
export const answerMail = (a: Answer, to: string, link: string) => { const said = a.answer === 'yes' ? `Approved: ${a.title}` : `Please change: ${a.title}`, body = `${said}\n${a.note ? `\n${a.note}\n` : ''}\n${a.by}\n\nOpen this to save the answer:\n${link}`; return { subject: said, body, href: `mailto:${encodeURIComponent(to).replace('%40', '@')}?subject=${encodeURIComponent(said)}&body=${encodeURIComponent(body)}` }; };
