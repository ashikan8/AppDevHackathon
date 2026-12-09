import './accounts.css';
import './gate.css';
import { useState, type FormEvent } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import campusPhoto from '../posts/images/figma-mckeldin.webp';
import { useAuth } from './auth';

type Mode = 'login' | 'register';

/** Full-screen sign-in. Shown by <AuthGate> for every page while signed out. */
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

 return <div className="ta tg-auth">
  <section className="tg-auth-photo" aria-label="About TerpBites">
   <img src={campusPhoto} alt="" />
   <div className="tg-auth-photo-inner">
    <span className="tg-brand"><span className="tg-terp">Terp</span><span className="tg-bites">Bites</span></span>
    <div>
     <span className="ta-kicker">The campus food network</span>
     <h1>Free food finds you. <span>Built by Terps, for Terps.</span></h1>
     <ul className="ta-perks">
      <li>Alerts for free food near you on campus</li>
      <li>Officers share leftovers for their organization</li>
      <li>Less waste, more full Terps</li>
     </ul>
    </div>
    <div className="ta-stripe" aria-hidden="true" />
   </div>
  </section>

  <section className="tg-auth-side">
   <div className="tg-auth-card">
    <span className="tg-brand tg-brand-dark" aria-hidden="true"><span className="tg-terp">Terp</span><span className="tg-bites">Bites</span></span>
    <span className="ta-kicker ta-kicker-muted">{mode === 'login' ? 'Welcome back, Terp' : 'Join TerpBites'}</span>
    <h2>{mode === 'login' ? 'Log in to continue' : 'Create your account'}</h2>
    <p className="ta-muted tg-auth-sub">TerpBites is for the University of Maryland community. Use your UMD email.</p>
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
   </div>
  </section>
 </div>;
}
