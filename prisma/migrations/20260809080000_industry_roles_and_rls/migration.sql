-- Membership-scoped capabilities and an RLS context contract.
--
-- RLS is enabled (not forced) so the existing owner connection remains
-- compatible. Production can move DATABASE_URL to a least-privileged runtime
-- role after all request data access is wrapped with app.set_rls_context.

CREATE TYPE "AccessScope" AS ENUM ('TENANT', 'BRANCH');

ALTER TABLE "TenantMembership"
  ADD COLUMN "roleTemplateKey" VARCHAR(96) NOT NULL DEFAULT 'general.operator',
  ADD COLUMN "permissions" JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN "dataScope" "AccessScope" NOT NULL DEFAULT 'TENANT';

UPDATE "TenantMembership" membership
SET
  "permissions" = COALESCE(app_user."permissions", '{}'::jsonb),
  "roleTemplateKey" = CASE membership."role"
    WHEN 'OWNER' THEN 'common.owner'
    WHEN 'ADMIN' THEN 'common.tenant-admin'
    WHEN 'MANAGER' THEN 'general.operations-manager'
    WHEN 'VIEWER' THEN 'general.viewer'
    ELSE 'general.operator'
  END,
  "dataScope" = CASE
    WHEN membership."branchId" IS NOT NULL AND membership."role" IN ('OPERATOR', 'VIEWER')
      THEN 'BRANCH'::"AccessScope"
    ELSE 'TENANT'::"AccessScope"
  END
FROM "User" app_user
WHERE app_user."id" = membership."userId";

CREATE INDEX "TenantMembership_tenantId_roleTemplateKey_idx"
  ON "TenantMembership"("tenantId", "roleTemplateKey");

CREATE SCHEMA IF NOT EXISTS app;

CREATE OR REPLACE FUNCTION app.current_tenant_id()
RETURNS UUID
LANGUAGE sql
STABLE
AS $$
  SELECT NULLIF(current_setting('app.tenant_id', true), '')::uuid
$$;

CREATE OR REPLACE FUNCTION app.current_actor_id()
RETURNS UUID
LANGUAGE sql
STABLE
AS $$
  SELECT NULLIF(current_setting('app.actor_id', true), '')::uuid
$$;

CREATE OR REPLACE FUNCTION app.current_branch_id()
RETURNS UUID
LANGUAGE sql
STABLE
AS $$
  SELECT NULLIF(current_setting('app.branch_id', true), '')::uuid
$$;

CREATE OR REPLACE FUNCTION app.current_access_scope()
RETURNS TEXT
LANGUAGE sql
STABLE
AS $$
  SELECT NULLIF(current_setting('app.access_scope', true), '')
$$;

CREATE OR REPLACE FUNCTION app.has_capability(capability_key TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE(
    (NULLIF(current_setting('app.permissions', true), '')::jsonb ->> capability_key)::boolean,
    false
  )
$$;

CREATE OR REPLACE FUNCTION app.set_rls_context(
  tenant_id UUID,
  actor_id UUID,
  branch_id UUID,
  access_scope TEXT,
  permissions JSONB
)
RETURNS VOID
LANGUAGE plpgsql
VOLATILE
AS $$
BEGIN
  IF tenant_id IS NULL OR actor_id IS NULL THEN
    RAISE EXCEPTION 'RLS tenant and actor context are required';
  END IF;

  PERFORM set_config('app.tenant_id', tenant_id::text, true);
  PERFORM set_config('app.actor_id', actor_id::text, true);
  PERFORM set_config('app.branch_id', COALESCE(branch_id::text, ''), true);
  PERFORM set_config('app.access_scope', COALESCE(access_scope, 'TENANT'), true);
  PERFORM set_config('app.permissions', COALESCE(permissions, '{}'::jsonb)::text, true);
END;
$$;

-- Apply a fail-closed tenant policy to every current table that owns tenantId.
-- The table owner bypasses these policies until deployment switches to a
-- least-privileged runtime database role; migration/administration remains safe.
DO $$
DECLARE
  tenant_table RECORD;
  policy_name TEXT;
BEGIN
  FOR tenant_table IN
    SELECT DISTINCT table_schema, table_name
    FROM information_schema.columns
    WHERE column_name = 'tenantId'
      AND table_schema = 'public'
  LOOP
    policy_name := tenant_table.table_name || '_tenant_isolation';

    EXECUTE format(
      'ALTER TABLE %I.%I ENABLE ROW LEVEL SECURITY',
      tenant_table.table_schema,
      tenant_table.table_name
    );

    IF NOT EXISTS (
      SELECT 1
      FROM pg_policies
      WHERE schemaname = tenant_table.table_schema
        AND tablename = tenant_table.table_name
        AND policyname = policy_name
    ) THEN
      EXECUTE format(
        'CREATE POLICY %I ON %I.%I USING ("tenantId" = app.current_tenant_id()) WITH CHECK ("tenantId" = app.current_tenant_id())',
        policy_name,
        tenant_table.table_schema,
        tenant_table.table_name
      );
    END IF;
  END LOOP;
END
$$;
