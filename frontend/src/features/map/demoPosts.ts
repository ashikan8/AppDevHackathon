import type { FoodPost } from '../posts/types';

// Person 4. DEMO ONLY — invented listings for building the map and alert preview before
// the posts API is live. Every screen that uses these must say so.
export function demoPosts(now = Date.now()): FoodPost[] {
  const iso = (offsetMin: number) => new Date(now + offsetMin * 60000).toISOString();
  const base = {
    organization_id: 'demo-org', description: 'Demo listing only — not a real food drop.',
    room: null, allergen_info: null, visibility: 'public' as const,
    created_at: iso(-10), updated_at: iso(-10),
  };
  return [
    { ...base, id: 'demo-map-1', organization_name: 'Example coding club', title: 'Leftover pizza',
      food_type: 'Pizza', building: 'Iribe Center', latitude: 38.9891, longitude: -76.9365,
      estimated_servings: 12, dietary_tags: ['vegetarian option'], post_type: 'leftover',
      availability: 'available', starts_at: iso(-15), expires_at: iso(45) },
    { ...base, id: 'demo-map-2', organization_name: 'Example cultural association', title: 'Samosas after general meeting',
      food_type: 'Snacks', building: 'Stamp Student Union', latitude: 38.9882, longitude: -76.9447,
      estimated_servings: 30, dietary_tags: ['vegetarian', 'halal'], post_type: 'event',
      availability: 'low', starts_at: iso(-30), expires_at: iso(30) },
    { ...base, id: 'demo-map-3', organization_name: 'Example study group', title: 'Bagels and coffee',
      food_type: 'Breakfast', building: 'McKeldin Library', latitude: null, longitude: null,
      estimated_servings: 20, dietary_tags: ['vegan option'], post_type: 'event',
      availability: 'available', starts_at: iso(90), expires_at: iso(180) },
    { ...base, id: 'demo-map-4', organization_name: 'Example robotics team', title: 'Tacos from the demo night',
      food_type: 'Tacos', building: 'A building not on the map', latitude: null, longitude: null,
      estimated_servings: 8, dietary_tags: ['gluten-free'], post_type: 'leftover',
      availability: 'available', starts_at: iso(-5), expires_at: iso(60) },
  ];
}
