import type { FoodPost } from './types';
import PostAvailability from '../availability/PostAvailability';

export default function FoodCard({post}:{post:FoodPost}) {
 return <article><small>{post.organization_name} · <PostAvailability post={post}/></small><h2>{post.title}</h2><p>{post.description}</p><p>{post.building} {post.room}</p><p>{post.estimated_servings ?? 'Unknown'} estimated servings · First come, first served</p><small>Until {new Date(post.expires_at).toLocaleTimeString()} · {post.dietary_tags.join(', ')}</small></article>;
}
