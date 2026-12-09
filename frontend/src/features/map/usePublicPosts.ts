import { useCallback, useEffect, useState } from 'react';
import { getPublicPosts } from '../posts/api';
import type { FoodPost } from '../posts/types';
import { demoPosts } from './demoPosts';

export type PostSource = 'loading' | 'live' | 'demo';

// Person 4. Loads public posts through Person 1's shared interface. Falls back to
// clearly labelled demo data only when the API is unreachable, or when the user asks.
export function usePublicPosts() {
  const [posts, setPosts] = useState<FoodPost[]>([]);
  const [source, setSource] = useState<PostSource>('loading');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getPublicPosts()
      .then(live => { if (!cancelled) { setPosts(live); setSource('live'); } })
      .catch(err => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : String(err));
        setPosts(demoPosts());
        setSource('demo');
      });
    return () => { cancelled = true; };
  }, []);

  const loadDemo = useCallback(() => { setPosts(demoPosts()); setSource('demo'); }, []);
  return { posts, source, error, loadDemo };
}

// Same rule as the public feed contract: public, not gone, not expired.
export function isVisiblePublicPost(post: FoodPost, now = Date.now()): boolean {
  return post.visibility === 'public' && post.availability !== 'gone' && Date.parse(post.expires_at) > now;
}

export function isUpcoming(post: FoodPost, now = Date.now()): boolean {
  return Date.parse(post.starts_at) > now;
}
