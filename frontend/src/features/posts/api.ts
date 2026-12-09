import { api, json } from '../../lib/api';
import type { FoodPost } from './types';

export type PostInput = Pick<FoodPost, 'organization_id' | 'title' | 'description' | 'food_type' | 'building' | 'room' | 'estimated_servings' | 'dietary_tags' | 'allergen_info' | 'latitude' | 'longitude' | 'post_type' | 'visibility' | 'starts_at' | 'expires_at'>;
export type PostUpdate = Partial<Omit<PostInput, 'organization_id'>>;

// Keep the existing public interface for map and availability.
export function getPublicPosts(): Promise<FoodPost[]> {
  return api<FoodPost[]>('/posts');
}
export function getPost(id: string): Promise<FoodPost> {
  return api<FoodPost>('/posts/' + encodeURIComponent(id));
}
export function getOrganizationPosts(id: string): Promise<FoodPost[]> {
  return api<FoodPost[]>('/organizations/' + encodeURIComponent(id) + '/posts');
}
export function createPost(post: PostInput): Promise<FoodPost> {
  return api<FoodPost>('/posts', { method: 'POST', body: json(post) });
}
export function updatePost(id: string, post: PostUpdate): Promise<FoodPost> {
  return api<FoodPost>('/posts/' + encodeURIComponent(id), { method: 'PATCH', body: json(post) });
}
export function deletePost(id: string): Promise<void> {
  return api<void>('/posts/' + encodeURIComponent(id), { method: 'DELETE' });
}
