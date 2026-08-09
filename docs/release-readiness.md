# Release Readiness

This document is the evidence index for Phase 8. It intentionally separates automated checks from operational approvals that cannot be inferred from a local build.

## Automated Evidence

- Tenant isolation integration coverage rejects cross-tenant warehouse and item payloads.
- Permission checks are enforced in server actions and protected routes.
- Prisma migrations are applied and validated against the local PostgreSQL database.
- Unit, integration, production build, smoke, and RTL checks run locally.
- Tenant-scoped backup export now produces a server-generated JSON snapshot with a checksum and audit event.
- Uploaded backup files are validated before any restore workflow; browser restore does not overwrite data.
- `npm run release:check` reads the evidence artifacts below and does not accept environment variables as operational proof.

## Evidence Artifacts

- [Route geometry and axe sweep](../audit/release/route-geometry.json) — 21 authenticated routes, seven viewport widths, no geometry issues or axe violations.
- [Backup restore drill](../audit/release/backup-restore.json) — isolated PostgreSQL restore, checksum, row counts, quantities, balances, invoice totals, and ledger totals match.
- [Security review](../audit/release/security-review.json) — authentication, tenant isolation, permissions, platform-admin, backup, and AI secret handling controls.
- [Authenticated load test](../audit/release/load-test.json) — dashboard, products, movements, reports, local assistant queries, and concurrent health probes.
- [Dependency audit](../audit/release/dependency-audit.json) — `npm audit --omit=dev --audit-level=high --json` result.
- [Bundle analysis](../audit/release/bundle-analysis.json) — shared and tracked-route JavaScript budgets with dominant client chunks.
- [Lighthouse median runs](../audit/release/lighthouse.json) — three authenticated mobile and desktop dashboard runs with performance, accessibility, and best-practice medians.

## Operational Evidence Required Before Production

| Gate | Required evidence | Current state |
| --- | --- | --- |
| Data safety | Restore a backup into an isolated database and compare row counts and financial totals | Evidence recorded |
| Authorization | Security review of authentication, tenant isolation, and platform-admin controls | Evidence recorded |
| Performance | Load test dashboard, inventory, orders, and reports with representative data | Evidence recorded |
| Operations | Monitoring, alert routing, incident owner, and support runbook | [Runbook](production-support-runbook.md); production alert routing remains deployment-specific |
| Pilots | Pharmacy, manufacturing, and wholesale pilot sign-off | Pending pilot customers |

## Current automated release result

- Next.js 16.3.0 is the verified release baseline; the default Turbopack production build and full 11-test E2E suite pass.
- Dependency audit passes the required high/critical gate (`high: 0`, `critical: 0`); ExcelJS/uuid remain moderate transitive advisories.
- Backup restore, security review, load testing, route geometry, full-document axe, RTL, health, and security-header evidence pass.
- Strict gate remains intentionally blocked by the strict shared-JS budget (102 kB measured versus 90 kB) and mobile Lighthouse performance (median 70 versus the 90 target). Desktop Lighthouse performance is 99, and mobile/desktop accessibility and best-practices are 100.

## Strict Gate

CI or a release operator can run:

```powershell
node scripts/backup-restore-drill.mjs
node scripts/security-review.mjs
node scripts/load-test.mjs
node scripts/dependency-audit.mjs
npm run release:check -- --strict
```

The strict gate validates artifact contents and existence. Regenerate the artifacts after a production-build, database, dependency, or security-boundary change.
