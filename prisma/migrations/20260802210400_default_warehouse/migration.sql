-- Provide a safe starting warehouse for the default tenant.
INSERT INTO "Warehouse" ("id", "tenantId", "branchId", "code", "name", "isActive", "createdAt", "updatedAt")
VALUES (
  '00000000-0000-0000-0000-000000000003',
  '00000000-0000-0000-0000-000000000001',
  '00000000-0000-0000-0000-000000000002',
  'MAIN',
  'Main Warehouse',
  true,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
)
ON CONFLICT ("id") DO NOTHING;
