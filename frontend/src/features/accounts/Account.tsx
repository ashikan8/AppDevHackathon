import './accounts.css';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, json } from '../../lib/api';
import { useAuth } from './auth';
import type { Organization, TokenResponse } from './types';
import { initials } from './format';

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
 const officerCount = user.memberships.filter(m => m.role === 'officer').length;

 return <div className="ta">
  <section className="ta-hero">
   <span className="ta-kicker">Your account</span>
   <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '.8rem' }}>
    <span className="ta-avatar ta-avatar-lg" aria-hidden="true">{initials(user.display_name)}</span>
    <div style={{ minWidth: 0 }}>
     <h1 style={{ margin: 0 }}>{user.display_name}</h1>
     <p style={{ overflowWrap: 'anywhere' }}>{user.email}</p>
    </div>
   </div>
  </section>

  <div className="ta-stats">
   <div><span>Organizations</span><strong>{user.memberships.length}</strong></div>
   <div><span>Officer of</span><strong>{officerCount}</strong></div>
   <div><span>Member since</span><strong>{new Date(user.created_at).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}</strong></div>
  </div>

  {msg && <p role="status" className="ta-success">{msg}</p>}
  {error && <p role="alert" className="ta-error">{error}</p>}

  <section className="ta-section">
   <h2>Profile</h2>
   <form onSubmit={e => { e.preventDefault(); run(async () => { await api('/accounts/me', { method: 'PATCH', body: json({ display_name: name }) }); await refresh(); }, 'Profile saved.'); }}>
    <div className="ta-inline">
     <label>Display name <input required maxLength={80} value={name} onChange={e => setName(e.target.value)} /></label>
     <button className="ta-button">Save</button>
    </div>
   </form>
  </section>

  <section className="ta-section">
   <h2>Your organizations</h2>
   <p className="ta-muted">Officers can post food and manage members for their organization.</p>
   {user.memberships.length === 0
    ? <div className="ta-empty"><p>You haven't joined any organizations yet.</p></div>
    : <ul className="ta-list">{user.memberships.map(m => <li key={m.organization_id} className="ta-row">
     <span className="ta-avatar" aria-hidden="true">{initials(m.organization_name)}</span>
     <div className="ta-row-main"><Link to={'/organizations/' + m.organization_id}>{m.organization_name}</Link><small>Joined {new Date(m.joined_at).toLocaleDateString()}</small></div>
     <span className={'ta-pill ta-pill-' + m.role}>{m.role}</span>
    </li>)}</ul>}
   <CreateOrganization onCreated={id => { refresh(); navigate('/organizations/' + id); }} />
  </section>

  <OrganizationDirectory />

  <section className="ta-section">
   <h2>Security</h2>
   <form onSubmit={e => { e.preventDefault(); run(async () => { setSession(await api<TokenResponse>('/accounts/me/password', { method: 'POST', body: json(pw) })); setPw({ current_password: '', new_password: '' }); }, 'Password changed. Other devices were signed out.'); }}>
    <div className="ta-grid">
     <label>Current password <input type="password" required autoComplete="current-password" value={pw.current_password} onChange={e => setPw({ ...pw, current_password: e.target.value })} /></label>
     <label>New password <input type="password" required minLength={8} maxLength={128} autoComplete="new-password" placeholder="At least 8 characters" value={pw.new_password} onChange={e => setPw({ ...pw, new_password: e.target.value })} /></label>
    </div>
    <button className="ta-button ta-button-outline">Change password</button>
   </form>
   <div className="ta-actions" style={{ borderTop: '1px solid var(--ta-line)', paddingTop: '1rem' }}>
    <button className="ta-button" onClick={logout}>Log out</button>
    <button className="ta-button ta-button-danger" onClick={() => run(async () => { await api('/auth/logout-all', { method: 'POST' }); logout(); }, '')}>Log out everywhere</button>
   </div>
  </section>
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
 if (!open) return <div className="ta-actions"><button className="ta-button ta-button-outline" onClick={() => setOpen(true)}>+ Register an organization</button></div>;
 return <form onSubmit={submit} style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--ta-line)' }}>
  <h3>Register an organization</h3>
  <small>You'll become its first officer and can post food for it.</small>
  <label>Name <input required minLength={2} maxLength={120} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Terrapin Cooking Club" /></label>
  <label>Description <input maxLength={2000} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="What your organization does" /></label>
  <label>Who can join <select value={form.join_policy} onChange={e => setForm({ ...form, join_policy: e.target.value })}>
   <option value="open">Anyone can join</option><option value="invite">Officers add members</option></select></label>
  {error && <p role="alert" className="ta-error">{error}</p>}
  <div className="ta-actions"><button className="ta-button">Create organization</button><button type="button" className="ta-button ta-button-outline" onClick={() => setOpen(false)}>Cancel</button></div>
 </form>;
}

function OrganizationDirectory() {
 const [orgs, setOrgs] = useState<Organization[]>([]);
 const [q, setQ] = useState('');
 useEffect(() => {
  const t = setTimeout(() => { api<Organization[]>('/organizations' + (q ? '?q=' + encodeURIComponent(q) : '')).then(setOrgs).catch(() => setOrgs([])); }, 250);
  return () => clearTimeout(t);
 }, [q]);
 return <section className="ta-section">
  <h2>Find organizations</h2>
  <input type="search" aria-label="Search organizations" placeholder="Search organizations…" value={q} onChange={e => setQ(e.target.value)} />
  {orgs.length === 0
   ? <div className="ta-empty" style={{ marginTop: '.8rem' }}><p>No organizations found.</p></div>
   : <ul className="ta-list">{orgs.map(o => <li key={o.id} className="ta-row">
    <span className="ta-avatar" aria-hidden="true">{initials(o.name)}</span>
    <div className="ta-row-main"><Link to={'/organizations/' + o.id}>{o.name}</Link><small>{o.member_count} member{o.member_count === 1 ? '' : 's'} · {o.join_policy === 'open' ? 'Open to join' : 'Invite only'}</small></div>
    {o.my_role && <span className={'ta-pill ta-pill-' + o.my_role}>{o.my_role}</span>}
   </li>)}</ul>}
 </section>;
}
