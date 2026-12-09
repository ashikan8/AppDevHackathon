export type Role = 'member' | 'officer';
export type JoinPolicy = 'open' | 'invite';
export interface Membership { organization_id: string; organization_name: string; role: Role; joined_at: string; }
export interface User { id: string; email: string; display_name: string; created_at: string; memberships: Membership[]; }
export interface TokenResponse { access_token: string; token_type: 'bearer'; expires_in: number; user: User; }
export interface Organization { id: string; name: string; description: string; join_policy: JoinPolicy; member_count: number; created_at: string; my_role: Role | null; }
export interface Member { user_id: string; email: string; display_name: string; role: Role; joined_at: string; }
