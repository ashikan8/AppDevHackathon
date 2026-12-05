import type { FoodPost } from './types';
import PostAvailability from '../availability/PostAvailability';
import { timeLabel } from './demoStore';
import './posts.css';

export default function FoodCard({post, now = Date.now()}: {post:FoodPost; now?:number}) {
 const upcoming = Date.parse(post.starts_at) > now;
 const ended = Date.parse(post.expires_at) <= now;
 const initials = post.organization_name.split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase();
 return <article className="tb-card">
   <div className="tb-card-top">
     <div className="tb-avatar" aria-hidden="true">{initials}</div>
     <div className="tb-author"><strong>{post.organization_name}</strong><small>{post.post_type === 'event' ? 'Campus event' : 'Leftover food'} · {post.food_type}</small></div>
     <span className={'tb-status tb-status-' + (ended || post.availability==='gone' ? 'ended' : upcoming ? 'upcoming' : post.availability)}>
       <span className="tb-dot" />{ended ? 'Ended' : upcoming && post.availability !== 'gone' ? 'Upcoming' : <PostAvailability post={post}/>}
     </span>
   </div>
   <h2>{post.title}</h2>
   <p className="tb-description">{post.description}</p>
   <div className="tb-details">
     <div><span className="tb-detail-label">Location</span><strong>{post.building}{post.room ? ' · '+post.room : ''}</strong></div>
     <div><span className="tb-detail-label">Estimated servings</span><strong>{post.estimated_servings ?? 'Not specified'}</strong></div>
   </div>
   {post.dietary_tags.length > 0 && <div className="tb-tags">{post.dietary_tags.map(tag=><span key={tag}>{tag}</span>)}</div>}
   {post.allergen_info && <p className="tb-allergens">Organizer notes: {post.allergen_info}</p>}
   <div className="tb-card-footer"><span>{timeLabel(post, now)}</span><span>First come, first served</span></div>
 </article>;
}
