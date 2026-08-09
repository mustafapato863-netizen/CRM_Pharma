# Production Support Runbook

## Service checks

- Readiness: `GET /api/health`. A healthy response is HTTP 200 with `{ "status": "ok", "database": "ok" }`.
- A degraded response is HTTP 503 and intentionally omits connection strings, credentials, and provider details.
- Inspect structured application logs for the request path, actor, tenant, and error class. Never log authorization headers, API keys, passwords, or full provider responses.

## Deployment

1. Confirm the production `.env` contains `DATABASE_URL`, `NEXTAUTH_URL`, and an `AUTH_SECRET` or `NEXTAUTH_SECRET`.
2. Run migrations with `npx prisma migrate deploy`.
3. Build with `npm run build` and start with `npm run start`.
4. Verify `/api/health`, login, one read-only dashboard route, and the local assistant query.
5. Run `npm run release:check -- --strict` against fresh evidence artifacts before promoting traffic.

## Backup and restore

- Use the tenant-scoped backup export from the Backup workspace. Exported snapshots are server-generated and checksummed.
- Validate an uploaded snapshot before any restore workflow. The browser restore flow does not overwrite live data.
- For a release drill, run `node scripts/backup-restore-drill.mjs`; it creates and removes an isolated PostgreSQL database and records comparison evidence under `audit/release/`.
- If a real restore is required, stop writes, preserve the original database, restore into a new isolated database, verify row counts and financial totals, then switch the connection only after owner approval.

## AI assistant

- The default path is local CRM retrieval, followed by reviewed FAQ/internal knowledge.
- External providers are optional and server-only. Configure `API_AI_KEY` in the server environment, never in browser storage.
- Admins can view provider configuration status; the browser receives only `configured`, `provider`, and `localAvailable`.
- If an external provider fails, use local/FAQ answers while checking provider quota and server logs. Do not paste provider secrets into tickets.

## Incident handling

- **Database unavailable:** remove the instance from rotation, verify PostgreSQL availability and pool saturation, then use `/api/health` until healthy.
- **Authentication failure:** verify `AUTH_SECRET` consistency across instances and inspect session callback errors without exposing cookies.
- **Tenant data concern:** stop writes, preserve logs and database snapshots, identify tenant scope, and escalate to the data owner before any corrective mutation.
- **Security event:** rotate affected secrets, preserve evidence, invalidate sessions if required, and document timeline, scope, containment, and follow-up.
