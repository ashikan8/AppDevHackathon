import type { FoodPost } from '../posts/types';

// Person 4. Mirrors backend/app/features/notifications/matching.py so the preview shows
// exactly what the server would decide. Keep the two in step.

export interface AlertPreferences {
  notifications_enabled: boolean;
  dietary_tags: string[];
  buildings: string[];
  quiet_start: string | null; // "HH:MM", campus time (America/New_York)
  quiet_end: string | null;
}

export const DEFAULT_PREFERENCES: AlertPreferences = {
  notifications_enabled: false, dietary_tags: [], buildings: [], quiet_start: null, quiet_end: null,
};

export const CAMPUS_TZ = 'America/New_York';
const norm = (s: string) => s.trim().split(/\s+/).join(' ').toLowerCase();

export function campusTime(now: Date): string {
  return new Intl.DateTimeFormat('en-GB', { timeZone: CAMPUS_TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now);
}

export function inQuietHours(p: AlertPreferences, now: Date): boolean {
  if (!p.quiet_start || !p.quiet_end) return false;
  const t = campusTime(now), s = p.quiet_start.slice(0, 5), e = p.quiet_end.slice(0, 5);
  return s < e ? t >= s && t < e : t >= s || t < e;
}

export function dietaryMatch(p: AlertPreferences, post: FoodPost): boolean {
  if (!p.dietary_tags.length) return true;
  const tags = post.dietary_tags.map(norm);
  return p.dietary_tags.map(norm).some(w => tags.some(t => t === w || ` ${t} `.includes(` ${w} `)));
}

export function buildingMatch(p: AlertPreferences, post: FoodPost): boolean {
  if (!p.buildings.length) return true;
  return p.buildings.map(norm).includes(norm(post.building));
}

export type AlertDecision = { alert: true } | { alert: false; reason: string };

export function explainAlert(p: AlertPreferences, post: FoodPost, now: Date): AlertDecision {
  if (!p.notifications_enabled) return { alert: false, reason: 'alerts are off' };
  if (post.visibility !== 'public') return { alert: false, reason: 'not a public post' };
  if (post.availability === 'gone') return { alert: false, reason: 'food is gone' };
  if (Date.parse(post.expires_at) <= now.getTime()) return { alert: false, reason: 'post has expired' };
  if (!dietaryMatch(p, post)) return { alert: false, reason: 'no matching dietary tag' };
  if (!buildingMatch(p, post)) return { alert: false, reason: 'not in your buildings' };
  if (inQuietHours(p, now)) return { alert: false, reason: 'quiet hours' };
  return { alert: true };
}
