import { useEffect, useMemo, useState } from 'react';
import { api } from '../../lib/api';
import { ALERT_BUILDING_NAMES } from '../map/campusBuildings';
import { isVisiblePublicPost, usePublicPosts } from '../map/usePublicPosts';
import { DEFAULT_PREFERENCES, explainAlert, type AlertPreferences } from './matching';
import './notifications.css';

// Person 4. Opt-in alert preferences. Saved to the account through GET/PATCH
// /api/preferences once Person 2's sign-in is live. Until then the server refuses
// (fails closed) and this page keeps a local, clearly-labelled draft in this browser.
// No notification is ever sent from here: delivery is not configured yet.

const DIETARY_OPTIONS = ['vegetarian', 'vegan', 'halal', 'kosher', 'gluten-free', 'dairy-free', 'nut-free'];
const LOCAL_KEY = 'terpbites.alert-preferences.local-draft';
type Mode = 'loading' | 'account' | 'local';

const hhmm = (t: string | null) => (t ? t.slice(0, 5) : null);
const fromServer = (p: AlertPreferences): AlertPreferences => ({ ...p, quiet_start: hhmm(p.quiet_start), quiet_end: hhmm(p.quiet_end) });

function readLocal(): AlertPreferences {
  try { return { ...DEFAULT_PREFERENCES, ...JSON.parse(localStorage.getItem(LOCAL_KEY) ?? '{}') }; }
  catch { return DEFAULT_PREFERENCES; }
}

function toggle(list: string[], value: string) {
  const key = value.toLowerCase();
  return list.some(v => v.toLowerCase() === key) ? list.filter(v => v.toLowerCase() !== key) : [...list, value];
}

export default function Preferences() {
  const [mode, setMode] = useState<Mode>('loading');
  const [prefs, setPrefs] = useState<AlertPreferences>(DEFAULT_PREFERENCES);
  const [saved, setSaved] = useState<AlertPreferences>(DEFAULT_PREFERENCES);
  const [status, setStatus] = useState<string | null>(null);
  const [customTag, setCustomTag] = useState('');
  const { posts, source } = usePublicPosts();

  useEffect(() => {
    api<AlertPreferences>('/preferences')
      .then(p => { const v = fromServer(p); setPrefs(v); setSaved(v); setMode('account'); })
      .catch(() => { const v = readLocal(); setPrefs(v); setSaved(v); setMode('local'); });
  }, []);

  const quietError = (prefs.quiet_start === null) !== (prefs.quiet_end === null)
    ? 'Set both a start and an end time, or clear both.'
    : prefs.quiet_start && prefs.quiet_start === prefs.quiet_end ? 'Start and end must differ.' : null;
  const dirty = JSON.stringify(prefs) !== JSON.stringify(saved);

  async function save() {
    if (quietError) return;
    setStatus(null);
    if (mode === 'account') {
      try {
        const p = fromServer(await api<AlertPreferences>('/preferences', {
          method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(prefs),
        }));
        setPrefs(p); setSaved(p); setStatus('Saved to your account.');
      } catch (err) {
        setStatus(`Could not save: ${err instanceof Error ? err.message : String(err)}`);
      }
    } else {
      localStorage.setItem(LOCAL_KEY, JSON.stringify(prefs));
      setSaved(prefs); setStatus('Saved in this browser only.');
    }
  }

  const now = new Date();
  const preview = useMemo(
    () => posts.filter(p => isVisiblePublicPost(p, now.getTime())).map(post => ({ post, decision: explainAlert(prefs, post, now) })),
    [posts, prefs],
  );
  const matches = preview.filter(r => r.decision.alert).length;
  const set = <K extends keyof AlertPreferences>(k: K, v: AlertPreferences[K]) => setPrefs(p => ({ ...p, [k]: v }));
  const disabled = mode === 'loading';

  return <div className="tb-alerts">
    <section className="tb-alerts-hero" aria-labelledby="food-alerts-title">
      <div className="tb-frame">
        <h1 id="food-alerts-title">Food alerts</h1>
        <p>Choose which public food drops match your diet, your buildings, and your schedule.</p>
      </div>
    </section>
    <div className="tb-frame tb-alerts-layout">
      <section className="tb-alerts-settings" aria-labelledby="alerts-preferences-title">
        <h2 id="alerts-preferences-title">Your preferences</h2>
        {mode === 'local' && <p className="tb-alerts-notice" role="status">
          Account preferences are unavailable. You can save your settings in this browser.
        </p>}

        <fieldset className="tb-alerts-card" disabled={disabled}>
          <label className="tb-alerts-switch">
            <input type="checkbox" checked={prefs.notifications_enabled} onChange={e => set('notifications_enabled', e.target.checked)} />
            <span><strong>Send me food alerts</strong><br /><small>Off by default. You can turn this off at any time.</small></span>
          </label>
        </fieldset>

        <fieldset className="tb-alerts-card" disabled={disabled || !prefs.notifications_enabled}>
          <legend>Dietary needs</legend>
          <small>Leave all unselected to hear about any food. Selected: alert when a post has at least one of these.</small>
          <div className="tb-alerts-chips">
            {[...DIETARY_OPTIONS, ...prefs.dietary_tags.filter(t => !DIETARY_OPTIONS.includes(t.toLowerCase()))].map(tag =>
              <button type="button" key={tag} aria-pressed={prefs.dietary_tags.some(t => t.toLowerCase() === tag.toLowerCase())}
                onClick={() => set('dietary_tags', toggle(prefs.dietary_tags, tag))}>{tag}</button>)}
          </div>
          <form className="tb-alerts-inline" onSubmit={e => { e.preventDefault(); const t = customTag.trim().toLowerCase();
            if (t && !prefs.dietary_tags.includes(t)) set('dietary_tags', [...prefs.dietary_tags, t]); setCustomTag(''); }}>
            <input aria-label="Other dietary tag" placeholder="Other tag…" maxLength={40} value={customTag} onChange={e => setCustomTag(e.target.value)} />
            <button type="submit">Add</button>
          </form>
        </fieldset>

        <fieldset className="tb-alerts-card" disabled={disabled || !prefs.notifications_enabled}>
          <legend>Buildings</legend>
          <small>Leave all unchecked to hear about food anywhere on campus.</small>
          <div className="tb-alerts-grid">
            {ALERT_BUILDING_NAMES.map(name => <label key={name}>
              <input type="checkbox" checked={prefs.buildings.some(x => x.toLowerCase() === name.toLowerCase())}
                onChange={() => set('buildings', toggle(prefs.buildings, name))} /> {name}
            </label>)}
          </div>
        </fieldset>

        <fieldset className="tb-alerts-card" disabled={disabled || !prefs.notifications_enabled}>
          <legend>Quiet hours</legend>
          <small>No alerts between these times (campus time). Can run past midnight, e.g. 22:00–07:00.</small>
          <div className="tb-alerts-inline">
            <label>From <input type="time" value={prefs.quiet_start ?? ''} onChange={e => set('quiet_start', e.target.value || null)} /></label>
            <label>To <input type="time" value={prefs.quiet_end ?? ''} onChange={e => set('quiet_end', e.target.value || null)} /></label>
            {(prefs.quiet_start || prefs.quiet_end) && <button type="button" onClick={() => setPrefs(p => ({ ...p, quiet_start: null, quiet_end: null }))}>Clear</button>}
          </div>
          {quietError && <p className="tb-alerts-error" role="alert">{quietError}</p>}
        </fieldset>

        <div className="tb-alerts-actions">
          <button className="tb-alerts-save" onClick={save} disabled={disabled || !dirty || !!quietError}>
            {mode === 'local' ? 'Save in this browser' : 'Save preferences'}
          </button>
          {status && <span role="status">{status}</span>}
        </div>

      </section>
      <section className="tb-alerts-card tb-alerts-summary" aria-labelledby="alerts-preview-title">
        <h2 id="alerts-preview-title">Alert preview</h2>
        <p><small>
          See which current food drops match your preferences. No alerts are being sent yet.
          {source === 'demo' && ' Using demo listings because the posts API is not reachable yet.'}
        </small></p>
        {source === 'loading' ? <p>Loading…</p> : preview.length === 0 ? <p>No public food posted right now.</p> : <>
          <p><strong>{matches}</strong> of {preview.length} current post{preview.length === 1 ? '' : 's'} would alert you.</p>
          <ul className="tb-alerts-preview">{preview.map(({ post, decision }) =>
            <li key={post.id} className={decision.alert ? 'yes' : 'no'}>
              <span aria-hidden>{decision.alert ? '✓' : '–'}</span>
              <span><strong>{post.title}</strong> <small>{post.building} · {post.dietary_tags.join(', ') || 'no dietary tags'}</small>
                {!decision.alert && <small className="tb-alerts-reason"> — {decision.reason}</small>}</span>
            </li>)}</ul>
        </>}
      </section>
    </div>
  </div>;
}
