export type Availability = 'available' | 'low' | 'gone';
export interface FoodPost {
 id: string; organization_id: string; organization_name: string;
 title: string; description: string; food_type: string; building: string; room?: string | null;
 estimated_servings?: number | null; dietary_tags: string[]; allergen_info?: string | null;
 latitude?: number | null; longitude?: number | null;
 post_type: 'leftover' | 'event'; visibility: 'public' | 'members'; availability: Availability;
 starts_at: string; expires_at: string; created_at: string; updated_at: string;
}
