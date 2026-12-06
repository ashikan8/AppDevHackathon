import './accounts.css';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, ApiError, json } from '../../lib/api';
import { useAuth } from './auth';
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

 if (notFound) return <p>Organization not found. <Link to="/account">Back</Link></p>;
 if (!org) return <p>Loading…</p>;
 return <div className="accounts-page">
  <h1>{org.name}</h1>
  <p>{org.description}</p>
  <small>{org.member_count} members · {org.join_policy === 'open' ? 'open to join' : 'invite only'}</small>
  {error && <p role="alert" className="error">{error}</p>}
  <p>
   {!user && <Link to={'/login?next=/organizations/' + id}>Log in to join</Link>}
   {user && !org.my_role && org.join_policy === 'open' && <button onClick={() => act(() => api(`/organizations/${id}/join`, { method: 'POST' }))}>Join</button>}
   {user && !org.my_role && org.join_policy === 'invite' && <small>Ask an officer to add you.</small>}
   {user && org.my_role && <>You are a{org.my_role === 'officer' ? 'n officer' : ' member'}. <button onClick={() => confirm('Leave ' + org.name + '?') && act(() => api(`/organizations/${id}/members/${user.id}`, { method: 'DELETE' }))}>Leave</button></>}
  </p>
  {isOfficer && <OfficerTools org={org} members={members} me={user!.id} act={act} />}
 </div>;
}

function OfficerTools({ org, members, me, act }: { org: Organization; members: Member[]; me: string; act: (fn: () => Promise<unknown>) => Promise<void> }) {
 const [email, setEmail] = useState('');
 const [details, setDetails] = useState({ name: org.name, description: org.description, join_policy: org.join_policy });
 const base = '/organizations/' + org.id;
 const setRole = (m: Member, role: Role) => act(() => api(`${base}/members/${m.user_id}`, { method: 'PATCH', body: json({ role }) }));
 return <>
  <article>
   <h2>Members</h2>
   <form onSubmit={(e: FormEvent) => { e.preventDefault(); act(async () => { await api(base + '/members', { method: 'POST', body: json({ email }) }); setEmail(''); }); }}>
    <label>Add by email <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="terp@umd.edu" /></label><button>Add member</button>
   </form>
   <ul>{members.map(m => <li key={m.user_id}>
    {m.display_name} <small>{m.email} · {m.role}</small>{' '}
    {m.role === 'member'
     ? <button onClick={() => setRole(m, 'officer')}>Make officer</button>
     : <button onClick={() => setRole(m, 'member')}>Make member</button>}{' '}
    {m.user_id !== me && <button onClick={() => confirm('Remove ' + m.display_name + '?') && act(() => api(`${base}/members/${m.user_id}`, { method: 'DELETE' }))}>Remove</button>}
   </li>)}</ul>
  </article>
  <article>
   <h2>Organization details</h2>
   <form onSubmit={(e: FormEvent) => { e.preventDefault(); act(() => api(base, { method: 'PATCH', body: json(details) })); }}>
    <label>Name <input required minLength={2} maxLength={120} value={details.name} onChange={e => setDetails({ ...details, name: e.target.value })} /></label>
    <label>Description <input maxLength={2000} value={details.description} onChange={e => setDetails({ ...details, description: e.target.value })} /></label>
    <label>Who can join <select value={details.join_policy} onChange={e => setDetails({ ...details, join_policy: e.target.value as Organization['join_policy'] })}>
     <option value="open">Anyone can join</option><option value="invite">Officers add members</option></select></label>
    <button>Save</button>
   </form>
  </article>
 </>;
}
