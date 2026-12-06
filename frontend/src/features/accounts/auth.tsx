import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, json, setUnauthorizedHandler, tokenStore } from '../../lib/api';
import type { TokenResponse, User } from './types';

interface AuthState {
 user: User | null;
 /** true until the saved token (if any) has been checked */
 loading: boolean;
 login(email: string, password: string): Promise<void>;
 register(email: string, password: string, displayName: string): Promise<void>;
 logout(): void;
 /** Re-fetch /accounts/me, e.g. after joining an org. */
 refresh(): Promise<void>;
 /** Replace the session after an endpoint returns a fresh token (password change). */
 setSession(r: TokenResponse): void;
 isOfficerOf(organizationId: string): boolean;
 isMemberOf(organizationId: string): boolean;
 /** Organizations where the user can post food. */
 officerOrgs: User['memberships'];
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
 const [user, setUser] = useState<User | null>(null);
 const [loading, setLoading] = useState(() => !!tokenStore.get());

 const logout = useCallback(() => { tokenStore.clear(); setUser(null); }, []);
 const setSession = useCallback((r: TokenResponse) => { tokenStore.set(r.access_token); setUser(r.user); }, []);
 const refresh = useCallback(async () => {
  if (!tokenStore.get()) { setUser(null); return; }
  setUser(await api<User>('/accounts/me'));
 }, []);

 useEffect(() => { setUnauthorizedHandler(logout); }, [logout]);
 useEffect(() => { refresh().catch(logout).finally(() => setLoading(false)); }, [refresh, logout]);

 const value = useMemo<AuthState>(() => {
  const role = (id: string) => user?.memberships.find(m => m.organization_id === id)?.role;
  return {
   user, loading, logout, refresh, setSession,
   login: async (email, password) => setSession(await api<TokenResponse>('/auth/login', { method: 'POST', body: json({ email, password }) })),
   register: async (email, password, display_name) => setSession(await api<TokenResponse>('/auth/register', { method: 'POST', body: json({ email, password, display_name }) })),
   isOfficerOf: id => role(id) === 'officer',
   isMemberOf: id => role(id) !== undefined,
   officerOrgs: user?.memberships.filter(m => m.role === 'officer') ?? [],
  };
 }, [user, loading, logout, refresh, setSession]);

 return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
 const ctx = useContext(AuthContext);
 if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
 return ctx;
}
