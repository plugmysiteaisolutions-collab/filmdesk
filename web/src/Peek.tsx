import type { ReactNode } from 'react';
import { backend } from './api.ts';
import { Quiet } from './Filmed.tsx';

/** A finished ad from the collection, playing without sound. */
export const Reel = ({ at }: { at: string }) => <Quiet src={`/films/light/${at}.mp4`} poster={`/films/light/${at}.webp`} now />;
/** Three of them next to each other, for a wide place. */
export const Reels = ({ at }: { at: string[] }) => <span className="reels">{at.map((x) => <Reel key={x} at={x} />)}</span>;
/** What an empty page will hold once something is in it. Only the public studio has the films. */
export const Peek = ({ films }: { films: [string, string, string] }) => (backend.live ? <div className="peek" aria-hidden="true">{films.map((x) => <span key={x}><Reel at={x} /></span>)}</div> : null);
/** One way to start: a picture, a name and what you get. */
export const Way = ({ to, name, text, small, look, wide }: { to: string; name: string; text: ReactNode; small?: string; look: ReactNode; wide?: boolean }) =>
  <li className={wide ? 'wide' : undefined}><a href={to}><i aria-hidden="true">{look}</i><div><b>{name}</b><span>{text}</span>{small && <small>{small}</small>}</div></a></li>;
