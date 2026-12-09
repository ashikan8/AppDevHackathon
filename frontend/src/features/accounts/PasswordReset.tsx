import { useState, type FormEvent } from 'react';
import { api, json } from '../../lib/api';

export default function PasswordReset({ token, initialEmail, onBack, onRequestAgain }: {
 token: string | null;
 initialEmail: string;
 onBack: (passwordChanged: boolean) => void;
 onRequestAgain: () => void;
}) {
 const [email, setEmail] = useState(initialEmail);
 const [password, setPassword] = useState('');
 const [confirm, setConfirm] = useState('');
 const [visible, setVisible] = useState(false);
 const [error, setError] = useState('');
 const [busy, setBusy] = useState(false);
 const [done, setDone] = useState(false);
 const [localInbox, setLocalInbox] = useState(false);

 async function submit(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();
  if (busy) return;
  setError('');
  if (token && password !== confirm) {
   setError('The two passwords must match.');
   return;
  }
  setBusy(true);
  try {
   if (token) {
    await api('/auth/password-reset/confirm', { method: 'POST', body: json({ token, new_password: password }) });
   } else {
    const result = await api<{ local_inbox: boolean }>('/auth/password-reset', { method: 'POST', body: json({ email: email.trim() }) });
    setLocalInbox(result.local_inbox);
   }
   setPassword('');
   setConfirm('');
   setDone(true);
  } catch (err) {
   setError(err instanceof TypeError ? 'Couldn’t reach TerpBites. Check your connection and try again.'
    : err instanceof Error ? err.message : 'Unable to reset your password. Try again.');
  } finally {
   setBusy(false);
  }
 }

 return <>
  <h2>{token ? 'Choose a new password' : 'Reset your password'}</h2>
  {done ? <p role="status">{token ? 'Your password has changed. Log in with your new password.'
   : localInbox ? <>If an account exists for that email, the link will appear in the <a href="http://localhost:8025/" target="_blank" rel="noreferrer">local reset inbox</a>.</>
   : 'If an account exists for that email, a reset link will be sent. Check your inbox and spam folder.'}</p> :
   <form onSubmit={submit} aria-busy={busy}>
    {token ? <>
     <label htmlFor="tg-new-password">New password</label>
     <div className="tg-password-field">
      <input id="tg-new-password" name="new-password" type={visible ? 'text' : 'password'} autoComplete="new-password"
       required minLength={8} maxLength={128} readOnly={busy} value={password} onChange={event => setPassword(event.target.value)} />
      <button className="ta-text-button" type="button" onClick={() => setVisible(!visible)}>
       {visible ? 'Hide passwords' : 'Show passwords'}
      </button>
     </div>
     <label>Confirm new password
      <input name="confirm-password" type={visible ? 'text' : 'password'} autoComplete="new-password"
       required minLength={8} maxLength={128} readOnly={busy} value={confirm} onChange={event => setConfirm(event.target.value)} />
     </label>
    </> : <label>Account email
      <input name="email" type="email" autoComplete="username" required readOnly={busy} value={email} onChange={event => setEmail(event.target.value)} />
     </label>}
    {error && <p className="ta-error" role="alert">{error}</p>}
    <button className="ta-button ta-button-block" type="submit" disabled={busy}>
     {busy ? 'Please wait…' : token ? 'Save new password' : 'Email me a reset link'}
    </button>
   </form>}
  {token && error && <button className="ta-text-button" type="button" disabled={busy} onClick={onRequestAgain}>Request a new link</button>}
  <button className="ta-text-button" type="button" disabled={busy} onClick={() => onBack(Boolean(token && done))}>Back to log in</button>
 </>;
}
