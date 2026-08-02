# Local QA Report

Date: 2026-08-02

## Environment

- Database: local PostgreSQL `CRM_DB` on `localhost:5432`.
- Prisma migrations: up to date, 3 migrations applied.
- Test user: `admin`, active, password verification passed for the configured local password.
- Browser: Microsoft Edge through Playwright channel `msedge`.

## Verified Scenarios

- Login page fields and submit control are reachable.
- Invalid credentials remain on the login page and show an error.
- Unauthenticated users are redirected from protected routes to login.
- Authenticated admin can open dashboard, products, product creation, batches, batch creation, parties, stock, stock-in, stock-out, purchases, sales, payments, returns, inventory movements, ledger, expiry alerts, reports, users, settings, and backup.
- No `Application error` was rendered on the verified routes.
- DataGrid client pagination no longer receives an invalid `rowCount` prop.
- Arabic mode sets the document and MUI DataGrid direction to RTL.
- Arabic inventory movements and stock quick-entry screens were visually checked; the sidebar stays on the right and the quick-entry action row keeps readable control spacing.

## Execution

```powershell
npx prisma migrate status
npm run test:e2e:seed
$env:PLAYWRIGHT_SERVER_MODE = "production"
$env:PLAYWRIGHT_BROWSER_CHANNEL = "msedge"
$env:NEXT_DIST_DIR = ".next-e2e"
$env:PLAYWRIGHT_DIST_DIR = ".next-e2e"
$env:PLAYWRIGHT_PORT = "3113"
npm run test:e2e
```

Result: 5 tests passed, including the 20-route authenticated workspace and operation-entry sweep plus the Arabic RTL visual regression check.

## Notes

- The production-style server was used for the route sweep because Next dev compilation can take longer than the browser navigation timeout when many heavy MUI routes are opened in sequence.
- The E2E production build uses `.next-e2e` so an already-running local Next dev server cannot overwrite the test build in `.next`.
- The E2E seed only upserts the dedicated test admin account. It does not delete products, batches, parties, invoices, or movements.
