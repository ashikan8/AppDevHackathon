import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { DIETARY_PRESETS, FOOD_SUGGESTIONS, UMD_BUILDINGS } from './campus';
import type { FoodPost } from './types';
import { useAuth } from '../accounts/auth';
import { createPost, getPost, updatePost, type PostInput } from './api';
import { DEMO_ORG_ID, DEMO_ORG_NAME } from './mock';
import { readDemoPosts, writeDemoPosts } from './demoStore';
import './posts.css';

function localInput(date: Date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

function PostForm({ existing, demo, orgId }: { existing?: FoodPost; demo: boolean; orgId: string }) {
  const navigate = useNavigate();
  const [title, setTitle] = useState(existing?.title ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [food, setFood] = useState(existing?.food_type ?? '');
  const [building, setBuilding] = useState(existing?.building ?? '');
  const [room, setRoom] = useState(existing?.room ?? '');
  const [servings, setServings] = useState(existing?.estimated_servings?.toString() ?? '');
  const [tags, setTags] = useState<string[]>(existing?.dietary_tags ?? []);
  const [customTag, setCustomTag] = useState('');
  const [allergens, setAllergens] = useState(existing?.allergen_info ?? '');
  const [kind, setKind] = useState<FoodPost['post_type']>(existing?.post_type ?? 'leftover');
  const [starts, setStarts] = useState(() => localInput(existing ? new Date(existing.starts_at) : new Date()));
  const [expires, setExpires] = useState(() => localInput(existing ? new Date(existing.expires_at) : new Date(Date.now() + 60 * 60_000)));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const dashboard = demo ? '/dashboard?mode=demo' : '/dashboard?org=' + encodeURIComponent(orgId);

  function toggleTag(tag: string) {
    setTags((current) => current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag]);
  }

  function addCustomTag() {
    const value = customTag.trim();
    if (value) toggleTag(value);
    setCustomTag('');
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError('');
    const start = new Date(starts);
    const end = new Date(expires);
    if (!title.trim() || !food.trim() || !building.trim() || !description.trim()) {
      setError('Please complete the required fields.');
      return;
    }
    if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || end <= start || end.getTime() <= Date.now()) {
      setError('End time must be in the future and after the start time.');
      return;
    }
    const count = servings === '' ? null : Number(servings);
    if (count !== null && (!Number.isSafeInteger(count) || count < 0 || count > 2147483647)) {
      setError('Enter a whole number of estimated servings between 0 and 2,147,483,647.');
      return;
    }
    const extra = customTag.trim();
    const dietary = [...new Set([...tags, ...(extra ? [extra] : [])])];
    if (!demo) {
      const payload: PostInput = {
        organization_id: orgId,
        title: title.trim(), description: description.trim(), food_type: food.trim(),
        building: building.trim(), room: room.trim() || null, estimated_servings: count,
        dietary_tags: dietary, allergen_info: allergens.trim() || null, post_type: kind,
        visibility: existing?.visibility ?? 'public', starts_at: start.toISOString(), expires_at: end.toISOString(),
      };
      setBusy(true);
      try {
        if (existing) {
          const { organization_id: _org, ...changes } = payload;
          await updatePost(existing.id, changes);
        } else {
          await createPost(payload);
        }
        navigate(dashboard, { state: { notice: existing ? 'Food post updated.' : 'Food post published.' } });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not save food post.');
      } finally { setBusy(false); }
      return;
    }
    const current = readDemoPosts();
    const previous = existing ? current.find((post) => post.id === existing.id && post.organization_id === DEMO_ORG_ID) : undefined;
    if (existing && !previous) {
      setError('This demo post is no longer available to edit.');
      return;
    }
    const timestamp = new Date().toISOString();
    const post: FoodPost = {
      ...previous,
      id: previous?.id ?? crypto.randomUUID(),
      organization_id: DEMO_ORG_ID,
      organization_name: DEMO_ORG_NAME,
      title: title.trim(),
      description: description.trim(),
      food_type: food.trim(),
      building: building.trim(),
      room: room.trim() || null,
      estimated_servings: count,
      dietary_tags: dietary,
      allergen_info: allergens.trim() || null,
      post_type: kind,
      visibility: 'public',
      availability: previous?.availability ?? 'available',
      starts_at: start.toISOString(),
      expires_at: end.toISOString(),
      created_at: previous?.created_at ?? timestamp,
      updated_at: timestamp,
    };
    if (previous && previous.building !== post.building) {
      post.latitude = null;
      post.longitude = null;
    }
    const persisted = writeDemoPosts(previous ? current.map((item) => item.id === post.id ? post : item) : [post, ...current]);
    navigate(dashboard, {
      state: {
        notice: (existing ? 'Demo post updated.' : 'Demo post published.') + (persisted ? '' : ' Browser storage unavailable; changes last until reload.'),
      },
    });
  }

  return (
    <form className="tb-form" onSubmit={submit}>
      <section className="tb-form-section">
        <h2>1. Post details</h2>
        <div className="tb-type-picks" role="group" aria-label="Post type">
          <button type="button" aria-pressed={kind === 'leftover'} className={kind === 'leftover' ? 'tb-type-pick tb-type-on' : 'tb-type-pick'} onClick={() => setKind('leftover')}>
            <strong>Leftover food</strong>
            <span>Food remaining after a meeting or event</span>
          </button>
          <button type="button" aria-pressed={kind === 'event'} className={kind === 'event' ? 'tb-type-pick tb-type-on' : 'tb-type-pick'} onClick={() => setKind('event')}>
            <strong>Campus event</strong>
            <span>A public event where food will be available</span>
          </button>
        </div>
        <label>Title <span>*</span>
          <input required maxLength={160} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Pizza after the club meeting" />
          <small className="tb-count">{title.length}/160</small>
        </label>
        <label>Description <span>*</span>
          <textarea required maxLength={1000} rows={4} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Tell students what is available and where to collect it." />
          <small className="tb-count">{description.length}/1000</small>
        </label>
        <div className="tb-form-grid">
          <label>Food type <span>*</span>
            <input required maxLength={80} list="tb-foods" value={food} onChange={(event) => setFood(event.target.value)} placeholder="Pizza, snacks, sandwiches…" />
            <datalist id="tb-foods">{FOOD_SUGGESTIONS.map((item) => <option key={item} value={item} />)}</datalist>
          </label>
          <label>Estimated servings
            <input type="number" min="0" step="1" value={servings} onChange={(event) => setServings(event.target.value)} placeholder="Optional estimate" />
          </label>
        </div>
      </section>
      <section className="tb-form-section">
        <h2>2. Location & timing</h2>
        <div className="tb-form-grid">
          <label>Campus building <span>*</span>
            <input required list="tb-buildings" value={building} onChange={(event) => setBuilding(event.target.value)} maxLength={120} placeholder="e.g. Iribe Center" />
            <datalist id="tb-buildings">{UMD_BUILDINGS.map((item) => <option key={item} value={item} />)}</datalist>
          </label>
          <label>Room / pickup spot
            <input value={room} onChange={(event) => setRoom(event.target.value)} maxLength={120} placeholder="Optional" />
          </label>
        </div>
        <div className="tb-form-grid">
          <label>Starts at <span>*</span>
            <input required type="datetime-local" value={starts} onChange={(event) => setStarts(event.target.value)} />
          </label>
          <label>Expires at <span>*</span>
            <input required type="datetime-local" value={expires} onChange={(event) => setExpires(event.target.value)} />
          </label>
        </div>
        <small>Times use your device’s local timezone. Listings disappear from the public feed after expiration. Pickup is first come, first served — do not take reservations.</small>
      </section>
      <section className="tb-form-section">
        <h2>3. Dietary information</h2>
        <div className="tb-chip-row" role="group" aria-label="Dietary tags">
          {DIETARY_PRESETS.map((tag) => (
            <button key={tag} type="button" aria-pressed={tags.includes(tag)} className={tags.includes(tag) ? 'tb-chip tb-chip-on' : 'tb-chip'} onClick={() => toggleTag(tag)}>
              {tag}
            </button>
          ))}
          {tags.filter((tag) => !DIETARY_PRESETS.includes(tag)).map((tag) => (
            <button key={tag} type="button" className="tb-chip tb-chip-on" aria-pressed="true" onClick={() => toggleTag(tag)}>{tag}</button>
          ))}
        </div>
        <label>Add another tag
          <div className="tb-search-row">
            <input maxLength={80} value={customTag} onChange={(event) => setCustomTag(event.target.value)} placeholder="Optional custom tag" />
            <button type="button" className="tb-text-button" onClick={addCustomTag}>Add</button>
          </div>
        </label>
        <label>Allergen / ingredient notes
          <textarea maxLength={500} rows={3} value={allergens} onChange={(event) => setAllergens(event.target.value)} placeholder="Share known ingredients; do not guarantee allergen-free food." />
        </label>
      </section>
      {error && <p role="alert" className="tb-error">{error}</p>}
      <div className="tb-form-actions">
        <Link className="tb-button tb-button-outline" to={dashboard}>Cancel</Link>
        <button type="submit" className="tb-button" disabled={busy}>{busy ? 'Saving…' : existing ? (demo ? 'Save demo changes' : 'Save changes') : (demo ? 'Publish demo post' : 'Publish food post')}</button>
      </div>
    </form>
  );
}

export default function CreatePost() {
  const [params, setParams] = useSearchParams();
  const { officerOrgs } = useAuth();
  const id = params.get('edit');
  const demo = params.get('mode') === 'demo';
  const selected = officerOrgs.find(o => o.organization_id === params.get('org')) ?? officerOrgs[0];
  const [loaded, setLoaded] = useState<{ id: string; post: FoodPost } | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (demo || !id) return;
    let cancelled = false;
    setLoaded(null); setError(''); setLoading(true);
    getPost(id).then(post => { if (!cancelled) setLoaded({ id, post }); })
      .catch(err => { if (!cancelled) setError(err instanceof Error ? err.message : 'Could not retrieve post'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [id, demo, attempt]);
  const post = id ? (demo ? readDemoPosts().find(p => p.id === id && p.organization_id === DEMO_ORG_ID) : loaded?.id === id ? loaded.post : undefined) : undefined;
  const orgId = demo ? DEMO_ORG_ID : post?.organization_id ?? selected?.organization_id;
  const allowed = demo || (!!orgId && officerOrgs.some(o => o.organization_id === orgId));
  const dashboard = demo ? '/dashboard?mode=demo' : '/dashboard' + (orgId ? '?org=' + encodeURIComponent(orgId) : '');
  return (
    <div className="tb-posts">
      <Link className="tb-back" to={dashboard}>← Dashboard</Link>
      <div className="tb-page-title">
        <span className="tb-kicker tb-muted">ORGANIZATION TOOLS</span>
        <h1>{id ? 'Edit food post' : 'Share food with campus'}</h1>
        <p>Help students find food and reduce waste at your next event. Public posts are visible until they expire or run out.</p>
      </div>
      {demo ? <p className="tb-notice">Demo mode · No real food is published. Changes are local to this browser.</p> :
        !id && officerOrgs.length > 0 && <section className="tb-form-section"><label>Posting as <select value={selected?.organization_id} onChange={e => setParams({ org: e.target.value })}>{officerOrgs.map(o => <option key={o.organization_id} value={o.organization_id}>{o.organization_name}</option>)}</select></label></section>}
      {id && !demo && (loading || (!post && !error)) ? <div className="tb-empty" role="status">Loading food post…</div> :
        id && !demo && error ? <div className="tb-empty" role="alert"><p>{error}</p><button className="tb-button" onClick={() => setAttempt(a => a+1)}>Retry</button></div> :
        id && !post ? <div className="tb-empty"><h2>Post not found</h2><Link to={dashboard}>Return to dashboard</Link></div> :
        !allowed || !orgId ? <div className="tb-empty"><h2>Organization officers only</h2><Link to="/account">Manage your organizations</Link></div> :
        <PostForm key={`${demo}:${id ?? 'new'}:${orgId}`} existing={post} demo={demo} orgId={orgId} />}
    </div>
  );
}
