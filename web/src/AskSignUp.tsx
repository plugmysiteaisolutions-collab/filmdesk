import { useEffect, useRef } from 'react';
import { ASK } from './trial.ts';
import { Button } from './ui.tsx';

/** Asked at the moment someone wants to keep a video, never before. Everything they made is waiting when they come back. */
export function AskSignUp() {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => { const show = () => { if (!box.current?.open) box.current?.showModal(); }; addEventListener(ASK, show); return () => removeEventListener(ASK, show); }, []);
  const remember = () => { try { sessionStorage.setItem('back', location.hash); } catch { /* They land on the start page instead. */ } };
  return <dialog ref={box} className="ask-signup" aria-labelledby="ask-signup"><h2 id="ask-signup">Sign up free to make your video</h2>
    <p>Your work is saved in this browser and opens again when you come back. You get seven free days of videos.</p>
    <div className="acts"><a className="btn main" href="https://plugmysite.com/filmdesk" onClick={remember}>Sign in or create account</a><Button onClick={() => box.current?.close()}>Keep looking around</Button></div>
    <p className="dim" style={{ marginTop: 14 }}>Bought a video or the Business pack? <a href="/studio?paid#bought">Get in with the email you paid with</a></p></dialog>;
}
