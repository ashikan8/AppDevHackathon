import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FoodPost } from '../posts/types';
import { CAMPUS_BUILDINGS, findBuilding, inCampusBounds } from './campusBuildings';
import { distanceMeters, metersPerPixel, walkLabel, type Basemap } from './geo';
import LocationConsent from './LocationConsent';
import TileMap, { type FocusRequest } from './TileMap';
import { isUpcoming, isVisiblePublicPost, usePublicPosts } from './usePublicPosts';
import { useUserLocation, type UserPosition } from './useUserLocation';
import { buildingPhotos } from './buildingPhotos';
import campusPhoto from './testudo-statue.webp';
import './map.css';
import './campusMapLayout.css';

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

/** Group pickups at the same point so each marker stays on its real location. */
function groupPins(items: Located[]) {
  const groups = new Map<string, Located[]>();
  for (const item of items) {
    const key = `${item.lat},${item.lng}`;
    const group = groups.get(key);
    if (group) group.push(item);
    else groups.set(key, [item]);
  }
  return [...groups.entries()];
}

const timeFmt = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const distanceTo = (me: UserPosition | null, item: Located) => me ? distanceMeters(me, item) : null;

const googleCampus = 'https://www.google.com/maps/search/?api=1&query=University+of+Maryland+College+Park';

function googleDirections(item: Located) {
  const params = new URLSearchParams({ api: '1', destination: `${item.lat},${item.lng}`, travelmode: 'walking' });
  return `https://www.google.com/maps/dir/?${params}`;
}

function listingStatus(post: FoodPost, now: number) {
  if (isUpcoming(post, now)) return { tone: 'upcoming', label: 'Upcoming' };
  if (post.availability === 'low') return { tone: 'low', label: 'Running low' };
  return { tone: 'available', label: 'Available' };
}

function PostDetail({ item, now, me, onClose }: { item: Located; now: number; me: UserPosition | null; onClose: () => void }) {
  const { post } = item;
  const availability = listingStatus(post, now);
  const dist = distanceTo(me, item);
  return <aside className="tb-fm-detail" aria-live="polite">
    <button className="tb-fm-close" onClick={onClose} aria-label="Close details">×</button>
    <small>{post.organization_name} · {post.post_type === 'event' ? 'Event' : 'Leftovers'}</small>
    <h2>{post.title}</h2>
    <p>{post.building}{post.room ? `, ${post.room}` : ''}{item.approximate && <em> (pin placed at building, approximate)</em>}</p>
    <p>
      <span className={`tb-fm-badge tb-fm-${availability.tone}`}>{availability.label}</span>{' '}
      {isUpcoming(post, now) ? `Starts ${timeFmt(post.starts_at)}` : `Until ${timeFmt(post.expires_at)}`}
      {dist !== null && <> · {walkLabel(dist)}</>}
    </p>
    <p>{post.estimated_servings ?? 'Unknown'} estimated servings (not guaranteed) · First come, first served</p>
    {post.dietary_tags.length > 0 && <p><small>{post.dietary_tags.join(' · ')}</small></p>}
    <a href={googleDirections(item)} target="_blank" rel="noreferrer">Walking directions in Google Maps ↗</a>
  </aside>;
}

function LocationMessage({ status, me }: { status: string; me: UserPosition | null }) {
  if (status === 'locating') return <p className="tb-fm-hint" role="status">Finding your location…</p>;
  if (status === 'denied') return <p className="tb-fm-hint" role="status">Location is blocked for this site in your browser. To use it, allow location in your browser's site settings, then press "Show my location" again.</p>;
  if (status === 'unavailable') return <p className="tb-fm-hint" role="status">This browser can't share a location.</p>;
  if (status === 'error') return <p className="tb-fm-hint" role="status">Couldn't get your location right now. Try again in a moment.</p>;
  if (status === 'on' && me && !inCampusBounds(me.lat, me.lng)) {
    const km = distanceMeters(me, { lat: 38.986, lng: -76.943 }) / 1000;
    return <p className="tb-fm-hint" role="status">You're about {km < 10 ? km.toFixed(1) : Math.round(km)} km from campus, outside this map. Walking times are still shown.</p>;
  }
  return null;
}

export default function CampusMap() {
  const { posts, source, error, loadDemo } = usePublicPosts();
  const { consent, status, position, setConsent } = useUserLocation();
  const [basemap, setBasemap] = useState<Basemap>('aerial');
  const [showUpcoming, setShowUpcoming] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [promptOpen, setPromptOpen] = useState(false);
  const [tilesFailed, setTilesFailed] = useState(false);
  const [focus, setFocus] = useState<FocusRequest | null>(null);
  const focusId = useRef(0);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const visible = useMemo(
    () => posts.filter(p => isVisiblePublicPost(p, now) && (showUpcoming || !isUpcoming(p, now))),
    [posts, showUpcoming, now],
  );
  const { located, unplaced } = useMemo(() => locate(visible), [visible]);
  const pinGroups = useMemo(() => groupPins(located), [located]);
  const listed = useMemo(() => position
    ? [...located].sort((a, b) => distanceTo(position, a)! - distanceTo(position, b)!)
    : located, [located, position]);
  const selected = located.find(p => p.post.id === selectedId) ?? null;
  const meOnCampus = position && inCampusBounds(position.lat, position.lng) ? position : null;

  const allow = () => { setPromptOpen(false); setConsent('granted'); };
  const decline = () => { setPromptOpen(false); if (consent !== 'granted') setConsent('declined'); };
  const flyTo = useCallback((lat: number, lng: number, zoom?: number) => setFocus({ id: ++focusId.current, center: { lat, lng }, zoom }), []);
  const select = (item: Located) => { setSelectedId(item.post.id); flyTo(item.lat, item.lng, 17); };

  return <div className="tb-map">
    {promptOpen && <LocationConsent onAllow={allow} onDecline={decline} />}
    <section className="tb-map-masthead" aria-labelledby="tb-map-title">
      <img src={campusPhoto} alt="" />
      <div className="tb-map-intro">
        <p className="tb-map-kicker">College Park, Maryland</p>
        <h1 id="tb-map-title">Campus map</h1>
        <p>Find food pickups across UMD and get walking directions.</p>
        <a className="tb-map-action tb-map-primary" href={googleCampus} target="_blank" rel="noreferrer">Explore campus in Google Maps ↗</a>
      </div>
    </section>
    {source === 'demo' && <p className="tb-fm-notice" role="status">
      Demo data — these are invented listings, not real food.{error && <> The posts API isn't reachable yet ({error}).</>}
    </p>}
    <div className="tb-map-layout">
      <section className="tb-map-panel" aria-labelledby="tb-map-view-title">
        <div className="tb-map-panel-head">
          <h2 id="tb-map-view-title">Pickup locations</h2>
          <span className="tb-map-count">{pinGroups.length} {pinGroups.length === 1 ? 'pin' : 'pins'}</span>
        </div>
        <div className="tb-fm-toolbar">
          <div className="tb-map-layers" role="group" aria-label="Map imagery">
            <button type="button" aria-pressed={basemap === 'aerial'} onClick={() => setBasemap('aerial')}>Aerial</button>
            <button type="button" aria-pressed={basemap === 'streets'} onClick={() => setBasemap('streets')}>Streets</button>
          </div>
          <label><input type="checkbox" checked={showUpcoming} onChange={e => setShowUpcoming(e.target.checked)} /> Show upcoming events</label>
          {status === 'on' || status === 'locating'
            ? <button onClick={() => setConsent('declined')}>Hide my location</button>
            : <button onClick={() => setPromptOpen(true)}>Show my location</button>}
        </div>
        <LocationMessage status={status} me={position} />
        <div className="tb-fm-legend">
          <span><i className="tb-fm-dot tb-fm-available" /> Available</span>
          <span><i className="tb-fm-dot tb-fm-low" /> Running low</span>
          <span><i className="tb-fm-dot tb-fm-dot-upcoming" /> Upcoming</span>
          {meOnCampus && <span><i className="tb-fm-dot tb-fm-dot-me" /> You</span>}
        </div>

        <TileMap label={`Map of the UMD campus with ${located.length} food posts`} focus={focus} basemap={basemap} onTilesFailed={setTilesFailed}
          controls={meOnCampus && <button onClick={() => flyTo(meOnCampus.lat, meOnCampus.lng, 17)} aria-label="Center on my location" title="Center on me">◎</button>}
          overlay={selected && <PostDetail item={selected} now={now} me={position} onClose={() => setSelectedId(null)} />}>
          {(project, view, wasDrag) => <>
            {tilesFailed && CAMPUS_BUILDINGS.map(b => { const { x, y } = project(b.latitude, b.longitude);
              return <g key={b.name}><rect x={x - 6} y={y - 6} width={12} height={12} rx={2} className="tb-fm-building" />
                <text x={x + 9} y={y + 4} className="tb-fm-building-label">{b.short}</text></g>; })}
            {meOnCampus && (() => { const { x, y } = project(meOnCampus.lat, meOnCampus.lng);
              const r = Math.min(meOnCampus.accuracy / metersPerPixel(meOnCampus.lat, view.zoom), 300);
              return <g aria-label="Your location"><circle cx={x} cy={y} r={Math.max(r, 10)} className="tb-fm-me-ring" />
                <circle cx={x} cy={y} r={7} className="tb-fm-me-dot" /></g>; })()}
            {pinGroups.map(([key, group]) => {
              const index = group.findIndex(({ post }) => post.id === selectedId);
              const item = group[Math.max(0, index)];
              const { x, y } = project(item.lat, item.lng);
              const upcoming = isUpcoming(item.post, now);
              const active = item.post.id === selectedId;
              const choose = () => setSelectedId(group[(index + 1) % group.length].post.id);
              return <g key={key} transform={`translate(${x},${y}) scale(1.3)`} role="button" tabIndex={0}
                className={`tb-fm-pin tb-fm-${item.post.availability}${upcoming ? ' tb-fm-pin-upcoming' : ''}${active ? ' tb-fm-pin-active' : ''}`}
                aria-label={group.length === 1 ? `${item.post.title} at ${item.post.building}` : `${group.length} pickups at ${item.post.building}. Select to cycle through pickups.`}
                onClick={() => { if (!wasDrag()) choose(); }}
                onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); choose(); } }}>
                <path d="M0 0 C -9 -12 -9 -24 0 -24 C 9 -24 9 -12 0 0 Z" />
                <circle cy={-16} r={3.5} className="tb-fm-pin-eye" />
                {group.length > 1 && <g className="tb-map-pin-count" aria-hidden="true">
                  <circle cx={9} cy={-24} r={6} />
                  <text x={9} y={-24}>{group.length}</text>
                </g>}
                <title>{item.post.title}</title>
              </g>;
            })}
          </>}
        </TileMap>
        <div className="tb-campus-map-caption">
          {tilesFailed && <span role="status">Some background tiles couldn’t load. Building markers are approximate.</span>}
          <span>Drag to move · Scroll, pinch or use +/− to zoom</span>
        </div>
      </section>

      <aside className="tb-map-panel tb-map-listings" aria-labelledby="tb-map-listings-title">
        <div className="tb-map-panel-head">
          <h2 id="tb-map-listings-title">{position ? 'Closest to you' : 'Around campus'}</h2>
        </div>
        {source === 'loading' && <p className="tb-map-empty" role="status">Loading food posts…</p>}
        {source === 'live' && visible.length === 0 && <div className="tb-map-empty">
          <strong>No food on the map right now</strong>
          <p>Check back for new pickups or preview how the map works.</p>
          <button className="tb-map-action" type="button" onClick={loadDemo}>Preview with demo data</button>
        </div>}
        {source === 'demo' && visible.length === 0 && <p className="tb-map-empty">No demo listings match the current filter.</p>}
        {located.length > 0 && <ul className="tb-fm-list">
          {listed.map(item => {
            const d = distanceTo(position, item);
            const { post } = item;
            const building = findBuilding(post.building);
            const photo = building && buildingPhotos.get(building.name);
            const availability = listingStatus(post, now);
            return <li key={post.id} className={post.id === selectedId ? 'tb-map-selected' : undefined}>
              {photo && <img className="tb-map-building-photo" src={photo.src} alt="" width="76" height="64" loading="lazy" />}
              <span className={`tb-fm-badge tb-fm-${availability.tone}`}>{availability.label}</span>
              <button type="button" className="tb-map-list-title" aria-pressed={post.id === selectedId} onClick={() => select(item)}>{post.title}</button>
              <small>{post.building}{post.room ? ` · ${post.room}` : ''}</small>
              <small>{isUpcoming(post, now) ? `Starts ${timeFmt(post.starts_at)}` : `Until ${timeFmt(post.expires_at)}`}{d !== null && ` · ${walkLabel(d)}`}</small>
              <a href={googleDirections(item)} target="_blank" rel="noreferrer" aria-label={`Walking directions to ${post.title} in Google Maps`}>Walking directions ↗</a>
            </li>;
          })}
        </ul>}
        {unplaced.length > 0 && <section className="tb-map-unplaced">
          <h3>Locations without pins</h3>
          <ul className="tb-fm-list">{unplaced.map(post => <li key={post.id}>
            <strong>{post.title}</strong>
            <small>{post.building}{post.room ? `, ${post.room}` : ''} · {post.organization_name}</small>
          </li>)}</ul>
        </section>}
      </aside>
    </div>
    <p className="tb-map-footer">Pickup is first come, first served. Building positions from <a href="https://facilities.umd.edu/services/gis-services">UMD Campus GIS</a>.</p>
    <details className="tb-map-photo-credits">
      <summary>Building photo credits</summary>
      <p>Thumbnails are resized and cropped for display.</p>
      <ul>{Array.from(buildingPhotos, ([name, photo]) => <li key={name}>
        <a href={photo.source}>{name}</a> by {photo.artist} · {photo.licenseUrl
          ? <a href={photo.licenseUrl}>{photo.license}</a> : photo.license}
      </li>)}</ul>
    </details>
  </div>;
}
