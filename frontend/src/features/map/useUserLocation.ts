import { useCallback, useEffect, useRef, useState } from 'react';

// Person 4. Opt-in "show me on the map". The position stays in this browser tab's
// memory: it is never sent to the TerpBites API, stored, or shown to anyone else.
// Only the user's yes/no answer is remembered (localStorage), never coordinates.

const CONSENT_KEY = 'terpbites.map.location-consent';
export type Consent = 'granted' | 'declined' | null;
export type LocationStatus = 'off' | 'locating' | 'on' | 'denied' | 'unavailable' | 'error';
export interface UserPosition { lat: number; lng: number; accuracy: number; }

function readConsent(): Consent {
  try { const v = localStorage.getItem(CONSENT_KEY); return v === 'granted' || v === 'declined' ? v : null; }
  catch { return null; }
}

export function useUserLocation() {
  const [consent, setConsentState] = useState<Consent>(readConsent);
  const [status, setStatus] = useState<LocationStatus>('off');
  const [position, setPosition] = useState<UserPosition | null>(null);
  const watchId = useRef<number | null>(null);

  const stop = useCallback(() => {
    if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
    watchId.current = null;
    setPosition(null);
  }, []);

  const start = useCallback(() => {
    if (!('geolocation' in navigator)) { setStatus('unavailable'); return; }
    if (watchId.current !== null) return;
    setStatus('locating');
    watchId.current = navigator.geolocation.watchPosition(
      pos => { setPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy }); setStatus('on'); },
      err => { stop(); setStatus(err.code === err.PERMISSION_DENIED ? 'denied' : 'error'); },
      { enableHighAccuracy: true, maximumAge: 30000, timeout: 20000 },
    );
  }, [stop]);

  const setConsent = useCallback((value: Exclude<Consent, null>) => {
    try { localStorage.setItem(CONSENT_KEY, value); } catch { /* private mode: ask again next time */ }
    setConsentState(value);
    if (value === 'granted') start(); else { stop(); setStatus('off'); }
  }, [start, stop]);

  // Resume automatically on later visits only if the user already said yes.
  useEffect(() => {
    if (consent === 'granted') start();
    return () => { if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current); watchId.current = null; };
  }, []);

  return { consent, status, position, setConsent };
}
