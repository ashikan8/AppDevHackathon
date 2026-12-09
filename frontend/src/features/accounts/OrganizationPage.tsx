import './accounts.css';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, ApiError, json } from '../../lib/api';
import { useAuth } from './auth';
import { initials } from './format';
import type { Member, Organization, Role } from './types';

export default function OrganizationPage() {
 const { id = '' } = useParams();
 const { user, refresh } = useAuth();
 const [org, setOrg] = useState<Organization | null>(null);
 const [members, setMembers] = useState<Member[]>([]);
 const [error, setError] = useState('');
 const [notFound, setNotFound] = useState(false);
 const isOfficer = org?.my_role === 'officer';

 const load = useCallback(async () => {
  try {
   const o = await api<Organization>('/organizations/' + id);
   setOrg(o);
   setMembers(o.my_role === 'officer' ? await api<Member[]>(`/organizations/${id}/members`) : []);
  } catch (e) { if (e instanceof ApiError && e.status === 404) setNotFound(true); else setError(String(e)); }
 }, [id]);
 useEffect(() => { load(); }, [load, user?.id]);

 async function act(fn: () => Promise<unknown>) {
  setError('');
  try { await fn(); await Promise.all([load(), refresh()]); } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong'); }
 }

 if (notFound) return <div className="ta"><div className="ta-empty" style={{ marginTop: '1rem' }}><h2>Organization not found</h2><p>It may have been renamed or removed.</p><Link className="ta-button" to="/account">Back to your account</Link></div></div>;
 if (!org) return <div className="ta"><p className="ta-muted" style={{ marginTop: '1rem' }}>Loading…</p></div>;

 return <div className="ta">
  <Link to="/account" style={{ fontSize: '.85rem', fontWeight: 700, textDecoration: 'none' }}>← Your account</Link>
  <section className="ta-hero" style={{ marginTop: '1rem' }}>
   <span className="ta-kicker">Student organization</span>
   <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '.8rem' }}>
    <span className="ta-avatar ta-avatar-lg" aria-hidden="true">{initials(org.name)}</span>
    <h1 style={{ margin: 0, overflowWrap: 'anywhere' }}>{org.name}</h1>
   </div>
   {org.description && <p style={{ marginTop: '.8rem' }}>{org.description}</p>}
   <div className="ta-hero-actions">
    {!user && <Link className="ta-button" to={'/login?next=/organizations/' + id}>Log in to join</Link>}
    {user && !org.my_role && org.join_policy === 'open' && <button className="ta-button" onClick={() => act(() => api(`/organizations/${id}/join`, { method: 'POST' }))}>Join organization</button>}
    {user && !org.my_role && org.join_policy === 'invite' && <p>Invite only — ask an officer to add you.</p>}
    {isOfficer && <Link className="ta-button" to="/dashboard">Open dashboard</Link>}
    {user && org.my_role && <button className="ta-button ta-button-ghost" onClick={() => confirm('Leave ' + org.name + '?') && act(() => api(`/organizations/${id}/members/${user.id}`, { method: 'DELETE' }))}>Leave</button>}
   </div>
  </section>

  <div className="ta-stats">
   <div><span>Members</span><strong>{org.member_count}</strong></div>
   <div><span>Joining</span><strong>{org.join_policy === 'open' ? 'Open' : 'Invite only'}</strong></div>
   <div><span>Your role</span><strong>{org.my_role ?? '—'}</strong></div>
  </div>

  {error && <p role="alert" className="ta-error">{error}</p>}
  {isOfficer && <OfficerTools org={org} members={members} me={user!.id} act={act} />}
 </div>;
}

function OfficerTools({ org, members, me, act }: { org: Organization; members: Member[]; me: string; act: (fn: () => Promise<unknown>) => Promise<void> }) {
 const [email, setEmail] = useState('');
 const [details, setDetails] = useState({ name: org.name, description: org.description, join_policy: org.join_policy });
 const base = '/organizations/' + org.id;
 const setRole = (m: Member, role: Role) => act(() => api(`${base}/members/${m.user_id}`, { method: 'PATCH', body: json({ role }) }));
 return <>
  <section className="ta-section">
   <span className="ta-kicker ta-kicker-muted">Officer tools</span>
   <h2>Members</h2>
   <form onSubmit={(e: FormEvent) => { e.preventDefault(); act(async () => { await api(base + '/members', { method: 'POST', body: json({ email }) }); setEmail(''); }); }}>
    <div className="ta-inline">
     <label>Add by email <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="terp@umd.edu" /></label>
     <button className="ta-button">Add member</button>
    </div>
   </form>
   <ul className="ta-list" style={{ marginTop: '1rem' }}>{members.map(m => <li key={m.user_id} className="ta-row">
    <span className="ta-avatar" aria-hidden="true">{initials(m.display_name)}</span>
    <div className="ta-row-main"><strong>{m.display_name}{m.user_id === me ? ' (you)' : ''}</strong><small>{m.email}</small></div>
    <span className={'ta-pill ta-pill-' + m.role}>{m.role}</span>
    <div className="ta-row-actions">
     {m.role === 'member'
      ? <button className="ta-button ta-button-outline ta-button-sm" onClick={() => setRole(m, 'officer')}>Make officer</button>
      : <button className="ta-button ta-button-outline ta-button-sm" onClick={() => setRole(m, 'member')}>Make member</button>}
     {m.user_id !== me && <button className="ta-button ta-button-danger ta-button-sm" onClick={() => confirm('Remove ' + m.display_name + '?') && act(() => api(`${base}/members/${m.user_id}`, { method: 'DELETE' }))}>Remove</button>}
    </div>
   </li>)}</ul>
  </section>

  <section className="ta-section">
   <span className="ta-kicker ta-kicker-muted">Officer tools</span>
   <h2>Organization details</h2>
   <form onSubmit={(e: FormEvent) => { e.preventDefault(); act(() => api(base, { method: 'PATCH', body: json(details) })); }}>
    <label>Name <input required minLength={2} maxLength={120} value={details.name} onChange={e => setDetails({ ...details, name: e.target.value })} /></label>
    <label>Description <input maxLength={2000} value={details.description} onChange={e => setDetails({ ...details, description: e.target.value })} placeholder="What your organization does" /></label>
    <label>Who can join <select value={details.join_policy} onChange={e => setDetails({ ...details, join_policy: e.target.value as Organization['join_policy'] })}>
     <option value="open">Anyone can join</option><option value="invite">Officers add members</option></select></label>
    <button className="ta-button">Save changes</button>
   </form>
  </section>
 </>;
}
