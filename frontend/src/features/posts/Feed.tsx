import { useState } from 'react';
import FoodCard from './FoodCard';
import { mockPosts } from './mock';
export default function Feed(){
 const [query,setQuery]=useState('');
 const posts=mockPosts.filter(p=>p.visibility==='public' && p.availability!=='gone' && Date.parse(p.expires_at)>Date.now() && (p.title+' '+p.building+' '+p.food_type).toLowerCase().includes(query.toLowerCase()));
 return <><h1>Free food on campus</h1><p>Because college students won't budge unless there's food.</p><small>Demo data — API integration pending.</small><p><input aria-label="Search food" placeholder="Search food or building" value={query} onChange={e=>setQuery(e.target.value)}/></p>{posts.map(p=><FoodCard key={p.id} post={p}/>)}{!posts.length && <p>No matching posts.</p>}</>;
}
