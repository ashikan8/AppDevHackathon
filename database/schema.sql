CREATE TABLE organizations (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 name TEXT NOT NULL,
 description TEXT NOT NULL DEFAULT '',
 join_policy TEXT NOT NULL DEFAULT 'open' CHECK (join_policy IN ('open','invite')),
 created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX organizations_name_key ON organizations (lower(name));
CREATE TABLE users (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 email TEXT UNIQUE NOT NULL,
 display_name TEXT NOT NULL,
 password_hash TEXT NOT NULL,
 -- Bumped on password change / "log out everywhere"; tokens carrying an older value are rejected.
 token_version INTEGER NOT NULL DEFAULT 0,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE organization_members (
 organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
 user_id UUID REFERENCES users(id) ON DELETE CASCADE,
 role TEXT NOT NULL CHECK (role IN ('member','officer')),
 joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 PRIMARY KEY (organization_id,user_id)
);
CREATE INDEX organization_members_user_idx ON organization_members(user_id);
CREATE TABLE posts (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 organization_id UUID NOT NULL REFERENCES organizations(id),
 created_by UUID NOT NULL REFERENCES users(id),
 title TEXT NOT NULL,
 description TEXT NOT NULL DEFAULT '',
 food_type TEXT NOT NULL,
 building TEXT NOT NULL,
 room TEXT,
 latitude DOUBLE PRECISION,
 longitude DOUBLE PRECISION,
 estimated_servings INTEGER CHECK (estimated_servings >= 0),
 dietary_tags TEXT[] NOT NULL DEFAULT '{}',
 allergen_info TEXT,
 image_url TEXT,
 post_type TEXT NOT NULL CHECK (post_type IN ('leftover','event')),
 visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public','members')),
 availability TEXT NOT NULL DEFAULT 'available' CHECK (availability IN ('available','low','gone')),
 starts_at TIMESTAMPTZ NOT NULL,
 expires_at TIMESTAMPTZ NOT NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CHECK (expires_at > starts_at)
);
CREATE INDEX posts_feed_idx ON posts(visibility, expires_at, created_at DESC);
CREATE TABLE user_preferences (
 user_id UUID PRIMARY KEY REFERENCES users(id),
 dietary_tags TEXT[] NOT NULL DEFAULT '{}',
 buildings TEXT[] NOT NULL DEFAULT '{}',
 notifications_enabled BOOLEAN NOT NULL DEFAULT false,
 quiet_start TIME,
 quiet_end TIME
);
CREATE TABLE availability_reports (
 post_id UUID REFERENCES posts(id),
 user_id UUID REFERENCES users(id),
 availability TEXT NOT NULL CHECK (availability IN ('available','low','gone')),
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 PRIMARY KEY(post_id,user_id)
);
