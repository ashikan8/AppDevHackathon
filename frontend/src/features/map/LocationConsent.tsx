import { useEffect, useRef } from 'react';

// Person 4. First-visit privacy prompt shown before the browser's own permission dialog.
export default function LocationConsent({ onAllow, onDecline }: { onAllow: () => void; onDecline: () => void }) {
  const allowRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    allowRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onDecline(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onDecline]);

  return <div className="tb-map-modal-backdrop">
    <div className="tb-map-modal" role="dialog" aria-modal="true" aria-labelledby="tb-loc-title" aria-describedby="tb-loc-body">
      <div className="tb-map-modal-icon" aria-hidden>📍</div>
      <h2 id="tb-loc-title">Show where you are on the map?</h2>
      <div id="tb-loc-body">
        <p>Optional. Seeing your position lets you spot the closest free food and how far a walk it is.</p>
        <ul>
          <li><strong>Stays on your device.</strong> Your location is never sent to TerpBites or saved.</li>
          <li><strong>Never shared.</strong> Other students and organizations can't see where you are.</li>
          <li><strong>Your choice.</strong> The map works fine without it, and you can turn it off at any time.</li>
        </ul>
        <p><small>If you allow it, your browser will ask for permission next.</small></p>
      </div>
      <div className="tb-map-modal-actions">
        <button onClick={onDecline}>Not now</button>
        <button ref={allowRef} className="tb-map-primary" onClick={onAllow}>Share my location</button>
      </div>
    </div>
  </div>;
}
