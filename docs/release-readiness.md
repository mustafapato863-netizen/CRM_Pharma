# Release Readiness

This document is the evidence index for Phase 8. It intentionally separates automated checks from operational approvals that cannot be inferred from a local build.

## Automated Evidence

- Tenant isolation integration coverage rejects cross-tenant warehouse and item payloads.
- Permission checks are enforced in server actions and protected routes.
- Prisma migrations are applied and validated against the local PostgreSQL database.
- Unit, integration, production build, smoke, and RTL checks run locally.
- Tenant-scoped backup export now produces a server-generated JSON snapshot with a checksum and audit event.
- Uploaded backup files are validated before any restore workflow; browser restore does not overwrite data.
- `npm run release:check` reports the current gate state.

## Operational Evidence Required Before Production

| Gate | Required evidence | Current state |
| --- | --- | --- |
| Data safety | Restore a backup into an isolated database and compare row counts and financial totals | Pending manual drill |
| Authorization | Security review of authentication, tenant isolation, and platform-admin controls | Automated tests exist; formal review pending |
| Performance | Load test dashboard, inventory, orders, and reports with representative data | Pending load test |
| Operations | Monitoring, alert routing, incident owner, and support runbook | Pending production setup |
| Pilots | Pharmacy, manufacturing, and wholesale pilot sign-off | Pending pilot customers |

## Strict Gate

CI or a release operator can run:

```powershell
$env:RELEASE_BACKUP_RESTORE_VERIFIED = "true"
$env:RELEASE_SECURITY_REVIEW = "passed"
$env:RELEASE_LOAD_TEST = "passed"
npm run release:check -- --strict
```

The application must not be called production-ready until those three operational evidence values are backed by real records, not only environment variables.
