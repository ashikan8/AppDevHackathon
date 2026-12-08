import './accounts.css';
import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './auth';

/** Wrap a route element: sends signed-out visitors to /login and back afterwards. */
export function RequireAuth({ children }: { children: ReactNode }) {
 const { user, loading } = useAuth();
 const location = useLocation();
 if (loading) return <div className="ta"><p className="ta-muted" style={{ marginTop: '1rem' }}>Loading…</p></div>;
 if (!user) return <Navigate to={'/login?next=' + encodeURIComponent(location.pathname + location.search)} replace />;
 return <>{children}</>;
}

/** Signed in AND an officer of at least one organization (or of `organizationId` if given).
 * UI convenience only: the API enforces the real permission check on every write. */
export function RequireOfficer({ children, organizationId }: { children: ReactNode; organizationId?: string }) {
 const { officerOrgs, isOfficerOf } = useAuth();
 const allowed = organizationId ? isOfficerOf(organizationId) : officerOrgs.length > 0;
 return <RequireAuth>{allowed ? children : <div className="ta">
  <section className="ta-hero" style={{ marginTop: '1rem' }}>
   <span className="ta-kicker">Organization tools</span>
   <h1>Officers only</h1>
   <p>Only organization officers can share food and manage posts. Register your organization, or ask one of its officers to promote you.</p>
   <div className="ta-hero-actions">
    <Link className="ta-button" to="/account">Go to your account</Link>
    <Link className="ta-button ta-button-ghost" to="/">Browse the feed</Link>
   </div>
  </section>
 </div>}</RequireAuth>;
}
