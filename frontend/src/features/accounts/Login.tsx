import './accounts.css';
import { useState, type FormEvent } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { useAuth } from './auth';

export default function Login() {
 const { user, login, register } = useAuth();
 const [params] = useSearchParams();
 const [mode, setMode] = useState<'login' | 'register'>(params.get('mode') === 'register' ? 'register' : 'login');
 const [email, setEmail] = useState('');
 const [password, setPassword] = useState('');
 const [name, setName] = useState('');
 const [error, setError] = useState('');
 const [busy, setBusy] = useState(false);
 const next = params.get('next');
 if (user) return <Navigate to={next && next.startsWith('/') && !next.startsWith('//') ? next : '/'} replace />;

 async function submit(e: FormEvent) {
  e.preventDefault(); setError(''); setBusy(true);
  try { mode === 'login' ? await login(email, password) : await register(email, password, name); }
  catch (err) { setError(err instanceof Error ? err.message : 'Something went wrong'); }
  finally { setBusy(false); }
 }

 return <>
  <h1>{mode === 'login' ? 'Log in' : 'Create your account'}</h1>
  <form onSubmit={submit}>
   {mode === 'register' && <label>Display name <input required maxLength={80} value={name} onChange={e => setName(e.target.value)} autoComplete="name" /></label>}
   <label>UMD email <input type="email" required value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" placeholder="you@umd.edu" /></label>
   <label>Password <input type="password" required minLength={mode === 'register' ? 8 : 1} maxLength={128} value={password} onChange={e => setPassword(e.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} /></label>
   {mode === 'register' && <small>At least 8 characters.</small>}
   {error && <p role="alert" className="error">{error}</p>}
   <p><button type="submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Sign up'}</button></p>
  </form>
  <p>{mode === 'login' ? 'New to TerpBites? ' : 'Already have an account? '}
   <button type="button" className="link" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>
    {mode === 'login' ? 'Create an account' : 'Log in'}
   </button></p>
 </>;
}
