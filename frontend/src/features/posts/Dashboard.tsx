import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import DashboardAvailability from '../availability/DashboardAvailability';
import { DEMO_ORG_ID, DEMO_ORG_NAME } from './mock';
import { readDemoPosts, timeLabel, useClock, useDemoPosts, writeDemoPosts } from './demoStore';
import type { FoodPost } from './types';
import './posts.css';

export default function Dashboard() {
 const location=useLocation();
 const [notice,setNotice]=useState<string>(typeof location.state?.notice==='string'?location.state.notice:'');
 const [filter,setFilter]=useState<'all'|'active'|'ended'>('all');
 const now=useClock();
 const posts=useDemoPosts().filter(p=>p.organization_id===DEMO_ORG_ID);
 const isEnded=(p:FoodPost)=>p.availability==='gone'||Date.parse(p.expires_at)<=now;
 const active=posts.filter(p=>!isEnded(p));
 const upcoming=active.filter(p=>Date.parse(p.starts_at)>now);
 const visible=posts.filter(p=>filter==='all'||(filter==='ended'?isEnded(p):!isEnded(p))).sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at));
 function remove(post:FoodPost) {
   if(!window.confirm('Delete this demo post?')) return;
   const saved=writeDemoPosts(readDemoPosts().filter(p=>!(p.id===post.id&&p.organization_id===DEMO_ORG_ID)));
   setNotice('Demo post deleted.'+(saved?'':' Browser storage unavailable; changes last until reload.'));
 }
 return <div className="tb-posts">
   <section className="tb-hero tb-dashboard-hero"><span className="tb-kicker">ORGANIZATION SPACE</span><h1>Manage your food posts</h1><p>{DEMO_ORG_NAME} · Share what's left and help students find your events.</p><Link className="tb-button tb-button-white" to="/posts/create">+ Create food post</Link></section>
   <p className="tb-notice">Demo dashboard · Changes are local to this browser. Real officer permissions and database persistence are pending.</p>
   {notice&&<p className="tb-success" role="status">{notice} <button className="tb-text-button" onClick={()=>setNotice('')}>Dismiss</button></p>}
   <div className="tb-stats"><div><span>Active listings</span><strong>{active.length}</strong></div><div><span>Upcoming events</span><strong>{upcoming.length}</strong></div><div><span>Ended listings</span><strong>{posts.length-active.length}</strong></div></div>
   <div className="tb-toolbar"><h2>Your posts</h2><Link className="tb-button tb-button-outline" to="/">View feed</Link></div>
   <div className="tb-tabs" aria-label="Filter organization posts">{(['all','active','ended'] as const).map(t=><button key={t} aria-pressed={filter===t} className={filter===t?'tb-active':''} onClick={()=>setFilter(t)}>{t==='all'?'All posts':t==='active'?'Active':'Ended'}</button>)}</div>
   {visible.length===0?<div className="tb-empty"><h3>No posts here yet</h3><Link className="tb-button" to="/posts/create">Create a demo post</Link></div>:visible.map(p=><article className="tb-card tb-manage" key={p.id}>
     <div><span className="tb-kicker tb-muted">{p.post_type==='event'?'EVENT':'LEFTOVERS'}</span><h3>{p.title}</h3><p>{p.building} · {timeLabel(p,now)}</p></div>
     <div className="tb-manage-actions"><Link className="tb-button tb-button-outline" to={'/posts/create?edit='+encodeURIComponent(p.id)}>Edit</Link><button className="tb-button tb-button-danger" onClick={()=>remove(p)}>Delete</button></div>
   </article>)}
   <div className="tb-integration"><DashboardAvailability/></div>
 </div>;
}
