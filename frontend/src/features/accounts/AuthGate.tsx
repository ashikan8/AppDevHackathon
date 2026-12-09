import './gate.css';
import { useCallback, useState, type ReactNode } from 'react';
import { useAuth } from './auth';
import Login from './Login';
import Splash, { splashSeen } from './Splash';

/** Wraps the whole app: intro animation first, then the login / sign-up screen for anyone signed out.
 * Signed-in users see the app at the URL they asked for. (UI only: the API checks the token on its own.) */
export default function AuthGate({ children }: { children: ReactNode }) {
 const { user, loading } = useAuth();
 const [intro, setIntro] = useState(() => !splashSeen());
 const endIntro = useCallback(() => setIntro(false), []);

 if (intro) return <Splash onDone={endIntro} />;
 if (loading) return <div className="tg-loading" role="status" aria-label="Loading" />;
 if (!user) return <Login />;
 return <>{children}</>;
}
