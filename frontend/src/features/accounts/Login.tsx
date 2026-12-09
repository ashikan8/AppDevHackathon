import './accounts.css';
import './gate.css';
import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import campusPhoto from '../posts/images/figma-mckeldin.webp';
import { useAuth } from './auth';
import { ApiError } from '../../lib/api';
import PasswordReset from './PasswordReset';

type Mode = 'login' | 'register';

function submissionError(error: unknown, mode: Mode) {
 if (error instanceof ApiError) {
  if (mode === 'login' && error.status === 401) {
   return 'Email or password didn’t match. Use the full email address you entered at signup. Passwords are case-sensitive.';
  }
  if (mode === 'register' && error.status === 409) {
   return 'An account already exists for this email. Log in with your original password.';
  }
  if (error.status >= 500) return 'TerpBites couldn’t complete the request. Try again in a moment.';
  return error.message;
 }
 if (error instanceof TypeError) return 'Couldn’t reach TerpBites. Check your connection and try again.';
 return 'Something went wrong. Please try again.';
}

/** Full-screen sign-in. Shown by <AuthGate> for every page while signed out. */
export default function Login({ onContinueAsGuest }: { onContinueAsGuest?: () => void }) {
 const { user, login, register, logout } = useAuth();
 const navigate = useNavigate();
 const { hash } = useLocation();
 const resetToken = new URLSearchParams(hash.slice(1)).get('reset');
 const [forgot, setForgot] = useState(false);
 const [params] = useSearchParams();
 const [mode, setMode] = useState<Mode>(params.get('mode') === 'register' ? 'register' : 'login');
 const [email, setEmail] = useState('');
 const [password, setPassword] = useState('');
 const [name, setName] = useState('');
 const [showPassword, setShowPassword] = useState(false);
 const [error, setError] = useState('');
 const [busy, setBusy] = useState(false);
 const next = params.get('next');
 if (user && resetToken === null && !forgot) return <Navigate to={next && /^\/(?![\/\\])/.test(next) ? next : '/'} replace />;

 function switchTo(nextMode: Mode) {
  if (busy || nextMode === mode) return;
  setMode(nextMode);
  setError('');
  setPassword('');
  setShowPassword(false);
 }

 async function submit(e: FormEvent) {
  e.preventDefault();
  if (busy) return;
  setError('');
  if (mode === 'register' && !name.trim()) {
   setError('Enter a display name.');
   return;
  }
  setBusy(true);
  try {
   if (mode === 'login') await login(email.trim(), password);
   else await register(email.trim(), password, name.trim());
  } catch (err) {
   setError(submissionError(err, mode));
  }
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
    {forgot || resetToken !== null ? (
     <PasswordReset key={resetToken ?? 'request'} token={resetToken || null} initialEmail={email}
      onRequestAgain={() => { setForgot(true); navigate('/login', { replace: true }); }}
      onBack={(passwordChanged) => {
       setForgot(false);
       setPassword('');
       setError('');
       setMode('login');
       if (resetToken !== null) navigate('/login', { replace: true });
       if (passwordChanged && user) logout();
      }} />
    ) : <>
    <span className="ta-kicker ta-kicker-muted">{mode === 'login' ? 'Welcome back, Terp' : 'Join TerpBites'}</span>
    <h2>{mode === 'login' ? 'Log in to continue' : 'Create your account'}</h2>
    <p className="ta-muted tg-auth-sub">TerpBites is for the University of Maryland community. Use your UMD email.</p>
    <div className="ta-tabs" role="tablist" aria-label="Log in or sign up">
     <button type="button" role="tab" aria-selected={mode === 'login'} disabled={busy} onClick={() => switchTo('login')}>Log in</button>
     <button type="button" role="tab" aria-selected={mode === 'register'} disabled={busy} onClick={() => switchTo('register')}>Sign up</button>
    </div>
    <form onSubmit={submit} aria-busy={busy}>
     {mode === 'register' && <label>Display name
      <input name="displayName" required readOnly={busy} maxLength={80} value={name} onChange={e => setName(e.target.value)} autoComplete="name" placeholder="How other Terps see you" /></label>}
     <label>UMD email
      <input name="email" type="email" required readOnly={busy} value={email} onChange={e => setEmail(e.target.value)} autoComplete="username" autoCapitalize="none" spellCheck={false} placeholder="you@umd.edu" /></label>
     <label htmlFor="tg-password">Password</label>
     <div className="tg-password-field">
      <input id="tg-password" name="password" type={showPassword ? 'text' : 'password'} required readOnly={busy}
       minLength={mode === 'register' ? 8 : 1} maxLength={128} value={password} onChange={e => setPassword(e.target.value)}
       autoComplete={mode === 'login' ? 'current-password' : 'new-password'} autoCapitalize="none" spellCheck={false}
       aria-describedby={mode === 'register' ? 'tg-password-hint' : undefined} />
      <button type="button" className="ta-text-button" onClick={() => setShowPassword(value => !value)}>
       {showPassword ? 'Hide password' : 'Show password'}
      </button>
     </div>
     {mode === 'login' && <button type="button" className="ta-text-button" disabled={busy} onClick={() => { setPassword(''); setForgot(true); }}>Forgot password?</button>}
     {mode === 'register' && <small id="tg-password-hint">Use at least 8 characters.</small>}
     {error && <p role="alert" className="ta-error">{error}</p>}
     <button type="submit" className="ta-button ta-button-block" disabled={busy} style={{ marginTop: '.6rem' }}>
      {busy ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account'}
     </button>
    </form>
    <p className="ta-switch">
     {mode === 'login' ? 'New to TerpBites? ' : 'Already have an account? '}
     <button type="button" className="ta-text-button" disabled={busy} onClick={() => switchTo(mode === 'login' ? 'register' : 'login')}>
      {mode === 'login' ? 'Create an account' : 'Log in'}
     </button>
    </p>
    {onContinueAsGuest && <button type="button" className="ta-button ta-button-block tg-guest-button" disabled={busy} onClick={onContinueAsGuest}>
     Continue as guest
    </button>}
    </>}
   </div>
  </section>
 </div>;
}
