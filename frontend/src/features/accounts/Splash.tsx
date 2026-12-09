import './gate.css';
import { useEffect, useState } from 'react';

const SEEN_KEY = 'terpbites.splash-seen';
const DURATION_MS = 2600;

/** True once the intro has played in this browser tab, so it shows once per visit, not on every reload of a page. */
export function splashSeen() {
 try { return sessionStorage.getItem(SEEN_KEY) === '1'; } catch { return true; }
}

/** UMD-themed TerpBites intro. Plays once per visit; click or press any key to skip. */
export default function Splash({ onDone }: { onDone: () => void }) {
 const [leaving, setLeaving] = useState(false);

 useEffect(() => {
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const finish = () => setLeaving(true);
  const t = setTimeout(finish, reduced ? 600 : DURATION_MS);
  window.addEventListener('keydown', finish);
  return () => { clearTimeout(t); window.removeEventListener('keydown', finish); };
 }, []);

 useEffect(() => {
  if (!leaving) return;
  try { sessionStorage.setItem(SEEN_KEY, '1'); } catch { /* private mode: just skip remembering */ }
  const t = setTimeout(onDone, 450);
  return () => clearTimeout(t);
 }, [leaving, onDone]);

 return <div className={'tg-splash' + (leaving ? ' tg-splash-out' : '')} onClick={() => setLeaving(true)} role="status" aria-label="Loading TerpBites">
  <div className="tg-splash-flag" aria-hidden="true">
   <span className="tg-q tg-q-gold" /><span className="tg-q tg-q-red" /><span className="tg-q tg-q-red2" /><span className="tg-q tg-q-gold2" />
  </div>
  <div className="tg-splash-word" aria-hidden="true">
   <span className="tg-terp">Terp</span><span className="tg-bites">Bites</span>
  </div>
  <p className="tg-splash-tag">Free food at Maryland, found fast.</p>
  <div className="tg-splash-stripe" aria-hidden="true" />
  <span className="tg-splash-skip">Click anywhere to skip</span>
 </div>;
}
