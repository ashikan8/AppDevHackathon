import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import DashboardAvailability from '../availability/DashboardAvailability';
import { DEMO_ORG_ID, DEMO_ORG_NAME, mockPosts } from './mock';
import { readDemoPosts, timeLabel, useClock, useDemoPosts, writeDemoPosts } from './demoStore';
import type { FoodPost } from './types';
import './posts.css';

export default function Dashboard() {
  const location = useLocation();
  const [notice, setNotice] = useState<string>(typeof location.state?.notice === 'string' ? location.state.notice : '');
  const [filter, setFilter] = useState<'all' | 'active' | 'ended'>('all');
  const [query, setQuery] = useState('');
  const now = useClock();
  const posts = useDemoPosts().filter((post) => post.organization_id === DEMO_ORG_ID);
  const isEnded = (post: FoodPost) => post.availability === 'gone' || Date.parse(post.expires_at) <= now;
  const active = posts.filter((post) => !isEnded(post));
  const upcoming = active.filter((post) => Date.parse(post.starts_at) > now);
  const visible = posts
    .filter((post) => filter === 'all' || (filter === 'ended' ? isEnded(post) : !isEnded(post)))
    .filter((post) => {
      const q = query.trim().toLowerCase();
      return !q || [post.title, post.food_type, post.building, post.description].join(' ').toLowerCase().includes(q);
    })
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));

  function remove(post: FoodPost) {
    if (!window.confirm('Delete this demo post?')) return;
    const saved = writeDemoPosts(readDemoPosts().filter((item) => !(item.id === post.id && item.organization_id === DEMO_ORG_ID)));
    setNotice('Demo post deleted.' + (saved ? '' : ' Browser storage unavailable; changes last until reload.'));
  }

  function resetStarter() {
    if (!window.confirm('Replace local demo posts with the starter listings? Demo posts you created in this browser will be removed.')) return;
    const saved = writeDemoPosts(mockPosts);
    setNotice('Starter demo listings restored.' + (saved ? '' : ' Browser storage unavailable; changes last until reload.'));
  }

  return (
    <div className="tb-posts">
      <section className="tb-hero tb-dashboard-hero">
        <span className="tb-kicker">ORGANIZATION SPACE</span>
        <h1>Manage your food posts</h1>
        <p>{DEMO_ORG_NAME} · Share what’s left and help students find your events. Pickup stays first come, first served.</p>
        <Link className="tb-button tb-button-white" to="/posts/create">+ Create food post</Link>
      </section>
      <p className="tb-notice">Demo dashboard · Changes are local to this browser. Real officer permissions and database persistence are pending.</p>
      {notice && (
        <p className="tb-success" role="status">
          {notice} <button type="button" className="tb-text-button" onClick={() => setNotice('')}>Dismiss</button>
        </p>
      )}
      <div className="tb-stats">
        <div><span>Active listings</span><strong>{active.length}</strong></div>
        <div><span>Upcoming events</span><strong>{upcoming.length}</strong></div>
        <div><span>Ended listings</span><strong>{posts.length - active.length}</strong></div>
      </div>
      <div className="tb-toolbar">
        <h2>Your posts</h2>
        <div className="tb-toolbar-actions">
          <button type="button" className="tb-text-button" onClick={resetStarter}>Reset starter demo</button>
          <Link className="tb-button tb-button-outline" to="/">View feed</Link>
        </div>
      </div>
      <div className="tb-search">
        <label htmlFor="tb-dash-search">Search your listings</label>
        <input id="tb-dash-search" type="search" placeholder="Search by title, food or building" value={query} onChange={(event) => setQuery(event.target.value)} />
      </div>
      <div className="tb-tabs" aria-label="Filter organization posts">
        {(['all', 'active', 'ended'] as const).map((item) => (
          <button key={item} type="button" aria-pressed={filter === item} className={filter === item ? 'tb-active' : ''} onClick={() => setFilter(item)}>
            {item === 'all' ? 'All posts' : item === 'active' ? 'Active' : 'Ended'}
          </button>
        ))}
      </div>
      {visible.length === 0 ? (
        <div className="tb-empty">
          <h3>No posts here yet</h3>
          <p>Create a public leftover or event post for students to find in the feed.</p>
          <Link className="tb-button" to="/posts/create">Create a demo post</Link>
        </div>
      ) : visible.map((post) => (
        <article className="tb-card tb-manage" key={post.id}>
          <div>
            <span className="tb-kicker tb-muted">{post.post_type === 'event' ? 'EVENT' : 'LEFTOVERS'}</span>
            <h3>{post.title}</h3>
            <p>{post.food_type} · {post.building}{post.room ? ` · ${post.room}` : ''} · {timeLabel(post, now)}</p>
            <p className="tb-manage-copy">{post.description}</p>
          </div>
          <div className="tb-manage-actions">
            <Link className="tb-button tb-button-outline" to={'/posts/create?edit=' + encodeURIComponent(post.id)}>Edit</Link>
            <button type="button" className="tb-button tb-button-danger" onClick={() => remove(post)}>Delete</button>
          </div>
        </article>
      ))}
      <div className="tb-integration">
        <DashboardAvailability />
      </div>
    </div>
  );
}
