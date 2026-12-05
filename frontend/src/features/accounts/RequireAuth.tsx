import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './auth';

/** Wrap a route element: sends signed-out visitors to /login and back afterwards. */
export function RequireAuth({ children }: { children: ReactNode }) {
 const { user, loading } = useAuth();
 const location = useLocation();
 if (loading) return <p>Loading…</p>;
 if (!user) return <Navigate to={'/login?next=' + encodeURIComponent(location.pathname + location.search)} replace />;
 return <>{children}</>;
}

/** Signed in AND an officer of at least one organization (or of `organizationId` if given).
 * UI convenience only: the API enforces the real permission check on every write. */
export function RequireOfficer({ children, organizationId }: { children: ReactNode; organizationId?: string }) {
 const { officerOrgs, isOfficerOf } = useAuth();
 const allowed = organizationId ? isOfficerOf(organizationId) : officerOrgs.length > 0;
 return <RequireAuth>{allowed ? children : <>
  <h1>Officers only</h1>
  <p>You need to be an officer of an organization to do this. Register your organization or ask an officer to promote you.</p>
  <Link to="/account">Go to your account</Link>
 </>}</RequireAuth>;
}
