-- Accounts/auth (Person 2). Run after database/schema.sql; safe to run more than once.
--   docker compose exec -T db psql -U terpbites -d terpbites < database/migrations/20261205_01_accounts.sql
-- Adds password hashes + token versions to users, org details/join policy, and member timestamps.
BEGIN;
ALTER TABLE organizations
  ADD COLUMN IF NOT EXISTS description TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS join_policy TEXT NOT NULL DEFAULT 'open' CHECK (join_policy IN ('open','invite')),
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now();
CREATE UNIQUE INDEX IF NOT EXISTS organizations_name_key ON organizations (lower(name));

-- Existing rows (if any) get an unusable hash: those users must be recreated or reset.
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS password_hash TEXT NOT NULL DEFAULT '!',
  ADD COLUMN IF NOT EXISTS token_version INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now();
ALTER TABLE users ALTER COLUMN password_hash DROP DEFAULT;

ALTER TABLE organization_members
  ADD COLUMN IF NOT EXISTS joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  DROP CONSTRAINT IF EXISTS organization_members_organization_id_fkey,
  DROP CONSTRAINT IF EXISTS organization_members_user_id_fkey,
  ADD CONSTRAINT organization_members_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
  ADD CONSTRAINT organization_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS organization_members_user_idx ON organization_members(user_id);
COMMIT;
