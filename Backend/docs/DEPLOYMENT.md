# Riwaaz — Deployment & Operations

Operational guide for the Riwaaz Phase 2 architecture: a Next.js storefront on
Vercel, an Express + MongoDB API on Render (or Railway), MongoDB Atlas and
Cloudinary.

> **Secrets policy:** this document lists variable **names only**. Never commit
> `.env`, never paste values into tickets, screenshots, logs or pull requests.
> Credentials that were shared in chat are considered compromised and must be
> rotated before production.

Related files:

| File | Purpose |
|---|---|
| `Backend/render.yaml` | Render Blueprint for the API |
| `Frontend/vercel.json` | Vercel project configuration |
| `.github/workflows/ci.yml` | Lint, typecheck, test and build for both apps |
| `Backend/docs/SMOKE_TEST.md` | Post-deploy functional and security checks |
| `Backend/.env.example`, `Frontend/.env.example` | Variable names and placeholders |
| `contracts/API_CONTRACT.md` | Endpoint and response contract |

---

## 1. Architecture

```text
Browser
  │
  ├── Vercel (Frontend/)
  │     Next.js server components fetch the API with cache: "no-store"
  │     Admin browser calls the API directly with a Bearer access token
  │
  ├── Render or Railway (Backend/)
  │     Express 5 + TypeScript, /api/v1, /health, /api-docs
  │
  ├── MongoDB Atlas
  │     Database `Riwaaz`; products, collections, reviews, homepage, settings, user
  │
  └── Cloudinary
        Folder `riwaaz`; admin-uploaded product, hero and brand images

Cart and checkout are local. Orders are handed off to WhatsApp, Messenger or
Instagram; the backend stores no orders or payments.
```

Runtime entry points:

| File | Purpose |
|---|---|
| `Backend/src/server.ts` | Connects Mongoose, starts HTTP, handles `SIGTERM`/`SIGINT` |
| `Backend/src/app.ts` | Express app, CORS, Helmet, compression, `/health`, `/api/v1`, `/api-docs` |
| `Backend/src/app/config/env.ts` | Boot-time environment validation |
| `Backend/src/app/docs/swagger.ts` | OpenAPI 3 specification |
| `Frontend/src/features/catalog/repository.ts` | Storefront API reads (`cache: "no-store"`) |
| `Frontend/src/lib/axios.ts` | Admin client, Bearer token and refresh handling |

---

## 2. Local setup

Run each app from its own directory. Node.js >= 20.19 is required; CI and the
Render Blueprint pin Node.js 22.

```bash
cd Backend
npm ci
cp .env.example .env        # fill locally; never commit
npm run dev                 # http://localhost:5000

cd ../Frontend
npm ci
cp .env.example .env.local  # fill locally; never commit
npm run dev                 # http://localhost:3000
```

Useful backend commands:

```bash
npm run dev         # tsx watch
npm run lint
npm run typecheck
npm run build
npm start           # node dist/server.js
npm test            # Vitest + mongodb-memory-server
```

Useful frontend commands:

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm start
```

Local URLs:

- API root: `http://localhost:5000/`
- Health: `http://localhost:5000/health`
- Swagger UI: `http://localhost:5000/api-docs/`
- API base: `http://localhost:5000/api/v1`
- Storefront: `http://localhost:3000/`
- Admin sign-in: `http://localhost:3000/admin/signin`

The API starts only after MongoDB connects. A failed connection exits non-zero.

---

## 3. Environment variables

### Frontend (Vercel project settings)

These values are **public** and are baked into the build. Changing them requires
a new deployment.

| Name | Required | Notes |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | Yes | Must include `/api/v1` and no trailing slash. Production example: `https://your-api.onrender.com/api/v1` |
| `NEXT_PUBLIC_SITE_URL` | Yes | Public storefront origin, used for canonical URLs and Open Graph. Example: `https://your-storefront.vercel.app` or the custom domain |

There is no dummy-data flag in Phase 2; the storefront reads the live API.

### Backend (Render/Railway secret environment)

Create the values in the host's environment UI. Never commit them.

| Name | Required | Notes |
|---|---|---|
| `PORT` | Host-provided | Render/Railway inject it. Local default is `5000`. |
| `NODE_ENV` | Yes | `production` on the host. |
| `DB_URL` | Yes | Atlas connection string including the database name. URL-encode special characters in the password. |
| `JWT_ACCESS_SECRET` | Yes | Long random value, at least 16 characters, different from the refresh secret. |
| `JWT_ACCESS_EXPIRES` | Optional | Default `15m`. |
| `JWT_REFRESH_SECRET` | Yes | Long random value, different from the access secret. |
| `JWT_REFRESH_EXPIRES` | Optional | Default `7d`. |
| `BCRYPT_SALT_ROUND` | Optional | Integer 8–16; `12` recommended. |
| `SUPER_ADMIN_NAME` | Optional | Default `Super Admin`. |
| `SUPER_ADMIN_USERNAME` | Yes | Applied when the admin is first created. |
| `SUPER_ADMIN_PASSWORD` | Yes | Used only when the bootstrap admin is first created; change it after first login. |
| `FRONTEND_URL` | Yes | Exact production origin, always allowed by CORS. |
| `CORS_ORIGINS` | Recommended | Comma-separated list of additional exact origins, such as Vercel preview URLs. |
| `CLOUDINARY_CLOUD_NAME` | Yes | Production Cloudinary account. |
| `CLOUDINARY_API_KEY` | Yes | Production Cloudinary key. |
| `CLOUDINARY_API_SECRET` | Yes | Production Cloudinary secret. |
| `CLOUDINARY_FOLDER` | Optional | Default `riwaaz`. |

The API validates the environment at boot and exits if anything is missing or
malformed. A production error response never includes `err` or `stack`.

Generate secrets with a password manager or:

```bash
openssl rand -base64 48
```

Use a different value for each secret.

---

## 4. MongoDB Atlas

1. Create a project and a production cluster. Use M10 or higher for production
   if you need Atlas-managed backups; shared M0/M2 tiers do not provide the same
   backup guarantees (see section 15).
2. Create a dedicated database user with a strong password, not the Atlas
   account password.
3. Network access: allow the Render/Railway egress addresses. Use
   `0.0.0.0/0` only while setting up and remove it before launch.
4. Copy the connection string into `DB_URL`. Include the database name, for
   example `.../Riwaaz?retryWrites=true&w=majority`.
5. URL-encode special characters in the password.
6. Seed once after the API is healthy (section 9).

Atlas checklist:

- [ ] Dedicated database user, least privilege
- [ ] IP allow-list limited to the host
- [ ] Production tier with backups enabled
- [ ] Alerts on connections, disk, CPU and slow queries
- [ ] Credentials rotated after the initial hand-off
- [ ] Restore procedure tested against a scratch cluster

---

## 5. Cloudinary

Use the production Cloudinary account, never the old/shared project.

1. Copy the cloud name, API key and API secret into the host environment.
2. Set `CLOUDINARY_FOLDER=riwaaz` (or the chosen production folder).
3. Admin uploads go to:
   - `<folder>/products/<slug>`
   - `<folder>/collections/<slug>`
   - `<folder>/homepage`
   - `<folder>/settings`

Images are deleted when replaced or when the owning product/collection is
deleted. There is no seed uploader; every image is uploaded through the admin.

Cloudinary checklist:

- [ ] Production account only
- [ ] API secret stored in the host secret manager
- [ ] Signed server-side uploads; no unsigned preset required
- [ ] Folder exists or is created implicitly
- [ ] Old project credentials revoked
- [ ] Usage/quota alert configured

---

## 6. Backend hosting on Render

The repository includes `Backend/render.yaml`.

1. Push the branch, merge to `main`, and let CI pass.
2. In Render: **New → Blueprint**, connect the repository, choose `main`, and set
   **Blueprint Path** to `Backend/render.yaml`.
3. Render reads `rootDir: Backend`, builds with
   `npm ci --include=dev && npm run build`, starts with `npm start`, and checks
   `/health`.
4. Fill every `sync: false` value when prompted. The Blueprint contains names
   and non-secret defaults only.
5. Confirm the service is on a paid instance type. Free instances spin down and
   produce cold starts; they are not suitable for the production storefront.
6. Confirm the health check passes and the deploy log shows a connected MongoDB
   and a listening server.

The Blueprint sets `autoDeployTrigger: commit`, so pushes to the linked branch
deploy automatically. Build filters redeploy the API for changes under
`Backend/**` or `contracts/**`.

### Railway alternative

If using Railway instead of Render:

1. New Project → Deploy from repository.
2. Service root directory: `Backend`.
3. Build: `npm ci --include=dev && npm run build`.
4. Start: `npm start`.
5. Health check: `/health`.
6. Add the same variables from section 3 with `NODE_ENV=production`.

Both platforms send `SIGTERM`; `src/server.ts` closes the HTTP server and
disconnects Mongoose. Keep `maxShutdownDelaySeconds` at 30 or higher.

## 6A. Vercel (serverless alternative)

The API can also run as a Vercel Function. `Backend/vercel.json` rewrites every
request to `api/index.ts`; that entry boots MongoDB once per cold start and
calls the Express app defined in `src/app.ts`. `render.yaml` can be removed if
Vercel becomes the only host.

1. `cd Backend && npx vercel link` and create a project (for example
   `riwaaz-api`).
2. Add the same production env vars as Render, plus
   `API_PUBLIC_URL=https://<api-domain>`. `FRONTEND_URL` and `CORS_ORIGINS`
   must be the exact frontend origin.
3. Atlas -> Network Access: allow `0.0.0.0/0`; serverless IPs are dynamic.
4. `npx vercel --prod`.
5. Verify `/health`, `/api/v1/products?limit=1` and `/api-docs/`.

Limits and behaviour:

- Request bodies are capped at 4.5 MB. The admin now uploads **one image per
  request, up to 4 MB**, and product forms append additional images with
  separate PATCH requests, so every request stays under the cap. A single image
  larger than 4 MB must be compressed or uploaded directly to Cloudinary.
- Rate limits are per instance and reset on cold starts.
- The super admin bootstrap runs on each cold start; it is idempotent.
- The function region is `sin1`, matching the frontend.

---

## 7. Frontend hosting on Vercel

`Frontend/vercel.json` configures the Next.js framework, install/build commands
and the Singapore function region.

1. Import the repository in Vercel.
2. Set **Root Directory** to `Frontend`. This is required for
   `Frontend/vercel.json` to be the project config and for the lockfile to be
   found.
3. Framework preset: Next.js (also explicit in `vercel.json`).
4. Add `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_SITE_URL` for the Production
   environment. Add equivalent values for Preview if previews should work.
5. Deploy. Then set the production domain and HTTPS.
6. Redeploy after changing any `NEXT_PUBLIC_*` value; the old values remain in
   the previous build.

The Next.js build does **not** require a live API. All storefront data reads use
`cache: "no-store"` and render at request time, so the build can complete before
the backend exists. The `NEXT_PUBLIC_*` values are still required because they
are compiled into the client bundle.

Vercel preview deployments receive random URLs. The API CORS allow-list matches
exact origins, so either add the specific preview origin to `CORS_ORIGINS` and
redeploy the API, or use a stable custom preview domain. Wildcards are not
supported by the current CORS implementation.

---

## 8. CORS

Backend:

```text
FRONTEND_URL=https://your-storefront.vercel.app
CORS_ORIGINS=https://your-storefront.vercel.app,https://your-preview.example.com
```

- `FRONTEND_URL` is always allowed.
- `CORS_ORIGINS` accepts a comma-separated list of exact origins.
- Requests with no `Origin` header (server-to-server, curl) are allowed.
- Credentials are disabled; auth travels in the `Authorization` header.
- A disallowed browser origin receives a `403` before the route runs.
- `localhost` is not needed in production unless the team uses it deliberately.

After changing CORS values, redeploy or restart the API and verify a preflight:

```bash
curl -i -X OPTIONS "https://your-api.onrender.com/api/v1/products" \
  -H "Origin: https://your-storefront.vercel.app" \
  -H "Access-Control-Request-Method: GET"
```

Expect `204`/`200` and `Access-Control-Allow-Origin` equal to the production
origin.

---

## 9. Content management

There is no seed script and no seed contract. After the API is healthy, sign in
to the admin and create the catalogue, collections, homepage and settings.

- The super admin is created from `SUPER_ADMIN_*` on first boot; existing
  accounts are not reset.
- Products, collections, reviews, homepage and settings are managed at
  `/admin`.
- Images are uploaded through the admin to Cloudinary.
- For a fresh environment, start with collections, then products, then the
  homepage sections and settings.

## 10. Health, readiness and data freshness

`GET /health` is the only readiness probe:

- `200` with `{ success: true, data: { status: "ok", database: "connected", uptime } }`
  when Mongoose is connected.
- `503` with `status: "degraded"` and `database: "disconnected"` when it is not.

`GET /` is a lightweight JSON banner, not a readiness probe. Use `/health` for
Render/Railway and for uptime monitoring.

Quick production checks:

```bash
curl -i https://your-api.onrender.com/health
curl -i https://your-api.onrender.com/api-docs/
curl -i "https://your-api.onrender.com/api/v1/products?limit=1"
```

Expected public responses: `200`, `200`, `200` with the catalogue size you created
in the admin.

Frontend freshness:

- `Frontend/src/features/catalog/repository.ts` uses `fetch(..., { cache: "no-store" })`
  for products, collections, homepage, settings, product detail and reviews.
- Product and homepage data loaders are request-time; there is no ISR page cache
  or webhook invalidation to configure.
- Admin screens call the API directly through `Frontend/src/lib/axios.ts`; they
  never read the storefront cache.
- An admin edit is therefore visible on the next storefront request. Cloudinary
  images may still be cached by the browser/CDN; a replaced image normally gets
  a new URL. If an old image persists, purge it in Cloudinary and reload.

This design is why CI can build the frontend without a backend: the build does
not execute storefront data fetches.

---

## 11. Swagger and Postman

Swagger:

- UI: `https://your-api.onrender.com/api-docs/`
- Spec source: `Backend/src/app/docs/swagger.ts`
- Click **Authorize** and paste the access token from `POST /api/v1/auth/login`.

The spec documents health, auth, products (public and admin multipart),
collections, homepage, settings, reviews (public and admin) and dashboard stats,
including Bearer security, enums, pagination and the error envelope.

Postman:

- `Backend/postman/riwaaz.postman_collection.json`
- `Backend/postman/riwaaz.postman_environment.json`

Set `adminUsername` and `adminPassword` locally, run **Auth → Login**, then the
collection stores `accessToken` and `refreshToken`. Do not export an environment
containing live tokens.

Swagger is public by default. If the team wants it private in production, put it
behind the host's access control or a proxy rule; do not add auth to the app just
for the docs without a contract change.

---

## 12. Admin API surface (Phase 2)

Every route below except the two public auth routes requires
`Authorization: Bearer <accessToken>` and the `SUPER_ADMIN` or `ADMIN` role.

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/auth/login` | Public login; rate limited |
| `POST` | `/auth/refresh-token` | Public refresh; rate limited |
| `POST` | `/auth/logout` | Invalidate refresh token via `tokenVersion` |
| `POST` | `/auth/change-password` | Change the admin password |
| `GET` | `/auth/me` | Current admin |
| `GET` | `/products/admin` | Admin product list, including drafts; `status` filter |
| `GET` | `/products/admin/:slug` | Full editable product, including drafts |
| `POST` | `/products` | Create product (multipart) |
| `PATCH` | `/products/:id` | Update product, images, `imagesOrder` (multipart) |
| `DELETE` | `/products/:id` | Delete product, images and its reviews |
| `GET` | `/collections/admin` | Every collection, including inactive |
| `POST` | `/collections` | Create collection (multipart) |
| `PATCH` | `/collections/:id` | Update collection (multipart) |
| `DELETE` | `/collections/:id` | Delete collection; `409` if products reference it |
| `GET` | `/homepage/admin` | Raw homepage singleton, including inactive sections |
| `PATCH` | `/homepage` | Update hero/sections (multipart) |
| `PATCH` | `/settings` | Update settings and brand images (multipart) |
| `GET` | `/reviews` | Admin review list with product and visibility |
| `PATCH` | `/reviews/:id` | Hide/show a review |
| `DELETE` | `/reviews/:id` | Delete a review |
| `GET` | `/dashboard/stats` | Product, stock, collection and review counts |

Phase 2 additions are the admin reads (`/products/admin`,
`/products/admin/:slug`, `/collections/admin`, `/homepage/admin`) and
`imagesOrder` on product updates. Public product reads exclude drafts; public
collections exclude inactive collections.

---

## 13. Deploy sequence

### First production deploy

1. CI is green on `main` (`.github/workflows/ci.yml`).
2. Atlas cluster, database user and network access are ready.
3. Cloudinary production account and folder are ready.
4. Create the Render Blueprint from `Backend/render.yaml`; enter the secrets.
5. Wait for `/health` to return `200` with `database: "connected"`.
6. Create collections, products, homepage and settings in the admin.
7. Import the repository in Vercel with root directory `Frontend`; set
   `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_SITE_URL`.
8. Deploy Vercel and attach the production domain.
9. Set `FRONTEND_URL`/`CORS_ORIGINS` to the final origin and redeploy the API.
10. Run `Backend/docs/SMOKE_TEST.md`.

### Subsequent deploys

1. Merge to `main` only after CI passes.
2. Render redeploys on commit; Vercel deploys automatically.
3. Watch the Render health check and deploy logs.
4. If the API contract changed, deploy the backend first, then the frontend.
5. Run the smoke test for changed areas.
6. Redeploy the frontend after any `NEXT_PUBLIC_*` change.

There are no database migrations. Content is created and maintained in the admin.

---

## 14. Rollback

Decide which layer failed; roll back the smallest safe layer.

| Symptom | Action |
|---|---|
| Frontend regression only | In Vercel, promote the last good deployment (Deployments → previous → Promote/Rollback), or revert the frontend commit and redeploy. |
| Backend regression only | In Render, redeploy the last good commit, or `git revert` the offending commit and let CI + auto-deploy run. |
| Bad API contract change | Roll back the frontend first, then the backend; verify CORS and auth still work. |
| Corrupt database | Restore an Atlas snapshot to a new cluster, point `DB_URL` at it, deploy, verify, then retire the old cluster. Never restore over the only copy. |

Rollback rules:

- A code rollback does not roll back data or Cloudinary assets.
- Do not roll back the backend below a contract that the deployed frontend
  relies on.
- Keep the previous deployment's environment variables available; `NEXT_PUBLIC_*`
  values live in the old build and may differ.
- After rollback, run the health check and the smoke test before reopening
  traffic.

---

## 15. Monitoring, logs and backups

Monitoring:

- Render HTTP health check on `/health` (database-aware). A failing check holds
  a new deploy and restarts an unhealthy instance.
- Render logs: request lines via Morgan `combined` in production, and
  startup/shutdown messages.
- Atlas alerts: connections, disk, CPU, slow queries and replication.
- Atlas metrics: operation counts and connection saturation.
- Cloudinary usage and quota alerts.
- Vercel deployment status and function logs for `/api/search` and dynamic
  pages.
- Optional external uptime check on `/health` and the storefront home page.

Logging rules:

- Log counts and status codes, never passwords, tokens, full emails or secrets.
- Startup errors redact MongoDB and Cloudinary URLs.
- Production error responses return `err: null` and `stack: null`.
- Use the platform log drain; never commit log files.

Backups:

- Atlas-managed cloud backups require M10 or higher. Shared M0/M2 tiers do not
  provide the same automated snapshot guarantees; if staying on a shared tier,
  schedule `mongodump` to encrypted object storage and test the restore.
- Keep at least one restore test per quarter: restore to a scratch cluster,
  point a staging API at it, and verify product/review/homepage/settings reads.
- Back up Cloudinary originals separately if the images are business-critical.
- Code and configuration are in Git; secrets are in the host secret managers.
- No orders or payments exist to back up.

---

## 16. Credential rotation (required before production)

The credentials originally shared in chat are considered compromised.

1. **MongoDB:** create a new database user/password, update `DB_URL` in Render,
   deploy, verify `/health` and a product read, then delete the old user.
2. **Cloudinary:** create a new API key/secret, update the host environment,
   deploy, verify an admin image upload, then revoke the old key.
3. **JWT:** generate new access and refresh secrets, update the host, deploy.
   All existing access and refresh tokens become invalid; log in again.
4. **Super admin password:** sign in with the old password and call
   `POST /api/v1/auth/change-password`. If the old password is unknown, reset it
   through a controlled user repair with database access, then change it through
   the API.
5. **Hosting accounts:** rotate Render/Vercel API tokens and remove stale team
   members or deploy keys.
6. Verify the old credentials fail, old refresh tokens return `401`, and no
   secret appears in logs or build output.
7. Never put `.env` in builds, artifacts, screenshots or support tickets.

---

## 17. Smoke test

The full checklist is in `Backend/docs/SMOKE_TEST.md`. At minimum, after every
production deploy:

- [ ] `GET /health` returns `200` with `database: "connected"`
- [ ] Home, `/products`, a product detail and `/cart` render at 390px and 1440px
- [ ] Public product list returns the catalogue; filters and search work
- [ ] Product reviews load and a test review can be submitted
- [ ] Cart shows WhatsApp, Messenger and Instagram handoff links
- [ ] Admin sign-in works; dashboard stats load
- [ ] Product create/edit with image upload works; delete removes the product
- [ ] Homepage and settings updates appear on the storefront after reload
- [ ] Admin can hide/delete a review
- [ ] Disallowed CORS origin is rejected; production errors omit stack traces
- [ ] No console errors and no mixed-content warnings

---

## 18. Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Process exits at boot with "Invalid environment variables" | Missing or malformed env | Compare the host env with `Backend/.env.example`; check `FRONTEND_URL` is a valid URL and secrets meet minimum lengths |
| `/health` returns `503` | Mongo not connected | Check `DB_URL`, Atlas IP allow-list, database user and cluster status |
| Render build cannot find `tsc` | Dev dependencies omitted during install | Keep `npm ci --include=dev` in the build command |
| Login returns `401` for a known password | Password was rotated, or the bootstrap admin was never created | Check `SUPER_ADMIN_*` on boot; change the password through the API |
| Login returns `429` | Auth rate limit | Wait for the window; check proxy/trust settings |
| Admin request returns `401` after a while | Access token expired or JWT secret changed | The axios client refreshes once; otherwise sign in again |
| CORS error in the browser | Origin missing or preview URL changed | Add the exact origin to `CORS_ORIGINS`, redeploy the API, and retry the preflight |
| Storefront shows stale content | Expected only for browser/CDN image caches, not API data | API reads are `no-store`; verify the deployed code and Cloudinary URL, then purge the image if needed |
| Images `404` | Wrong Cloudinary account or folder | Verify `CLOUDINARY_*` and `CLOUDINARY_FOLDER`; re-upload from the admin |
| Product create fails with "One or more collections do not exist" | Bad collection IDs | Fetch current IDs from `GET /api/v1/collections` |
| Upload fails with `400` | Unsupported type or file over 5MB | Use an image under the limit; check the multer error message |
| `/api-docs/` shows no routes | Stale browser cache | Hard refresh; verify the deployed build contains the Swagger spec |
| Tests fail downloading MongoDB | No cached binary or blocked network | Allow the download or restore the `~/.cache/mongodb-binaries` CI cache |
| Vercel site calls the wrong API | `NEXT_PUBLIC_*` baked into an older build | Update the Vercel env and redeploy the project |

---

## 19. Go-live checklist

- [ ] CI green on `main` (frontend and backend)
- [ ] Production Atlas tier, least-privilege user, restricted IP allow-list
- [ ] Backups enabled and a restore has been tested
- [ ] Production Cloudinary account, folder and quota alert
- [ ] Render Blueprint deployed from `Backend/render.yaml`, paid instance
- [ ] `/health` returns `200` with `database: "connected"`
- [ ] Catalogue, collections, homepage and settings created in the admin
- [ ] Vercel root directory `Frontend`, production domain and TLS active
- [ ] `NEXT_PUBLIC_API_URL` ends in `/api/v1`; `NEXT_PUBLIC_SITE_URL` is the final origin
- [ ] `FRONTEND_URL` and `CORS_ORIGINS` contain the exact production origin
- [ ] Admin login works; bootstrap password changed
- [ ] All credentials that appeared in chat rotated
- [ ] Smoke test passed at 390px and 1440px
- [ ] Monitoring and alerts enabled; rollback path tested
- [ ] No secrets in the repository, build logs or screenshots
