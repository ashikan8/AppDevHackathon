import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import type { FoodPost } from './types';
import { DEMO_ORG_ID, DEMO_ORG_NAME } from './mock';
import { readDemoPosts, writeDemoPosts } from './demoStore';
import './posts.css';

function localInput(date: Date) {
 return new Date(date.getTime()-date.getTimezoneOffset()*60_000).toISOString().slice(0,16);
}
function PostForm({existing}: {existing?: FoodPost}) {
 const navigate=useNavigate();
 const [title,setTitle]=useState(existing?.title??'');
 const [description,setDescription]=useState(existing?.description??'');
 const [food,setFood]=useState(existing?.food_type??'');
 const [building,setBuilding]=useState(existing?.building??'');
 const [room,setRoom]=useState(existing?.room??'');
 const [servings,setServings]=useState(existing?.estimated_servings?.toString()??'');
 const [tags,setTags]=useState(existing?.dietary_tags.join(', ')??'');
 const [allergens,setAllergens]=useState(existing?.allergen_info??'');
 const [kind,setKind]=useState<FoodPost['post_type']>(existing?.post_type??'leftover');
 const [starts,setStarts]=useState(()=>localInput(existing?new Date(existing.starts_at):new Date()));
 const [expires,setExpires]=useState(()=>localInput(existing?new Date(existing.expires_at):new Date(Date.now()+60*60_000)));
 const [error,setError]=useState('');
 function submit(e:FormEvent<HTMLFormElement>) {
   e.preventDefault();setError('');
   const start=new Date(starts),end=new Date(expires);
   if(!title.trim()||!food.trim()||!building.trim()||!description.trim()){setError('Please complete the required fields.');return;}
   if(!Number.isFinite(start.getTime())||!Number.isFinite(end.getTime())||end<=start||end.getTime()<=Date.now()){setError('End time must be in the future and after the start time.');return;}
   const count=servings===''?null:Number(servings);
   if(count!==null&&(!Number.isSafeInteger(count)||count<0)){setError('Enter a non-negative whole number of estimated servings.');return;}
   const current=readDemoPosts();
   const previous=existing?current.find(p=>p.id===existing.id&&p.organization_id===DEMO_ORG_ID):undefined;
   if(existing&&!previous){setError('This demo post is no longer available to edit.');return;}
   const timestamp=new Date().toISOString();
   const post:FoodPost={
     ...previous,id:previous?.id??crypto.randomUUID(),organization_id:DEMO_ORG_ID,organization_name:DEMO_ORG_NAME,
     title:title.trim(),description:description.trim(),food_type:food.trim(),building:building.trim(),room:room.trim()||null,
     estimated_servings:count,dietary_tags:[...new Set(tags.split(',').map(t=>t.trim()).filter(Boolean))],allergen_info:allergens.trim()||null,
     post_type:kind,visibility:'public',availability:previous?.availability??'available',starts_at:start.toISOString(),expires_at:end.toISOString(),
     created_at:previous?.created_at??timestamp,updated_at:timestamp,
   };
   if(previous&&previous.building!==post.building){post.latitude=null;post.longitude=null;}
   const persisted=writeDemoPosts(previous?current.map(p=>p.id===post.id?post:p):[post,...current]);
   navigate('/dashboard',{state:{notice:(existing?'Demo post updated.':'Demo post published.')+(persisted?'':' Browser storage unavailable; changes last until reload.')}});
 }
 return <form className="tb-form" onSubmit={submit}>
   <section className="tb-form-section"><h2>1. Post details</h2>
     <label>Post type<select value={kind} onChange={e=>setKind(e.target.value as FoodPost['post_type'])}><option value="leftover">Leftover food</option><option value="event">Campus event</option></select></label>
     <label>Title <span>*</span><input required maxLength={160} value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Pizza after the club meeting"/></label>
     <label>Description <span>*</span><textarea required maxLength={1000} rows={4} value={description} onChange={e=>setDescription(e.target.value)} placeholder="Tell students what is available and where to collect it."/></label>
     <div className="tb-form-grid"><label>Food type <span>*</span><input required maxLength={80} value={food} onChange={e=>setFood(e.target.value)} placeholder="Pizza, snacks, sandwiches..."/></label><label>Estimated servings<input type="number" min="0" step="1" value={servings} onChange={e=>setServings(e.target.value)} placeholder="Optional"/></label></div>
   </section>
   <section className="tb-form-section"><h2>2. Location & timing</h2>
     <div className="tb-form-grid"><label>Campus building <span>*</span><input required value={building} onChange={e=>setBuilding(e.target.value)} maxLength={120} placeholder="e.g. Iribe Center"/></label><label>Room / pickup spot<input value={room} onChange={e=>setRoom(e.target.value)} maxLength={120} placeholder="Optional"/></label></div>
     <div className="tb-form-grid"><label>Starts at <span>*</span><input required type="datetime-local" value={starts} onChange={e=>setStarts(e.target.value)}/></label><label>Expires at <span>*</span><input required type="datetime-local" value={expires} onChange={e=>setExpires(e.target.value)}/></label></div>
     <small>Times use your device's local timezone. Listings disappear from the public feed after expiration.</small>
   </section>
   <section className="tb-form-section"><h2>3. Dietary information</h2>
     <label>Dietary tags (comma separated)<input maxLength={200} value={tags} onChange={e=>setTags(e.target.value)} placeholder="Vegetarian option, vegan option"/></label>
     <label>Allergen / ingredient notes<textarea maxLength={500} rows={3} value={allergens} onChange={e=>setAllergens(e.target.value)} placeholder="Share known ingredients; do not guarantee allergen-free food."/></label>
   </section>
   {error&&<p role="alert" className="tb-error">{error}</p>}
   <div className="tb-form-actions"><Link className="tb-button tb-button-outline" to="/dashboard">Cancel</Link><button type="submit" className="tb-button">{existing?'Save demo changes':'Publish demo post'}</button></div>
 </form>;
}
export default function CreatePost() {
 const [params]=useSearchParams();
 const id=params.get('edit');
 const post=id?readDemoPosts().find(p=>p.id===id&&p.organization_id===DEMO_ORG_ID):undefined;
 return <div className="tb-posts">
   <Link className="tb-back" to="/dashboard">← Dashboard</Link>
   <div className="tb-page-title"><span className="tb-kicker tb-muted">ORGANIZATION TOOLS</span><h1>{id?'Edit food post':'Share food with campus'}</h1><p>Help students find food and reduce waste at your next event.</p></div>
   <p className="tb-notice">Local demo only · No real organization authentication or server publishing is enabled.</p>
   {id&&!post?<div className="tb-empty"><h2>Demo post not found</h2><Link to="/dashboard">Return to dashboard</Link></div>:<PostForm key={id??'new'} existing={post}/>}
 </div>;
}
