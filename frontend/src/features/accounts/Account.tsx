import './accounts.css';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, json } from '../../lib/api';
import { useAuth } from './auth';
import type { Organization, TokenResponse } from './types';

export default function Account() {
 const { user, logout, refresh, setSession } = useAuth();
 const navigate = useNavigate();
 const [name, setName] = useState(user?.display_name ?? '');
 const [pw, setPw] = useState({ current_password: '', new_password: '' });
 const [msg, setMsg] = useState(''); const [error, setError] = useState('');
 if (!user) return null; // route is wrapped in <RequireAuth>

 async function run(action: () => Promise<unknown>, success: string) {
  setMsg(''); setError('');
  try { await action(); setMsg(success); } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong'); }
 }

 return <div className="accounts-page">
  <h1>Account</h1>
  <article>
   <h2>{user.display_name}</h2><small>{user.email}</small>
   <form onSubmit={e => { e.preventDefault(); run(async () => { await api('/accounts/me', { method: 'PATCH', body: json({ display_name: name }) }); await refresh(); }, 'Profile saved.'); }}>
    <label>Display name <input required maxLength={80} value={name} onChange={e => setName(e.target.value)} /></label>
    <button>Save</button>
   </form>
  </article>

  <article>
   <h2>Your organizations</h2>
   {user.memberships.length === 0 && <p>You haven't joined any organizations yet.</p>}
   <ul>{user.memberships.map(m => <li key={m.organization_id}><Link to={'/organizations/' + m.organization_id}>{m.organization_name}</Link> — {m.role}</li>)}</ul>
   <CreateOrganization onCreated={id => { refresh(); navigate('/organizations/' + id); }} />
  </article>

  <OrganizationDirectory />

  <article>
   <h2>Security</h2>
   <form onSubmit={e => { e.preventDefault(); run(async () => { setSession(await api<TokenResponse>('/accounts/me/password', { method: 'POST', body: json(pw) })); setPw({ current_password: '', new_password: '' }); }, 'Password changed. Other devices were signed out.'); }}>
    <label>Current password <input type="password" required autoComplete="current-password" value={pw.current_password} onChange={e => setPw({ ...pw, current_password: e.target.value })} /></label>
    <label>New password <input type="password" required minLength={8} maxLength={128} autoComplete="new-password" value={pw.new_password} onChange={e => setPw({ ...pw, new_password: e.target.value })} /></label>
    <button>Change password</button>
   </form>
   <p><button onClick={logout}>Log out</button>{' '}
    <button onClick={() => run(async () => { await api('/auth/logout-all', { method: 'POST' }); logout(); }, '')}>Log out everywhere</button></p>
  </article>
  {msg && <p role="status">{msg}</p>}{error && <p role="alert" className="error">{error}</p>}
 </div>;
}

function CreateOrganization({ onCreated }: { onCreated: (id: string) => void }) {
 const [open, setOpen] = useState(false);
 const [form, setForm] = useState({ name: '', description: '', join_policy: 'open' });
 const [error, setError] = useState('');
 async function submit(e: FormEvent) {
  e.preventDefault(); setError('');
  try { onCreated((await api<Organization>('/organizations', { method: 'POST', body: json(form) })).id); }
  catch (err) { setError(err instanceof Error ? err.message : 'Could not create organization'); }
 }
 if (!open) return <button onClick={() => setOpen(true)}>Register an organization</button>;
 return <form onSubmit={submit}>
  <h3>Register an organization</h3><small>You'll become its first officer and can post food for it.</small>
  <label>Name <input required minLength={2} maxLength={120} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></label>
  <label>Description <input maxLength={2000} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></label>
  <label>Who can join <select value={form.join_policy} onChange={e => setForm({ ...form, join_policy: e.target.value })}>
   <option value="open">Anyone can join</option><option value="invite">Officers add members</option></select></label>
  {error && <p role="alert" className="error">{error}</p>}
  <button>Create</button> <button type="button" onClick={() => setOpen(false)}>Cancel</button>
 </form>;
}

function OrganizationDirectory() {
 const [orgs, setOrgs] = useState<Organization[]>([]);
 const [q, setQ] = useState('');
 useEffect(() => {
  const t = setTimeout(() => { api<Organization[]>('/organizations' + (q ? '?q=' + encodeURIComponent(q) : '')).then(setOrgs).catch(() => setOrgs([])); }, 250);
  return () => clearTimeout(t);
 }, [q]);
 return <article>
  <h2>Find organizations</h2>
  <input aria-label="Search organizations" placeholder="Search organizations" value={q} onChange={e => setQ(e.target.value)} />
  <ul>{orgs.map(o => <li key={o.id}><Link to={'/organizations/' + o.id}>{o.name}</Link> <small>{o.member_count} members{o.my_role ? ' · you are ' + o.my_role : ''}</small></li>)}</ul>
  {!orgs.length && <p><small>No organizations found.</small></p>}
 </article>;
}
