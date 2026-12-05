import type { FoodPost } from './types';
const now = Date.now();
export const mockPosts: FoodPost[] = [{
 id: 'demo-1', organization_id: 'demo-org', organization_name: 'Example student club',
 title: 'Leftover pizza', description: 'Demo listing only — not a real food drop.',
 food_type: 'Pizza', building: 'Iribe Center', room: 'Demo room',
 estimated_servings: 12, dietary_tags: ['vegetarian option'], post_type: 'leftover',
 visibility: 'public', availability: 'available', starts_at: new Date(now-60000).toISOString(),
 expires_at: new Date(now+1800000).toISOString(), created_at: new Date(now).toISOString(), updated_at: new Date(now).toISOString()
}];
