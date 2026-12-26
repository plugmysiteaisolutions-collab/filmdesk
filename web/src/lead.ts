/** Sends a request to the team. The site's own server passes it to the same inbox that plugmysite.com uses. */
export type Lead = { kind: string; name: string; email: string; phone?: string; company?: string; text: string; /** Left empty by people. Programs that fill in every field give themselves away. */ website?: string };
export async function sendLead(lead: Lead): Promise<string> {
  const r = await fetch('/api/lead', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(lead) }).catch(() => { throw new Error('We could not reach the site. Check your connection and try again.'); });
  const d = (await r.json().catch(() => ({}))) as { code?: string; error?: string }; if (!r.ok || !d.code) throw new Error(d.error ?? 'Your request did not go through. Please try again in a minute.'); return d.code;
}
