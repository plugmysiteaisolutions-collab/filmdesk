import { useEffect, useState } from 'react';
import { type Offer, offer } from './trial.ts';
import { Button } from './ui.tsx';

/** One line for a website address and one press. Start and Website to ad share it. */
export function SiteAsk({ first, busy, onGo, onType }: { first: string; busy?: boolean; onGo: (url: string) => void; onType?: (url: string) => void }) {
  const [url, setUrl] = useState(first.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')), [ad, setAd] = useState<Offer['ad']>(); useEffect(() => { void offer().then((o) => setAd(o.ad)); }, []);
  return <div className="start-ask"><form onSubmit={(e) => { e.preventDefault(); onGo(url.trim()); }}><input aria-label="Your website" required value={url} maxLength={500} placeholder="yourbusiness.com" inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} onChange={(e) => { setUrl(e.target.value); onType?.(e.target.value); }} /><Button kind="main" type="submit" busy={busy}>{busy ? 'Reading' : 'Make my ad'}</Button></form>
    <p className="dim">We write a first ad from your website.{ad ? ` Watching it is free. ${ad.url ? 'Keep it' : 'We finish it for you'} for ${ad.price}, paid once.` : ' You check everything before it is made.'}</p></div>;
}
