import { api } from '../../lib/api';
import type { FoodPost } from '../posts/types';

export type Availability = 'available' | 'low' | 'gone';

export interface Analytics {
  total_posts: number;
  estimated_servings_offered: number;
  posts_marked_gone: number;
}

export function reportAvailability(
  postId: string,
  availability: Availability
) {
  return api(`/posts/${postId}/reports`, {
    method: 'POST',
    body: JSON.stringify({ availability }),
  });
}

export function updateAvailability(
  postId: string,
  availability: Availability
) {
  return api(`/posts/${postId}/availability`, {
    method: 'PATCH',
    body: JSON.stringify({ availability }),
  });
}

export function getAnalytics(organizationId: string) {
  return api<Analytics>(
    `/organizations/${organizationId}/analytics`
  );
}

export function getOrganizationPosts(organizationId: string) {
  return api<FoodPost[]>(
    `/organizations/${organizationId}/posts`
  );
}

export interface ReportSummary {
  available: number;
  low: number;
  gone: number;
  total: number;
}

export function getReportSummary(postId: string) {
  return api<ReportSummary>(
    `/posts/${postId}/reports`
  );
}