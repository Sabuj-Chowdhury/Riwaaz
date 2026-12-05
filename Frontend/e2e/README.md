# Riwaaz E2E suite

Playwright runs against the running local stack using system Chrome.

## Prerequisites

- Frontend on `http://localhost:3000` (`npm run dev` in `Frontend/`)
- API on `http://localhost:5000/api/v1` (`npm run dev` in `Backend/`, health at `/health`)
- Seeded data and `SUPER_ADMIN_USERNAME` / `SUPER_ADMIN_PASSWORD` in `Backend/.env`

If either server or the admin credentials are unavailable, every test skips
with an explicit reason instead of passing.

## Commands

```bash
npm run test:e2e
npm run test:e2e:ui
```

Overrides: `E2E_BASE_URL`, `E2E_API_URL`.

## Coverage

- Storefront: home sections, product detail, cart, delivery form, WhatsApp
  message, Messenger/Instagram clipboard handoff.
- Catalog: collection, price and stock filters, sort, load more, search overlay
  closing without losing filters.
- Reviews: publish a review, see it immediately, delete it through the admin API.
- Admin: real sign-in, dashboard, product list, stock persistence/revert,
  product create with image upload + storefront visibility + delete,
  collection create/delete, homepage and settings save/restore.
- Auth guard: signed-out `/admin` redirects to `/admin/signin`.

## Isolation

Every test gets a fresh browser context. Admin tests share one worker-level
session (created once via the API, refreshed by the real sign-in test) so the
suite does not consume the auth rate limit. Every mutation is deleted or
restored in a `finally` block, including failed tests.

Artifacts from failed runs land in `test-results/` (ignored by git).
