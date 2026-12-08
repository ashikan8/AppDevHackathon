import { useEffect, useState } from 'react';
import { mockPosts } from './mock';
import type { FoodPost } from './types';

const KEY = 'terpbites.demo.posts.v2';
const EVENT = 'terpbites-demo-posts';
let memory: FoodPost[] = mockPosts;

export function readDemoPosts(): FoodPost[] {
 try {
   const raw = localStorage.getItem(KEY);
   if (raw) {
     const parsed: unknown = JSON.parse(raw);
     if (Array.isArray(parsed) && parsed.every(p => p && typeof p.id === 'string' && typeof p.title === 'string' && Array.isArray(p.dietary_tags))) {
       memory = parsed as FoodPost[];
     }
   }
 } catch { /* Demo still works in memory when storage is unavailable. */ }
 return memory;
}
export function writeDemoPosts(posts: FoodPost[]): boolean {
 memory = posts;
 let persisted = false;
 try { localStorage.setItem(KEY, JSON.stringify(posts)); persisted = true; } catch { /* Memory fallback. */ }
 window.dispatchEvent(new Event(EVENT));
 return persisted;
}
export function useDemoPosts() {
 const [posts, setPosts] = useState(readDemoPosts);
 useEffect(() => {
   const update = () => setPosts(readDemoPosts());
   window.addEventListener(EVENT, update);
   window.addEventListener('storage', update);
   return () => { window.removeEventListener(EVENT, update); window.removeEventListener('storage', update); };
 }, []);
 return posts;
}
export function useClock() {
 const [now, setNow] = useState(Date.now);
 useEffect(() => {
   const timer = window.setInterval(() => setNow(Date.now()), 30_000);
   return () => window.clearInterval(timer);
 }, []);
 return now;
}
export function isPublicActive(post: FoodPost, now: number) {
 return post.visibility === 'public' && post.availability !== 'gone' && Date.parse(post.expires_at) > now;
}
export function timeLabel(post: FoodPost, now: number) {
 if (Date.parse(post.expires_at) <= now) return 'Ended';
 if (post.availability === 'gone') return 'Gone';
 if (Date.parse(post.starts_at) > now) {
   const mins = Math.max(1, Math.ceil((Date.parse(post.starts_at) - now) / 60_000));
   if (mins < 60) return `Starts in ${mins} min`;
   if (mins < 24 * 60) return `Starts in ${Math.round(mins / 60)} hr`;
   return 'Starts ' + new Date(post.starts_at).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
 }
 const mins = Math.max(1, Math.ceil((Date.parse(post.expires_at) - now) / 60_000));
 if (mins < 60) return `${mins} min left`;
 return 'Ends ' + new Date(post.expires_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}
