import './accounts.css';
import { useState, type FormEvent } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { useAuth } from './auth';

type Mode = 'login' | 'register';

export default function Login() {
 const { user, login, register } = useAuth();
 const [params] = useSearchParams();
 const [mode, setMode] = useState<Mode>(params.get('mode') === 'register' ? 'register' : 'login');
 const [email, setEmail] = useState('');
 const [password, setPassword] = useState('');
 const [name, setName] = useState('');
 const [error, setError] = useState('');
 const [busy, setBusy] = useState(false);
 const next = params.get('next');
 if (user) return <Navigate to={next && next.startsWith('/') && !next.startsWith('//') ? next : '/'} replace />;

 const switchTo = (m: Mode) => { setMode(m); setError(''); };

 async function submit(e: FormEvent) {
  e.preventDefault(); setError(''); setBusy(true);
  try { mode === 'login' ? await login(email, password) : await register(email, password, name); }
  catch (err) { setError(err instanceof Error ? err.message : 'Something went wrong'); }
  finally { setBusy(false); }
 }

 return <div className="ta">
  <div className="ta-auth">
   <section className="ta-hero" aria-label="About TerpBites">
    <span className="ta-kicker">{mode === 'login' ? 'Welcome back, Terp' : 'Join TerpBites'}</span>
    <h1>Free food finds you. <span>Sign in.</span></h1>
    <p>Save your alert preferences, join your clubs, and share leftover food with campus.</p>
    <ul className="ta-perks">
     <li>Get alerts for food near you</li>
     <li>Officers can post food for their organization</li>
     <li>Pickup stays first come, first served</li>
    </ul>
    <div className="ta-stripe" aria-hidden="true" />
   </section>

   <section className="ta-auth-card">
    <span className="ta-kicker ta-kicker-muted">TerpBites account</span>
    <h2 style={{ marginTop: '.35rem' }}>{mode === 'login' ? 'Log in' : 'Create your account'}</h2>
    <div className="ta-tabs" role="tablist" aria-label="Log in or sign up">
     <button type="button" role="tab" aria-selected={mode === 'login'} onClick={() => switchTo('login')}>Log in</button>
     <button type="button" role="tab" aria-selected={mode === 'register'} onClick={() => switchTo('register')}>Sign up</button>
    </div>
    <form onSubmit={submit}>
     {mode === 'register' && <label>Display name
      <input required maxLength={80} value={name} onChange={e => setName(e.target.value)} autoComplete="name" placeholder="How other Terps see you" /></label>}
     <label>UMD email
      <input type="email" required value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" placeholder="you@umd.edu" /></label>
     <label>Password
      <input type="password" required minLength={mode === 'register' ? 8 : 1} maxLength={128} value={password} onChange={e => setPassword(e.target.value)}
       autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder={mode === 'register' ? 'At least 8 characters' : ''} /></label>
     {error && <p role="alert" className="ta-error">{error}</p>}
     <button type="submit" className="ta-button ta-button-block" disabled={busy} style={{ marginTop: '.6rem' }}>
      {busy ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account'}
     </button>
    </form>
    <p className="ta-switch">
     {mode === 'login' ? 'New to TerpBites? ' : 'Already have an account? '}
     <button type="button" className="ta-text-button" onClick={() => switchTo(mode === 'login' ? 'register' : 'login')}>
      {mode === 'login' ? 'Create an account' : 'Log in'}
     </button>
    </p>
   </section>
  </div>
 </div>;
}
