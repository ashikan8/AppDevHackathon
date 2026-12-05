import type { FoodPost } from '../posts/types';

// Person 3 owns this display and may add reporting controls here.
export default function PostAvailability({ post }: { post: FoodPost }) {
  const expired = Date.parse(post.expires_at) <= Date.now();
  return <span>{expired ? 'expired' : post.availability}</span>;
}
