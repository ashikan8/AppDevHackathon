import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { useAuth } from '../accounts/auth';
import DashboardAvailability from '../availability/DashboardAvailability';
import { deletePost, getOrganizationPosts } from './api';
import { DEMO_ORG_ID, DEMO_ORG_NAME, mockPosts } from './mock';
import { readDemoPosts, timeLabel, useClock, useDemoPosts, writeDemoPosts } from './demoStore';
import type { FoodPost } from './types';
import './posts.css';

export default function Dashboard() {
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const { officerOrgs } = useAuth();
  const demo = params.get('mode') === 'demo';
  const org = officerOrgs.find(o => o.organization_id === params.get('org')) ?? officerOrgs[0];
  const orgId = org?.organization_id;
  const [notice, setNotice] = useState<string>(typeof location.state?.notice === 'string' ? location.state.notice : '');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'active' | 'ended'>('all');
  const [query, setQuery] = useState('');
  const [live, setLive] = useState<{orgId: string; posts: FoodPost[]} | null>(null);
  const now = useClock();
  const demoPosts = useDemoPosts();
  const refresh = useCallback(async (signal?: {cancelled: boolean}) => {
    if (demo || !orgId) return;
    setLoading(true); setError('');
    try {
      const posts = await getOrganizationPosts(orgId);
      if (!signal?.cancelled) setLive({orgId, posts});
    } catch (err) {
      if (!signal?.cancelled) { setLive(null); setError(err instanceof Error ? err.message : 'Unable to load posts'); }
    } finally { if (!signal?.cancelled) setLoading(false); }
  }, [demo, orgId]);
  useEffect(() => {
    const signal = {cancelled:false};
    if (!demo && orgId) void refresh(signal);
    return () => { signal.cancelled = true; };
  }, [demo, orgId, refresh]);

  const posts = demo ? demoPosts.filter(p => p.organization_id === DEMO_ORG_ID) : live?.orgId === orgId ? live?.posts ?? [] : [];
  const isEnded = (post: FoodPost) => post.availability === 'gone' || Date.parse(post.expires_at) <= now;
  const active = posts.filter(post => !isEnded(post));
  const upcoming = active.filter(post => Date.parse(post.starts_at) > now);
  const visible = posts.filter(post => filter === 'all' || (filter === 'ended' ? isEnded(post) : !isEnded(post)))
    .filter(post => !query.trim() || [post.title, post.food_type, post.building, post.description].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a,b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  const createPath = '/posts/create?' + (demo ? 'mode=demo' : 'org=' + encodeURIComponent(orgId ?? ''));

  async function remove(post: FoodPost) {
    if (deleting || !window.confirm(demo ? 'Delete this demo post?' : 'Permanently delete this food post?')) return;
    setDeleting(post.id); setError(''); setNotice('');
    try {
      if (demo) {
        const saved = writeDemoPosts(readDemoPosts().filter(p => !(p.id === post.id && p.organization_id === DEMO_ORG_ID)));
        setNotice('Demo post deleted.' + (saved ? '' : ' Browser storage unavailable; changes last until reload.'));
      } else {
        await deletePost(post.id);
        setLive(old => old ? {...old, posts: old.posts.filter(p => p.id !== post.id)} : old);
        setNotice('Food post deleted.');
        await refresh();
      }
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to delete post'); }
    finally { setDeleting(null); }
  }

  function resetStarter() {
    if (!window.confirm('Replace local demo posts with starter listings? Your local demo posts will be removed.')) return;
    const saved = writeDemoPosts(mockPosts);
    setNotice('Starter demo listings restored.' + (saved ? '' : ' Browser storage unavailable; changes last until reload.'));
  }

  return (
    <div className="tb-posts">
      <section className="tb-hero tb-dashboard-hero">
        <span className="tb-kicker">ORGANIZATION SPACE</span>
        <h1>Manage your food posts</h1>
        <p>{demo ? DEMO_ORG_NAME : org?.organization_name ?? 'Your organization'} · Share what’s left and help students find your events. Pickup stays first come, first served.</p>
        {(demo || orgId) && <Link className="tb-button tb-button-white" to={createPath}>+ Create food post</Link>}
      </section>
      <div className="tb-toolbar">
        <label>Data source <select value={demo ? 'demo' : 'live'} disabled={!!deleting} onChange={e => {setNotice(''); setError(''); setParams(e.target.value === 'demo' ? {mode:'demo'} : {});}}><option value="live">Live API</option><option value="demo">Demo data (local only)</option></select></label>
        {!demo && officerOrgs.length > 0 && <label>Organization <select disabled={!!deleting} value={orgId} onChange={e => {setNotice(''); setError(''); setParams({org:e.target.value});}}>{officerOrgs.map(o => <option key={o.organization_id} value={o.organization_id}>{o.organization_name}</option>)}</select></label>}
      </div>
      {demo && <p className="tb-notice">Demo dashboard · Changes are local to this browser. No real food is published.</p>}
      {!demo && !orgId && <p className="tb-notice">Register an organization from your <Link to="/account">account</Link> to manage food posts.</p>}
      {notice && <p className="tb-success" role="status">{notice} <button type="button" className="tb-text-button" onClick={() => setNotice('')}>Dismiss</button></p>}
      {error && <p className="tb-error" role="alert">{error} {!demo && <button type="button" className="tb-text-button" onClick={() => void refresh()}>Retry</button>}</p>}
      <div className="tb-stats">
        <div><span>Active listings (including upcoming)</span><strong>{!demo && (loading || error) ? '—' : active.length}</strong></div>
        <div><span>Upcoming listings</span><strong>{!demo && (loading || error) ? '—' : upcoming.length}</strong></div>
        <div><span>Ended listings</span><strong>{!demo && (loading || error) ? '—' : posts.length - active.length}</strong></div>
      </div>
      <div className="tb-toolbar"><h2>Your posts</h2><div className="tb-toolbar-actions">
        {demo ? <button type="button" className="tb-text-button" onClick={resetStarter}>Reset starter demo</button> : <button type="button" className="tb-text-button" disabled={loading || !orgId || !!deleting} onClick={() => void refresh()}>Refresh</button>}
        <Link className="tb-button tb-button-outline" to={demo ? '/?mode=demo' : '/'}>View feed</Link>
      </div></div>
      <div className="tb-search"><label htmlFor="tb-dash-search">Search your listings</label><input id="tb-dash-search" type="search" placeholder="Search by title, food or building" value={query} onChange={e => setQuery(e.target.value)} /></div>
      <div className="tb-tabs" aria-label="Filter organization posts">
        {(['all','active','ended'] as const).map(item => <button key={item} type="button" aria-pressed={filter === item} className={filter === item ? 'tb-active' : ''} onClick={() => setFilter(item)}>{item === 'all' ? 'All posts' : item === 'active' ? 'Active' : 'Ended'}</button>)}
      </div>
      {!demo && loading ? <div className="tb-empty" role="status">Loading organization posts…</div> : !demo && error && !live ? null : visible.length === 0 ? (
        <div className="tb-empty"><h3>No matching posts</h3><p>Create a public leftover or event post for students to find in the feed.</p>{(demo || orgId) && <Link className="tb-button" to={createPath}>Create a food post</Link>}</div>
      ) : visible.map(post => (
        <article className="tb-card tb-manage" key={post.id}>
          <div><span className="tb-kicker tb-muted">{post.post_type === 'event' ? 'EVENT' : 'LEFTOVERS'}</span><h3>{post.title}</h3>
            <p>{post.food_type} · {post.building}{post.room ? ` · ${post.room}` : ''} · {timeLabel(post, now)} · {post.estimated_servings == null ? 'Servings unknown' : `~${post.estimated_servings} servings`}</p>
            <p className="tb-manage-copy">{post.description}</p></div>
          <div className="tb-manage-actions"><Link className="tb-button tb-button-outline" to={createPath + '&edit=' + encodeURIComponent(post.id)}>Edit</Link><button type="button" className="tb-button tb-button-danger" disabled={!!deleting} onClick={() => void remove(post)}>{deleting === post.id ? 'Deleting…' : 'Delete'}</button></div>
        </article>
      ))}
      <div className="tb-integration"><DashboardAvailability /></div>
    </div>
  );
}
