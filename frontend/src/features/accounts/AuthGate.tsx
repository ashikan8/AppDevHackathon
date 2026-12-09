import './gate.css';
import { useCallback, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from './auth';
import Login from './Login';
import Splash, { splashSeen } from './Splash';

const GUEST_KEY = 'terpbites.guest';
const publicPaths = new Set(['/', '/map']);

function guestSelected() {
 try { return sessionStorage.getItem(GUEST_KEY) === '1'; }
 catch { return false; }
}

/** Guests may browse public pages. Account and officer authorization still lives in the API. */
export default function AuthGate({ children }: { children: ReactNode }) {
 const { user, loading } = useAuth();
 const { pathname } = useLocation();
 const navigate = useNavigate();
 const [guest, setGuest] = useState(guestSelected);
 const [intro, setIntro] = useState(() => !splashSeen());
 const endIntro = useCallback(() => setIntro(false), []);

 function continueAsGuest() {
  try { sessionStorage.setItem(GUEST_KEY, '1'); } catch { /* Guest access still works until reload. */ }
  setGuest(true);
  if (!publicPaths.has(pathname)) navigate('/', { replace: true });
 }

 if (intro) return <Splash onDone={endIntro} />;
 if (loading) return <div className="tg-loading" role="status" aria-label="Loading" />;
 if (!user && (!guest || !publicPaths.has(pathname))) return <Login onContinueAsGuest={continueAsGuest} />;
 return <>{children}</>;
}
