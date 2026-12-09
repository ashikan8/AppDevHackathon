import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import FoodCard from './FoodCard';
import CampusMapPreview from './CampusMapPreview';
import { Icon, Mark, type IconName } from './FeedIcons';
import { getPublicPosts } from './api';
import { DIETARY_PRESETS, FOOD_SUGGESTIONS } from './campus';
import { isPublicActive, useClock, useDemoPosts } from './demoStore';
import type { FoodPost } from './types';
import mallPhoto from './images/figma-mckeldin.webp';
import './posts.css';
import './discover.css';

type Tab = 'all' | 'now' | 'upcoming';
const photoSource = 'https://commons.wikimedia.org/wiki/File:McKeldin_Library_Mall_University_Maryland_College_Park.jpg';
const photoLicense = 'https://creativecommons.org/licenses/by-sa/4.0/';
const eventDate = new Intl.DateTimeFormat('en-US', {
  weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
  timeZone: 'America/New_York',
});

function unique(values: string[]) {
  return [...new Set(values)].filter(Boolean).sort();
}

function Filter({ label, value, options, onChange, icon }: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  icon: IconName;
}) {
  return (
    <label className="tb-discover-filter">
      <Icon name={icon} />
      <select aria-label={label} value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">{label}</option>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      <Icon name="ChevronDown" size={14} />
    </label>
  );
}

const optionsFor = (values: string[]) => unique(values).map((value) => ({ value, label: value }));

export default function Feed() {
  const demo = useDemoPosts();
  const now = useClock();
  const [params, setParams] = useSearchParams();
  const mode = params.get('mode') === 'demo' ? 'demo' : 'live';
  const setMode = (next: 'demo' | 'live') => setParams(next === 'demo' ? { mode: 'demo' } : {}, { replace: true });
  const [live, setLive] = useState<FoodPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<Tab>('now');
  const [building, setBuilding] = useState('');
  const [food, setFood] = useState('');
  const [diet, setDiet] = useState('');
  const [kind, setKind] = useState('');
  const [saved, setSaved] = useState<Set<string>>(() => new Set());
  const [savedOnly, setSavedOnly] = useState(false);
  const discover = useRef<HTMLElement>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setLive(await getPublicPosts());
    } catch (err) {
      setLive([]);
      setError((err instanceof Error ? err.message : 'Could not reach the food feed API.') + ' Try again or explicitly switch to demo data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (mode !== 'live') return;
    void refresh();
    const timer = window.setInterval(() => { void refresh(); }, 30_000);
    return () => window.clearInterval(timer);
  }, [mode, refresh]);

  const active = useMemo(
    () => (mode === 'demo' ? demo : live).filter((post) => isPublicActive(post, now)),
    [demo, live, mode, now],
  );

  const results = active.filter((post) => {
    const q = query.trim().toLowerCase();
    const upcoming = Date.parse(post.starts_at) > now;
    const haystack = [post.title, post.description, post.organization_name, post.building, post.room, post.food_type, ...post.dietary_tags].join(' ').toLowerCase();
    return (!q || haystack.includes(q))
      && (tab === 'all' || (tab === 'upcoming' ? upcoming : !upcoming))
      && (!building || post.building === building)
      && (!food || post.food_type === food)
      && (!diet || post.dietary_tags.includes(diet))
      && (!kind || post.post_type === kind)
      && (!savedOnly || saved.has(`${mode}:${post.id}`));
  }).sort((a, b) => {
    const aUpcoming = Date.parse(a.starts_at) > now;
    const bUpcoming = Date.parse(b.starts_at) > now;
    return Number(aUpcoming) - Number(bUpcoming) ||
      (aUpcoming ? Date.parse(a.starts_at) - Date.parse(b.starts_at) : Date.parse(a.expires_at) - Date.parse(b.expires_at));
  });

  const current = active.filter((post) => Date.parse(post.starts_at) <= now);
  const upcoming = active.filter((post) => Date.parse(post.starts_at) > now);
  const upcomingEvents = upcoming.filter((post) => post.post_type === 'event')
    .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  const servings = current.reduce((sum, post) => sum + (post.estimated_servings ?? 0), 0);
  const popularLocations = [...new Set(current.map((post) => post.building))].slice(0, 3);
  const buildings = optionsFor(active.map((post) => post.building));
  if (building && !buildings.some((option) => option.value === building)) buildings.push({ value: building, label: building });
  const foodChips = unique(active.map((post) => post.food_type)).slice(0, 6);
  const dietChips = DIETARY_PRESETS.filter((tag) => active.some((post) => post.dietary_tags.includes(tag)));
  const filtersOn = Boolean(query || building || food || diet || kind || savedOnly);

  const reset = () => {
    setQuery('');
    setBuilding('');
    setFood('');
    setDiet('');
    setKind('');
    setSavedOnly(false);
  };

  function focusFeed() {
    discover.current?.focus({ preventScroll: true });
    discover.current?.scrollIntoView();
  }

  function pickLocation(name: string) {
    reset();
    setBuilding(name);
    setTab('now');
    focusFeed();
  }

  function viewUpcoming(post?: FoodPost) {
    reset();
    setTab('upcoming');
    if (post) setQuery(post.title);
    focusFeed();
  }

  function toggleSaved(id: string) {
    const key = `${mode}:${id}`;
    setSaved((previous) => {
      const next = new Set(previous);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  return (
    <div className="tb-posts tb-feed">
      <section className="tb-discover-hero" aria-labelledby="tb-hero-title">
        <img src={mallPhoto} alt="McKeldin Library and the lawn at the University of Maryland" fetchPriority="high" />
        <div className="tb-frame tb-discover-hero-content">
          <p className="tb-hero-eyebrow"><span /> The campus food network</p>
          <h1 id="tb-hero-title">Good food.<br />Great campus.<br /><span>Less waste.</span></h1>
          <p className="tb-hero-summary">Discover free food and never miss another bite at Maryland.</p>
          <div className="tb-hero-actions">
            <button className="tb-button" type="button" onClick={focusFeed}>Explore Food <Icon name="ArrowDown" size={17} /></button>
            <Link className="tb-button tb-button-ghost" to={mode === 'demo' ? '/posts/create?mode=demo' : '/posts/create'}><Icon name="Plus" size={17} /> Share Food</Link>
          </div>
          <p className="tb-byline"><Mark /> Built by Terps, for Terps.</p>
          <a className="tb-photo-caption" href={photoSource}><Icon name="MapPin" size={14} /> McKeldin Mall <Icon name="ArrowUpRight" size={13} /></a>
        </div>
      </section>

      <div className="tb-campus-pulse">
        <div className="tb-frame">
          <span className="tb-pulse-title"><i /> Campus pulse</span>
          <span><strong>{current.length}</strong> {current.length === 1 ? 'drop' : 'drops'} {mode === 'demo' ? 'in demo' : 'live now'}</span>
          <span className="tb-pulse-servings"><strong>{servings}</strong> estimated servings</span>
          <span className="tb-pulse-place"><Icon name="MapPin" size={14} /> College Park, MD</span>
        </div>
      </div>

      <section className="tb-frame tb-discover" ref={discover} tabIndex={-1} aria-labelledby="tb-discover-title">
        <div className="tb-listings">
          <div className="tb-discover-heading">
            <div>
              <p className="tb-feed-eyebrow"><Icon name="ArrowDownRight" size={14} /> The feed</p>
              <h2 id="tb-discover-title">Discover Food</h2>
              <p>Free food, fresh drops, and good reasons to get across campus.</p>
            </div>
            <select aria-label="Feed data source" value={mode} onChange={(event) => { setMode(event.target.value as 'demo' | 'live'); reset(); }}>
              <option value="demo">Demo data</option>
              <option value="live">Live API</option>
            </select>
          </div>
          <label className="tb-discover-search">
            <Icon name="Search" size={18} />
            <input type="search" aria-label="Search food, organizations, or locations" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search food, orgs, or locations..." />
          </label>
          <div className="tb-discover-tools">
            <div className="tb-time-switch" role="group" aria-label="Food availability">
              <button type="button" aria-pressed={tab === 'now'} onClick={() => setTab('now')}>Available Now <span>{current.length}</span></button>
              <button type="button" aria-pressed={tab === 'upcoming'} onClick={() => setTab('upcoming')}>Upcoming <span>{upcoming.length}</span></button>
              <button type="button" aria-pressed={tab === 'all'} onClick={() => setTab('all')}>All</button>
            </div>
            <div className="tb-discover-filters">
              <Filter label="Location" icon="MapPin" value={building} onChange={setBuilding} options={buildings} />
              <Filter label="Dietary" icon="Leaf" value={diet} onChange={setDiet} options={optionsFor(active.flatMap((post) => post.dietary_tags))} />
              <Filter label="Food Type" icon="Utensils" value={food} onChange={setFood} options={optionsFor([...active.map((post) => post.food_type), ...FOOD_SUGGESTIONS])} />
              <details className="tb-more-filters">
                <summary>More</summary>
                <div>
                  <Filter label="Post type" icon="CalendarDays" value={kind} onChange={setKind} options={[{ value: 'leftover', label: 'Leftovers' }, { value: 'event', label: 'Event' }]} />
                  <label className="tb-saved-filter"><input type="checkbox" checked={savedOnly} onChange={(event) => setSavedOnly(event.target.checked)} /> Bookmarked this visit</label>
                  <div className="tb-chip-row" aria-label="Quick filters">
                    {foodChips.map((item) => <button key={item} type="button" aria-pressed={food === item} className="tb-chip" onClick={() => setFood(food === item ? '' : item)}>{item}</button>)}
                    {dietChips.map((item) => <button key={item} type="button" aria-pressed={diet === item} className="tb-chip" onClick={() => setDiet(diet === item ? '' : item)}>{item}</button>)}
                  </div>
                </div>
              </details>
            </div>
          </div>
          <div className="tb-feed-info">
            <span aria-live="polite">{results.length} {results.length === 1 ? 'post' : 'posts'}{mode === 'demo' ? ' · Demo listings' : ''}</span>
            {filtersOn && <button type="button" className="tb-text-button" onClick={reset}>Clear filters</button>}
            {mode === 'live' && <button type="button" className="tb-text-button" disabled={loading} onClick={() => void refresh()}>Refresh</button>}
          </div>

          <div className="tb-discover-results">
            {mode === 'live' && error ? (
              <div className="tb-empty" role="alert">{error}</div>
            ) : mode === 'live' && loading && !live.length ? (
              <div className="tb-empty" role="status">Loading food posts…</div>
            ) : results.length ? (
              results.map((post) => <FoodCard key={`${mode}:${post.id}`} post={post} now={now} demo={mode === 'demo'} saved={saved.has(`${mode}:${post.id}`)} onSave={() => toggleSaved(post.id)} />)
            ) : (
              <div className="tb-empty">
                <Icon name="Search" size={23} />
                <h3>No matching food drops</h3>
                <p>{filtersOn ? 'Try a different search or clear your filters.' : 'Check back later for more food on campus.'}</p>
                {filtersOn && <button type="button" className="tb-button tb-button-outline" onClick={reset}>Clear filters</button>}
              </div>
            )}
          </div>
          <p className="tb-footnote">Pickup is first come, first served. Ask organizers about allergens and check availability before heading out.</p>
        </div>

        <aside className="tb-discover-sidebar" aria-label="Around campus">
          <section className="tb-sidebar-card">
            <div className="tb-sidebar-heading">
              <h2><Icon name="MapPin" size={18} /> Campus Map</h2>
              <Link to="/map">Open map <Icon name="ArrowUpRight" size={15} /></Link>
            </div>
            <CampusMapPreview onPick={pickLocation} active={building} />
            <div className="tb-popular">
              <h3>Popular locations</h3>
              {popularLocations.map((name) => (
                <button className="tb-sidebar-row" type="button" key={name} onClick={() => pickLocation(name)}>
                  <i /><strong>{name}</strong><span>{current.filter((post) => post.building === name).length} {mode === 'demo' ? 'demo' : 'live'}</span><Icon name="ArrowUpRight" size={13} />
                </button>
              ))}
              {!popularLocations.length && <p>No current pickups.</p>}
            </div>
          </section>
          <section className="tb-sidebar-card tb-sidebar-events">
            <div className="tb-sidebar-heading">
              <h2><Icon name="CalendarDays" size={18} /> Upcoming Events</h2>
              <button type="button" onClick={() => viewUpcoming()}>View all <Icon name="ArrowRight" size={14} /></button>
            </div>
            {upcomingEvents.slice(0, 2).map((post) => (
              <button key={post.id} className="tb-event-row" type="button" onClick={() => viewUpcoming(post)}>
                <strong>{post.title}</strong>
                <time dateTime={post.starts_at}>{eventDate.format(new Date(post.starts_at))}</time>
              </button>
            ))}
            {!upcomingEvents.length && <p>No upcoming events.</p>}
          </section>
          <section className="tb-sidebar-card tb-sidebar-alerts">
            <h2><Icon name="Bell" size={18} /> Your Alerts</h2>
            <p>Get notified about the foods and campus spots you care about.</p>
            <Link to="/preferences">Set up alerts <Icon name="ArrowRight" size={15} /></Link>
          </section>
        </aside>
      </section>
      <footer className="tb-discover-footer">
        <div className="tb-frame">
          <span><Mark /> TerpBites · Built by Terps, for Terps.</span>
          <span>Campus photo by <a href={photoSource}>Blacktupelo</a> (<a href={photoLicense}>CC BY-SA 4.0</a>, resized and cropped for display)</span>
          {mode === 'demo' && <small className="tb-food-credits">
            Illustrative demo photos: <a href="https://commons.wikimedia.org/wiki/File:Pizza_in_a_box.jpg">Pizza by cyclonebill</a> (<a href="https://creativecommons.org/licenses/by-sa/2.0/">CC BY-SA 2.0</a>) and <a href="https://commons.wikimedia.org/wiki/File:Assortment_of_breads_and_pastries.jpg">Pastries by Daniel Sone / National Cancer Institute</a> (public domain). Resized, converted to WebP, and cropped for display.
          </small>}
        </div>
      </footer>
    </div>
  );
}
