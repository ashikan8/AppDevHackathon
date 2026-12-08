import { useCallback, useMemo, useRef, useState } from 'react';
import type { FoodPost } from '../posts/types';
import { CAMPUS_BUILDINGS, findBuilding, inCampusBounds } from './campusBuildings';
import { distanceMeters, metersPerPixel, walkLabel } from './geo';
import LocationConsent from './LocationConsent';
import TileMap, { type FocusRequest, type Project } from './TileMap';
import { isUpcoming, isVisiblePublicPost, usePublicPosts } from './usePublicPosts';
import { useUserLocation, type UserPosition } from './useUserLocation';
import './map.css';

// Person 4. Campus map of public food posts drawn on OpenStreetMap tiles, with zoom and
// pan (TileMap.tsx). Pins use only the location an organization published. A student's
// own position is shown only if they opt in, and it never leaves their browser.

interface Located { post: FoodPost; approximate: boolean; lat: number; lng: number; }

function hasCoords(p: FoodPost): p is FoodPost & { latitude: number; longitude: number } {
  return typeof p.latitude === 'number' && typeof p.longitude === 'number'
    && Number.isFinite(p.latitude) && Number.isFinite(p.longitude);
}

function locate(posts: FoodPost[]) {
  const located: Located[] = [];
  const unplaced: FoodPost[] = [];
  for (const post of posts) {
    if (hasCoords(post) && inCampusBounds(post.latitude, post.longitude)) {
      located.push({ post, approximate: false, lat: post.latitude, lng: post.longitude });
    } else {
      const b = hasCoords(post) ? undefined : findBuilding(post.building);
      if (b) located.push({ post, approximate: true, lat: b.latitude, lng: b.longitude });
      else unplaced.push(post);
    }
  }
  return { located, unplaced };
}

/** Screen positions, nudging pins that would sit on top of each other at this zoom. */
function layout(items: Located[], project: Project) {
  const perSpot = new Map<string, number>();
  return items.map(item => {
    const { x, y } = project(item.lat, item.lng);
    const key = `${Math.round(x / 12)}:${Math.round(y / 12)}`;
    const n = perSpot.get(key) ?? 0;
    perSpot.set(key, n + 1);
    return { item, x: x + n * 18, y: y - n * 8 };
  });
}

const timeFmt = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const distanceTo = (me: UserPosition | null, item: Located) => me ? distanceMeters(me, item) : null;

function PostDetail({ item, now, me, onClose }: { item: Located; now: number; me: UserPosition | null; onClose: () => void }) {
  const { post } = item;
  const osm = `https://www.openstreetmap.org/?mlat=${item.lat}&mlon=${item.lng}#map=18/${item.lat}/${item.lng}`;
  const dist = distanceTo(me, item);
  return <aside className="tb-map-detail" aria-live="polite">
    <button className="tb-map-close" onClick={onClose} aria-label="Close details">×</button>
    <small>{post.organization_name} · {post.post_type === 'event' ? 'Event' : 'Leftovers'}</small>
    <h2>{post.title}</h2>
    <p>{post.building}{post.room ? `, ${post.room}` : ''}{item.approximate && <em> (pin placed at building, approximate)</em>}</p>
    <p>
      <span className={`tb-map-badge tb-map-${post.availability}`}>{post.availability === 'low' ? 'Running low' : 'Available'}</span>{' '}
      {isUpcoming(post, now) ? `Starts ${timeFmt(post.starts_at)}` : `Until ${timeFmt(post.expires_at)}`}
      {dist !== null && <> · {walkLabel(dist)}</>}
    </p>
    <p>{post.estimated_servings ?? 'Unknown'} estimated servings (not guaranteed) · First come, first served</p>
    {post.dietary_tags.length > 0 && <p><small>{post.dietary_tags.join(' · ')}</small></p>}
    <a href={osm} target="_blank" rel="noreferrer">Open in OpenStreetMap ↗</a>
  </aside>;
}

function LocationMessage({ status, me }: { status: string; me: UserPosition | null }) {
  if (status === 'locating') return <p className="tb-map-hint" role="status">Finding your location…</p>;
  if (status === 'denied') return <p className="tb-map-hint" role="status">Location is blocked for this site in your browser. To use it, allow location in your browser's site settings, then press "Show my location" again.</p>;
  if (status === 'unavailable') return <p className="tb-map-hint" role="status">This browser can't share a location.</p>;
  if (status === 'error') return <p className="tb-map-hint" role="status">Couldn't get your location right now. Try again in a moment.</p>;
  if (status === 'on' && me && !inCampusBounds(me.lat, me.lng)) {
    const km = distanceMeters(me, { lat: 38.986, lng: -76.943 }) / 1000;
    return <p className="tb-map-hint" role="status">You're about {km < 10 ? km.toFixed(1) : Math.round(km)} km from campus, outside this map. Walking times are still shown.</p>;
  }
  return null;
}

export default function CampusMap() {
  const { posts, source, error, loadDemo } = usePublicPosts();
  const { consent, status, position, setConsent } = useUserLocation();
  const [showUpcoming, setShowUpcoming] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [promptOpen, setPromptOpen] = useState(false);
  const [tilesFailed, setTilesFailed] = useState(false);
  const [focus, setFocus] = useState<FocusRequest | null>(null);
  const focusId = useRef(0);
  const now = Date.now();

  const visible = useMemo(
    () => posts.filter(p => isVisiblePublicPost(p, now) && (showUpcoming || !isUpcoming(p, now))),
    [posts, showUpcoming],
  );
  const { located, unplaced } = useMemo(() => locate(visible), [visible]);
  const listed = useMemo(() => position
    ? [...located].sort((a, b) => distanceTo(position, a)! - distanceTo(position, b)!)
    : located, [located, position]);
  const selected = located.find(p => p.post.id === selectedId) ?? null;
  const showPrompt = consent === null || promptOpen;
  const meOnCampus = position && inCampusBounds(position.lat, position.lng) ? position : null;

  const allow = () => { setPromptOpen(false); setConsent('granted'); };
  const decline = () => { setPromptOpen(false); if (consent !== 'granted') setConsent('declined'); };
  const flyTo = useCallback((lat: number, lng: number, zoom?: number) => setFocus({ id: ++focusId.current, center: { lat, lng }, zoom }), []);
  const select = (item: Located) => { setSelectedId(item.post.id); flyTo(item.lat, item.lng, 17); };

  return <div className="tb-map">
    {showPrompt && <LocationConsent onAllow={allow} onDecline={decline} />}
    <h1>Campus map</h1>
    {source === 'demo' && <p className="tb-map-notice" role="status">
      Demo data — these are invented listings, not real food.{error && <> The posts API isn't reachable yet ({error}).</>}
    </p>}
    {source === 'loading' && <p role="status">Loading food posts…</p>}

    <div className="tb-map-toolbar">
      <label><input type="checkbox" checked={showUpcoming} onChange={e => setShowUpcoming(e.target.checked)} /> Show upcoming events</label>
      {status === 'on' || status === 'locating'
        ? <button onClick={() => setConsent('declined')}>Hide my location</button>
        : <button onClick={() => setPromptOpen(true)}>📍 Show my location</button>}
    </div>
    <LocationMessage status={status} me={position} />
    <div className="tb-map-legend">
      <span><i className="tb-dot tb-map-available" /> Available</span>
      <span><i className="tb-dot tb-map-low" /> Running low</span>
      <span><i className="tb-dot tb-dot-upcoming" /> Upcoming</span>
      {meOnCampus && <span><i className="tb-dot tb-dot-me" /> You</span>}
    </div>

    <TileMap label={`Map of the UMD campus with ${located.length} food posts`} focus={focus} onTilesFailed={setTilesFailed}
      controls={meOnCampus && <button onClick={() => flyTo(meOnCampus.lat, meOnCampus.lng, 17)} aria-label="Center on my location" title="Center on me">◎</button>}
      overlay={selected && <PostDetail item={selected} now={now} me={position} onClose={() => setSelectedId(null)} />}>
      {(project, view, wasDrag) => <>
        {tilesFailed && CAMPUS_BUILDINGS.map(b => { const { x, y } = project(b.latitude, b.longitude);
          return <g key={b.name}><rect x={x - 6} y={y - 6} width={12} height={12} rx={2} className="tb-map-building" />
            <text x={x + 9} y={y + 4} className="tb-map-building-label">{b.short}</text></g>; })}
        {meOnCampus && (() => { const { x, y } = project(meOnCampus.lat, meOnCampus.lng);
          const r = Math.min(meOnCampus.accuracy / metersPerPixel(meOnCampus.lat, view.zoom), 300);
          return <g aria-label="Your location"><circle cx={x} cy={y} r={Math.max(r, 10)} className="tb-map-me-ring" />
            <circle cx={x} cy={y} r={7} className="tb-map-me-dot" /></g>; })()}
        {layout(located, project).map(({ item, x, y }) => {
          const upcoming = isUpcoming(item.post, now);
          const active = item.post.id === selectedId;
          const choose = () => setSelectedId(item.post.id);
          return <g key={item.post.id} transform={`translate(${x},${y}) scale(1.3)`} role="button" tabIndex={0}
            className={`tb-map-pin tb-map-${item.post.availability}${upcoming ? ' tb-map-pin-upcoming' : ''}${active ? ' tb-map-pin-active' : ''}`}
            aria-label={`${item.post.title} at ${item.post.building}`}
            onClick={() => { if (!wasDrag()) choose(); }}
            onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); choose(); } }}>
            <path d="M0 0 C -9 -12 -9 -24 0 -24 C 9 -24 9 -12 0 0 Z" />
            <circle cy={-16} r={3.5} className="tb-map-pin-eye" />
            <title>{item.post.title}</title>
          </g>;
        })}
      </>}
    </TileMap>
    <small>{tilesFailed ? "Some map imagery couldn't load, so buildings are also drawn approximately. " : ''}Drag to move · scroll, pinch or use +/− to zoom. Pins use the location the organization published.</small>

    {source === 'live' && visible.length === 0 && <p>No public food on campus right now. <button onClick={loadDemo}>Preview with demo data</button></p>}

    {located.length > 0 && <section>
      <h2>{position ? 'Closest to you' : 'On the map'}</h2>
      <ul className="tb-map-list">{listed.map(item => { const d = distanceTo(position, item); return <li key={item.post.id}>
        <button onClick={() => select(item)}>{item.post.title}</button>{' '}
        <small>{item.post.building} · {isUpcoming(item.post, now) ? `starts ${timeFmt(item.post.starts_at)}` : `until ${timeFmt(item.post.expires_at)}`}{d !== null && ` · ${walkLabel(d)}`}</small>
      </li>; })}</ul>
    </section>}
    {unplaced.length > 0 && <section>
      <h2>Location not on the map</h2>
      <ul className="tb-map-list">{unplaced.map(p => <li key={p.id}>
        <strong>{p.title}</strong> <small>{p.building}{p.room ? `, ${p.room}` : ''} · {p.organization_name}</small>
      </li>)}</ul>
    </section>}
  </div>;
}
