import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import FoodCard from './FoodCard';
import { getPublicPosts } from './api';
import { isPublicActive, useClock, useDemoPosts } from './demoStore';
import type { FoodPost } from './types';
import './posts.css';

type Tab = 'all' | 'now' | 'upcoming';
export default function Feed() {
 const demo = useDemoPosts();
 const now = useClock();
 const [mode, setMode] = useState<'demo'|'live'>('demo');
 const [live, setLive] = useState<FoodPost[]>([]);
 const [loading, setLoading] = useState(false);
 const [error, setError] = useState('');
 const [query,setQuery] = useState('');
 const [tab,setTab] = useState<Tab>('all');
 const [building,setBuilding] = useState('');
 const [food,setFood] = useState('');
 const [diet,setDiet] = useState('');
 const [kind,setKind] = useState('');
 const refresh = useCallback(async () => {
   setLoading(true); setError('');
   try { setLive(await getPublicPosts()); }
   catch { setLive([]); setError('Could not reach the food feed API. Try again or switch to the demo.'); }
   finally { setLoading(false); }
 },[]);
 useEffect(() => {
   if (mode !== 'live') return;
   void refresh();
   const timer = window.setInterval(()=>{void refresh();},30_000);
   return ()=>window.clearInterval(timer);
 },[mode,refresh]);
 const active = useMemo(()=> (mode==='demo'?demo:live).filter(p=>isPublicActive(p,now)),[demo,live,mode,now]);
 const options = (values:string[]) => [...new Set(values)].filter(Boolean).sort();
 const results = active.filter(p=>{
   const q=query.trim().toLowerCase();
   const upcoming=Date.parse(p.starts_at)>now;
   return (!q || [p.title,p.description,p.organization_name,p.building,p.room,p.food_type,...p.dietary_tags].join(' ').toLowerCase().includes(q))
     && (tab==='all'||(tab==='upcoming'?upcoming:!upcoming))
     && (!building||p.building===building) && (!food||p.food_type===food) && (!diet||p.dietary_tags.includes(diet)) && (!kind||p.post_type===kind);
 }).sort((a,b)=>Number(Date.parse(a.starts_at)>now)-Number(Date.parse(b.starts_at)>now)||Date.parse(a.expires_at)-Date.parse(b.expires_at));
 const reset=()=>{setQuery('');setTab('all');setBuilding('');setFood('');setDiet('');setKind('');};
 return <div className="tb-posts">
   <section className="tb-hero">
     <span className="tb-kicker">UMD • CAMPUS FOOD DISCOVERY</span>
     <h1>Good food.<br/>Less waste.</h1>
     <p>Find free food and campus events near you. No reservations, just show up while supplies last.</p>
     <div className="tb-hero-actions"><Link className="tb-button tb-button-white" to="/map">Explore campus map</Link><Link className="tb-button tb-button-ghost" to="/dashboard">Organization dashboard</Link></div>
   </section>
   <div className="tb-toolbar"><div><span className="tb-kicker tb-muted">THE FOOD FEED</span><h2>What's on campus?</h2></div><select aria-label="Feed data source" value={mode} onChange={e=>{setMode(e.target.value as 'demo'|'live');reset();}}><option value="demo">Demo data</option><option value="live">Live API</option></select></div>
   <p className="tb-notice">{mode==='demo'?'Demo mode · These are example listings, not actual food drops. Posts you create stay in this browser.':'Live mode · Public posts from the API. Estimated servings are not guaranteed.'}</p>
   <div className="tb-search"><label htmlFor="tb-search">Search food, clubs or buildings</label><input id="tb-search" type="search" placeholder="Try pizza, Stamp, snacks..." value={query} onChange={e=>setQuery(e.target.value)}/></div>
   <div className="tb-tabs" aria-label="Filter by time">{(['all','now','upcoming'] as const).map(t=><button key={t} type="button" aria-pressed={tab===t} className={tab===t?'tb-active':''} onClick={()=>setTab(t)}>{t==='all'?'All posts':t==='now'?'Available now':'Upcoming'}</button>)}</div>
   <div className="tb-filters">
     <label>Location<select value={building} onChange={e=>setBuilding(e.target.value)}><option value="">All buildings</option>{options(active.map(p=>p.building)).map(v=><option key={v}>{v}</option>)}</select></label>
     <label>Food<select value={food} onChange={e=>setFood(e.target.value)}><option value="">All food</option>{options(active.map(p=>p.food_type)).map(v=><option key={v}>{v}</option>)}</select></label>
     <label>Dietary<select value={diet} onChange={e=>setDiet(e.target.value)}><option value="">All tags</option>{options(active.flatMap(p=>p.dietary_tags)).map(v=><option key={v}>{v}</option>)}</select></label>
     <label>Post type<select value={kind} onChange={e=>setKind(e.target.value)}><option value="">All types</option><option value="leftover">Leftovers</option><option value="event">Event</option></select></label>
   </div>
   <div className="tb-results"><span aria-live="polite">{results.length} {results.length===1?'post':'posts'} · Ending soon first</span><button className="tb-text-button" onClick={reset}>Clear filters</button>{mode==='live'&&<button className="tb-text-button" disabled={loading} onClick={()=>void refresh()}>Refresh</button>}</div>
   {mode==='live'&&error ? <div className="tb-empty" role="alert">{error}</div> : mode==='live'&&loading&&!live.length ? <div className="tb-empty" role="status">Loading food posts…</div> : results.length ? results.map(post=><FoodCard key={post.id} post={post} now={now}/>) : <div className="tb-empty"><h3>No matching food posts</h3><p>Try another filter or check back later.</p><button className="tb-button" onClick={reset}>Clear filters</button></div>}
   <p className="tb-footnote">Food availability can change quickly. Ask organizers about allergens and dietary requirements.</p>
 </div>;
}
