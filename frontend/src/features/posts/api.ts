import { api } from '../../lib/api';
import type { FoodPost } from './types';

// Shared read interface owned by Person 1; map and availability may import it.
export function getPublicPosts(): Promise<FoodPost[]> {
  return api<FoodPost[]>('/posts');
}
