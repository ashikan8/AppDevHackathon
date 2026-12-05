import type { FoodPost } from './types';

export const DEMO_ORG_ID = 'demo-org';
export const DEMO_ORG_NAME = 'Demo student organization';
const now = Date.now();
const at = (minutes: number) => new Date(now + minutes * 60_000).toISOString();
const common = {
 organization_id: DEMO_ORG_ID, organization_name: DEMO_ORG_NAME,
 visibility: 'public' as const, post_type: 'leftover' as const,
 availability: 'available' as const, created_at: at(-10), updated_at: at(-10),
 starts_at: at(-10), expires_at: at(90), dietary_tags: [] as string[],
};
export const mockPosts: FoodPost[] = [
 { ...common, id:'demo-1', title:'Pizza after the club meeting', description:'A few boxes of cheese and veggie pizza left over from our demo meeting.', food_type:'Pizza', building:'Iribe Center', room:'Demo room', estimated_servings:18, dietary_tags:['Vegetarian option'], expires_at:at(45) },
 { ...common, id:'demo-2', title:'Coffee & bagels', description:'Stop by for a bagel and a cup of coffee in this sample listing.', food_type:'Breakfast', building:'Stamp Student Union', room:'Demo lobby', estimated_servings:8, availability:'low', expires_at:at(25) },
 { ...common, id:'demo-3', title:'Study break snacks', description:'A sample upcoming event with snacks for students.', food_type:'Snacks', building:'McKeldin Library', post_type:'event', starts_at:at(120), expires_at:at(210), estimated_servings:30 },
 { ...common, id:'demo-4', organization_id:'demo-other', organization_name:'Demo campus club', title:'Sandwiches & fruit', description:'Sample lunch leftovers. Ask the organizer about ingredients.', food_type:'Sandwiches', building:'Edward St. John Learning Center', estimated_servings:15, dietary_tags:['Vegan option'], expires_at:at(70) },
];
