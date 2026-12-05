# Riwaaz API

Express 5 + TypeScript API for the Riwaaz storefront and admin dashboard. It serves the public catalogue, collections, homepage, site settings and product reviews, plus a Bearer-token admin surface for content management. It does not store carts, orders or payments.

## Live

| Resource | URL |
|---|---|
| API | <https://riwaaz-flame.vercel.app> |
| Swagger UI | <https://riwaaz-flame.vercel.app/api-docs/> |
| Health | <https://riwaaz-flame.vercel.app/health> |

The health endpoint returns `200` when Mongoose is connected and `503` when the database is unavailable. Swagger and the health probe are public.

---

## 1. Stack

| Layer | Choice |
|---|---|
| Runtime | Node.js 20.19+ |
| HTTP | Express 5 |
| Language | TypeScript (strict) |
| Database | MongoDB via Mongoose 9 |
| Validation | Zod 4 |
| Auth | JWT, Bearer access tokens only |
| Files | Cloudinary + Multer memory storage |
| Tests | Vitest + `mongodb-memory-server` |
| Deployment | Vercel serverless (`sin1`) |
| Hardening | Helmet, compression, CORS, Morgan, express-rate-limit |

No cookies, no server sessions, no Passport, no orders or payment providers.

---

## 2. Architecture

Every request follows the same path:

```text
app
  → helmet, compression, CORS, JSON/urlencoded body parsers, morgan
  → /api/v1 router
  → module route
  → controller
  → service
  → Mongoose model
```

`src/app.ts` builds the Express application and mounts:

| Mount | Purpose |
|---|---|
| `/` | Lightweight JSON banner |
| `/health` | Database-aware readiness probe |
| `/api/v1` | Contract API |
| `/api-docs` | Swagger UI |

The `/api/v1` mount also installs `cacheControl`, which decides whether a response may be cached publicly (see section 11).

Shared infrastructure:

| Utility | Role |
|---|---|
| `sendResponse` | Writes the success envelope `{ success, message, meta?, data }` |
| `tryCatch` | Wraps async controllers and forwards rejections to Express |
| `AppError` | Operational error with an HTTP status code |
| `globalErrorHandler` | Normalizes Zod, Mongoose, duplicate-key, body-parser and app errors |
| `notFound` | Returns the standard 404 envelope for unknown routes |
| `checkAuth` | Bearer parsing, token verification, user lookup and role guard |
| `validateRequest` | Parses and validates JSON or multipart `data` payloads |
| `cacheControl` | Sets public or `no-store` cache headers |
| `QueryBuilder` | Generic filtering, search, sorting and pagination helper |

Success envelope:

```json
{
  "success": true,
  "message": "Products retrieved",
  "meta": { "page": 1, "limit": 12, "total": 24, "totalPage": 2 },
  "data": []
}
```

`meta` is present only on paginated list endpoints. Services use `.lean()` and explicit projections for public reads.

---

## 3. Directory layout

```text
Backend/
├── api/
│   └── index.ts                  # Vercel function entry → src/app/vercel.ts
├── docs/
│   ├── DEPLOYMENT.md
│   └── SMOKE_TEST.md
├── postman/
├── scripts/
│   ├── benchmark-public.ts
│   └── verify-indexes.ts
├── src/
│   ├── app.ts                    # Express app
│   ├── server.ts                 # Long-running host entry
│   └── app/
│       ├── config/               # env, Cloudinary, Multer, redaction
│       ├── modules/
│       │   ├── auth/
│       │   ├── user/
│       │   ├── product/
│       │   ├── collection/
│       │   ├── homepage/
│       │   ├── settings/
│       │   ├── review/
│       │   └── dashboard/
│       ├── routes/               # /api/v1 router composition
│       ├── middlewares/          # auth, cache, errors, rate limits, validation
│       ├── helpers/              # Mongo/Zod error normalizers
│       ├── utils/                # JWT, uploads, response, slugify, tryCatch
│       ├── errorHelpers/         # AppError
│       ├── interface/            # shared request/error types
│       ├── docs/                 # OpenAPI specification
│       └── vercel.ts             # Serverless handler with cached Mongo connect
├── .env.example
├── package.json
├── render.yaml
├── tsconfig.json
├── vercel.json
└── vitest.config.ts
```

Each module follows `*.route.ts`, `*.controller.ts`, `*.service.ts`, `*.model.ts`, `*.interface.ts` and `*.validation.ts`.

---

## 4. Modules

| Module | Responsibility | Key files |
|---|---|---|
| `auth` | Login, refresh rotation, logout, password change, current admin | `auth.route.ts`, `auth.controller.ts`, `auth.service.ts`, `auth.validation.ts`, `auth.rateLimit.ts`, `auth.middleware.ts` |
| `user` | Admin user schema, safe public shape and super-admin bootstrap | `user.model.ts`, `user.service.ts`, `user.interface.ts` |
| `product` | Catalogue, public/admin reads, multipart CRUD, images, related products | `product.route.ts`, `product.service.ts`, `product.model.ts`, `product.validation.ts` |
| `collection` | Public/admin collection reads, multipart CRUD, deletion guards | `collection.route.ts`, `collection.service.ts`, `collection.model.ts` |
| `homepage` | Hero and collection-backed product sections | `homepage.route.ts`, `homepage.service.ts`, `homepage.model.ts` |
| `settings` | Branding, contact, social and SEO singleton | `settings.route.ts`, `settings.service.ts`, `settings.model.ts` |
| `review` | Public submission and product reviews, admin moderation | `review.route.ts`, `review.service.ts`, `review.model.ts` |
| `dashboard` | Admin counts and recent products | `dashboard.route.ts`, `dashboard.service.ts` |

`user.route.ts` is mounted at `/users` but currently has no endpoints; authentication and bootstrap go through the `auth` module and `ensureSuperAdminUser`.

---

## 5. API endpoints

Base path: `/api/v1` unless marked otherwise. Auth values: **Public**, **Bearer** (any authenticated admin), **Admin** (`SUPER_ADMIN` or `ADMIN`), or **Rate-limited**.

### Auth

| Method | Path | Auth | Purpose |
|---|---|---|---|
| `POST` | `/auth/login` | Public, rate-limited | Username/password login; returns access and refresh tokens plus the admin |
| `POST` | `/auth/refresh-token` | Public, rate-limited | Rotate a refresh token into a new token pair |
| `POST` | `/auth/logout` | Bearer | Increment `tokenVersion`, invalidating refresh tokens |
| `POST` | `/auth/change-password` | Bearer | Change the current admin password; increments `tokenVersion` |
| `GET` | `/auth/me` | Bearer | Return the current admin |

### Products

| Method | Path | Auth | Purpose |
|---|---|---|---|
| `GET` | `/products` | Public | Paginated published catalogue with search, collection, price, stock and sort filters |
| `GET` | `/products/:slug` | Public | Published product detail, rating summary and up to four related products |
| `GET` | `/products/admin` | Admin | Paginated admin list including drafts, with an optional `status` filter |
| `GET` | `/products/admin/:slug` | Admin | Full editable product, including drafts; no `related` array |
| `POST` | `/products` | Admin, multipart | Create a product with optional image files |
| `PATCH` | `/products/:id` | Admin, multipart | Update fields, delete images, reorder images or append new files |
| `DELETE` | `/products/:id` | Admin | Delete the product, its Cloudinary images and its reviews |

### Collections

| Method | Path | Auth | Purpose |
|---|---|---|---|
| `GET` | `/collections` | Public | Active collections ordered by `displayOrder` |
| `GET` | `/collections/:slug` | Public | One active collection |
| `GET` | `/collections/admin` | Admin | Every collection, including inactive ones |
| `POST` | `/collections` | Admin, multipart | Create a collection with an optional image |
| `PATCH` | `/collections/:id` | Admin, multipart | Update a collection or replace its image |
| `DELETE` | `/collections/:id` | Admin | Delete an unreferenced collection and its image; `409` when products or homepage sections use it |

### Homepage

| Method | Path | Auth | Purpose |
|---|---|---|---|
| `GET` | `/homepage` | Public | Hero plus active, ordered sections with populated product cards |
| `GET` | `/homepage/admin` | Admin | Raw singleton, including inactive sections and collection ObjectIds |
| `PATCH` | `/homepage` | Admin, multipart | Replace hero and sections; optional hero image file |

### Settings

| Method | Path | Auth | Purpose |
|---|---|---|---|
| `GET` | `/settings` | Public | Brand images, contact details, social links and SEO copy |
| `PATCH` | `/settings` | Admin, multipart | Update settings and optionally `logoLight`, `logoDark` or `favicon` |

There is no separate admin settings read; use the public `GET /settings` payload for editor state.

### Reviews

| Method | Path | Auth | Purpose |
|---|---|---|---|
| `GET` | `/products/:slug/reviews` | Public | Visible reviews and the visible rating summary for a published product |
| `POST` | `/reviews` | Public, rate-limited | Submit a review; auto-published |
| `GET` | `/reviews` | Admin | Paginated review list with product and visibility filters |
| `PATCH` | `/reviews/:id` | Admin | Set `isVisible` to hide or restore a review |
| `DELETE` | `/reviews/:id` | Admin | Permanently delete a review |

### Dashboard and health

| Method | Path | Auth | Purpose |
|---|---|---|---|
| `GET` | `/dashboard/stats` | Admin | Product, stock, collection and review counts plus five recent products |
| `GET` | `/health` | Public, root path | Database readiness; not under `/api/v1` |

Additional non-contract surfaces: `GET /` returns the API banner, `GET /api-docs/` serves Swagger, and `/users` is mounted with no handlers.

**Endpoint count:** 30 contract endpoints (5 auth, 7 products, 6 collections, 3 homepage, 2 settings, 5 reviews, 1 dashboard, 1 health). Every path above was checked against the route files.

---

## 6. Auth and session model

- Login issues a JWT access token and a JWT refresh token.
- Access tokens default to `15m`; refresh tokens default to `7d`. Both are configurable.
- Access tokens are sent as `Authorization: Bearer <accessToken>`. No cookies or sessions.
- The token payload includes `userID`, `username`, `role` and `tokenVersion`.
- `checkAuth` loads the user on every protected request and rejects deleted, inactive or missing accounts.
- A token whose `tokenVersion` differs from the stored value is rejected as a revoked session.
- Refresh rotation uses a compare-and-swap on `tokenVersion`; a replayed refresh token fails.
- Logout increments `tokenVersion`, invalidating all refresh tokens for that admin.
- Password change increments `tokenVersion` after saving the new hash.
- Roles are `SUPER_ADMIN` and `ADMIN`; admin routes accept either role.
- Login is limited to 10 attempts per IP per 15 minutes.
- Refresh is limited to 30 rotations per IP per 15 minutes.
- Public review submission is limited to 12 requests per IP per minute.
- `ensureSuperAdminUser` runs at server start and on every Vercel cold start. It creates the configured super admin if missing and repairs name, role and active flags on an existing account. It never resets an existing password.

Login failures return a generic `Invalid username or password`, whether the username is unknown, the account is inactive or the password is wrong.

---

## 7. Data models and relationships

All models use timestamps and disable the Mongoose version key.

### User

| Field | Notes |
|---|---|
| `name` | Required, trimmed |
| `username` | Required, unique, lowercase, indexed |
| `password` | Required, bcrypt hash, `select: false` |
| `role` | `SUPER_ADMIN` or `ADMIN`; defaults to `ADMIN` |
| `isActive` | Default `true` |
| `isDeleted` | Default `false` |
| `lastLoginAt` | Updated on successful login |
| `tokenVersion` | Default `0`; incremented to revoke sessions |

`toJSON` strips the password. API responses use a safe shape without password, `tokenVersion` or `isDeleted`.

### Product

| Field | Notes |
|---|---|
| `name`, `slug` | Slug is generated from the name and made unique with numeric suffixes |
| `description` | Optional text |
| `price` | Required, minimum `0` |
| `images` | Array of Cloudinary URLs |
| `collections` | Array of `Collection` ObjectIds |
| `stockStatus` | `IN_STOCK` or `OUT_OF_STOCK` |
| `sizes` | Non-empty subset of `S`, `M`, `L` |
| `status` | `DRAFT` or `PUBLISHED` |
| `tags` | Searchable string array |
| `fabric`, `careInstructions`, `deliveryInfo`, `returnPolicy` | Optional copy |
| `isFeatured` | Default `false` |
| `displayOrder` | Default `0`, minimum `0` |

Indexes include unique `slug`, `{ status, displayOrder }`, `{ status, price }`, `{ status, createdAt }`, `collections`, and indexes on `name`, `tags` and `description` for regex search.

Public reads require `status: "PUBLISHED"`. Admin reads include both statuses. Related products share a collection and are limited to four.

### Collection

Fields: `name`, unique auto-generated `slug`, `description`, `image`, `displayOrder` and `isActive`. Indexes: unique `slug` and `{ isActive, displayOrder }`.

A collection cannot be deleted while any product references it or any homepage section references it, including inactive sections. Both cases return `409`.

### Review

Fields: `product` (ObjectId reference, required), `name` (2–80), `email` (optional), `rating` (integer 1–5), `comment` (5–1000, plain text), `isVisible` (default `true`) and timestamps.

Indexes: `{ product, isVisible, createdAt }` and `{ isVisible, createdAt }`. Reviews are auto-published; admin can hide or delete them. Deleting a product also deletes its reviews.

### Homepage singleton

A unique `key: "homepage"` document stores:

- `hero`: `image`, `eyebrow`, `title`, `subtitle`, `ctaLabel`, `ctaHref`.
- `sections[]`: `title`, `collection` ObjectId, `limit` (1–24), `displayOrder`, `isActive`, `showShopAll`.

Each section is populated with published products from its collection, ordered by `displayOrder` then newest, up to its limit. Inactive sections are omitted from the public response.

### Settings singleton

A unique `key: "settings"` document stores brand image URLs (`logoLight`, `logoDark`, `favicon`), contact fields (`email`, `phones`, `whatsapp`), social links (`messenger`, `instagram`, `facebook`), `address`, `footerBlurb`, `seoTitle`, `seoDescription` and `copyright`.

Both singleton documents are created on first admin save, not by a seed script.

---

## 8. Validation and errors

Zod schemas cover every write body and the main query sets:

| Area | Rules |
|---|---|
| Auth | Username trimmed and lowercased; password max 72; new password 6–72 and different from the old one |
| Product | Name required, price non-negative, collection IDs must be 24-character hex, sizes unique and at most three, tags and collections capped, update fields optional |
| Collection | Name required and max 100; optional description, display order and active flag |
| Homepage | Hero fields required, CTA `href` must be a relative path beginning with `/`; sections validated and capped at 20 |
| Settings | Valid email, at least one phone, social links must be `https`, bounded text fields |
| Review | Name 2–80, rating integer 1–5, comment 5–1000 with HTML tags rejected, optional email |

`validateRequest` parses the multipart `data` field when it is a JSON string, then replaces `req.body` with the parsed schema output. Invalid JSON returns `400`. Product query strings are parsed in the controller with the query schemas.

Mongoose applies a second layer: required fields, enums, numeric minimums, string lengths and custom validators.

Errors use one envelope:

```json
{
  "success": false,
  "message": "Validation error",
  "errorSource": [{ "path": "price", "message": "Price cannot be negative" }],
  "err": null,
  "stack": null
}
```

The global handler maps:

| Source | Status |
|---|---|
| Duplicate key (`11000`) | `409` |
| Mongoose `CastError` | `400` |
| Mongoose `ValidationError` | `400` |
| Zod error | `400` |
| Body-parser parse failure | `400` |
| Payload too large | `413` |
| Unsupported encoding/charset | `415` |
| `AppError` | Its status code |
| Unknown error | `500` |

Outside production, `err` and `stack` carry diagnostic detail. In production they are always `null`, unknown errors return `Something went wrong`, and 5xx errors are logged with secrets redacted. Rate-limit and not-found responses use the same envelope.

---

## 9. Uploads and Cloudinary

All uploads use a shared Multer instance with memory storage:

| Limit | Value |
|---|---|
| File size | 4 MB per file |
| Files per request | 8 (product route) |
| Allowed MIME types | JPEG, PNG, WebP, AVIF, SVG |
| Storage | Memory buffer, streamed to Cloudinary |

Vercel caps a function request body at 4.5 MB, so the admin flow uploads **one image per request**. Product edits append further images with separate `PATCH /products/:id` calls. The route accepts multiple parts, but production clients should stay at one image per request to remain under the platform cap.

Folder layout below `CLOUDINARY_FOLDER` (default `riwaaz`):

| Asset | Folder |
|---|---|
| Product images | `products/<slug>` |
| Collection image | `collections/<slug>` |
| Homepage hero | `homepage` |
| Brand images | `settings` |

Cloudinary receives `resource_type: "image"`, automatic quality and automatic fetch format.

Cleanup behavior:

- A failed create removes any images already uploaded for that request.
- Product updates delete removed images after the document saves; a failed save removes newly uploaded files.
- Product deletion removes every product image and its reviews.
- Collection image replacement deletes the old image; collection deletion removes its image.
- Homepage hero replacement deletes the previous image.
- Settings image replacement deletes the old `logoLight`, `logoDark` or `favicon`, and failed saves remove newly uploaded files.
- Cloudinary deletion is best-effort and never blocks the database operation.

---

## 10. Caching

Public reads are wrapped by `cacheControl` at the `/api/v1` mount.

| Response type | Header |
|---|---|
| Successful public GET | `Cache-Control: public, max-age=30, stale-while-revalidate=120` |
| Admin, auth, mutations, errors | `Cache-Control: no-store` |
| Public path returning non-200 | `Cache-Control: no-store` |

Public paths are `/products`, a published product by slug, `/products/:slug/reviews`, `/collections`, a collection by slug, `/homepage` and `/settings`. The matcher explicitly excludes `/products/admin` and `/collections/admin`.

Defaults come from `PUBLIC_CACHE_MAX_AGE=30` and `PUBLIC_CACHE_STALE_WHILE_REVALIDATE=120`. Set `PUBLIC_CACHE_ENABLED=false` to emit `no-store` everywhere while debugging.

---

## 11. Environment variables

Names only. Never commit values.

| Name | Required | Purpose |
|---|---|---|
| `PORT` | Host-provided | HTTP port; local default `5000` |
| `NODE_ENV` | Yes | `development`, `production` or `test`; controls logging and error masking |
| `DB_URL` | Yes | MongoDB connection string including the database name |
| `JWT_ACCESS_SECRET` | Yes | Access-token signing secret, at least 16 characters |
| `JWT_ACCESS_EXPIRES` | Optional | Access-token lifetime; default `15m` |
| `JWT_REFRESH_SECRET` | Yes | Refresh-token signing secret, at least 16 characters and different from the access secret |
| `JWT_REFRESH_EXPIRES` | Optional | Refresh-token lifetime; default `7d` |
| `BCRYPT_SALT_ROUND` | Optional | Bcrypt cost, integer 8–16; default `12` |
| `SUPER_ADMIN_NAME` | Optional | Display name for the bootstrap admin; default `Super Admin` |
| `SUPER_ADMIN_USERNAME` | Yes | Bootstrap admin username |
| `SUPER_ADMIN_PASSWORD` | Yes | Bootstrap admin password, used only when the account is first created |
| `FRONTEND_URL` | Yes | Exact frontend origin; always allowed by CORS |
| `CORS_ORIGINS` | Optional | Comma-separated extra exact origins, such as preview deployments |
| `CLOUDINARY_CLOUD_NAME` | Yes | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Yes | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Yes | Cloudinary API secret |
| `CLOUDINARY_FOLDER` | Optional | Root Cloudinary folder; default `riwaaz` |
| `PUBLIC_CACHE_ENABLED` | Optional | Public cache toggle; defaults to enabled |
| `PUBLIC_CACHE_MAX_AGE` | Optional | Public `max-age` seconds; default `30` |
| `PUBLIC_CACHE_STALE_WHILE_REVALIDATE` | Optional | Public stale window seconds; default `120` |
| `API_PUBLIC_URL` | Optional | Deployed origin added as the Swagger server entry |

`API_PUBLIC_URL` is read directly in `src/app/docs/swagger.ts`; it is shown as a comment in `.env.example` rather than an active placeholder. Environment validation runs at boot and exits on a missing or malformed required value.

---

## 12. Local development

Requires Node.js 20.19 or newer and a reachable MongoDB instance.

```bash
cd Backend
npm install
cp .env.example .env
# fill the required values in .env
npm run dev
```

The API listens on `http://localhost:5000` by default and connects to MongoDB before listening.

Verify it:

```bash
curl http://localhost:5000/health
curl "http://localhost:5000/api/v1/products?limit=1"
```

Local surfaces:

| Surface | URL |
|---|---|
| API banner | `http://localhost:5000/` |
| Health | `http://localhost:5000/health` |
| Swagger | `http://localhost:5000/api-docs/` |
| API base | `http://localhost:5000/api/v1` |

---

## 13. Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start with `tsx watch` |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm run start` | Run `dist/server.js` |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Run the Vitest suite once |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run verify:indexes` | Compare declared indexes with live MongoDB and explain public query plans |
| `npm run benchmark:public` | Measure p50/p95 latency for the public read endpoints |

`verify:indexes` and `benchmark:public` are operational checks, not part of CI.

---

## 14. Testing

The suite contains **158 tests across 13 files**, using Vitest and `mongodb-memory-server`. Tests boot an in-memory MongoDB, import the Express app and exercise real routes with Supertest.

| Suite | Focus |
|---|---|
| `auth.test.mts` | Login, refresh rotation, revocation, password change, bootstrap |
| `product.test.tsx` | Public/admin reads, filters, CRUD, image lifecycle |
| `collection.test.tsx` | Public/admin reads, CRUD, reference guards |
| `homepage.test.tsx` | Public population, admin read, writes, validation |
| `settings.test.tsx` | Public read, partial updates, image replacement |
| `review.test.ts` | Public submission, summary, admin visibility and deletion |
| `review.rate-limit.test.ts` | Public review rate limit |
| `dashboard.test.ts` | Dashboard counters |
| `cache.test.ts` | Public/admin cache headers |
| `core.test.ts` | Response and error infrastructure |
| `security.test.ts` | Auth, CORS and hardening behavior |
| `routes.test.ts` | Router composition and 404s |
| `swagger.test.ts` | OpenAPI document coverage |

Run one module or file:

```bash
# One file
npx vitest run src/app/modules/product/product.test.tsx

# Everything whose path matches a module
npm test -- src/app/modules/auth

# Watch one file
npx vitest src/app/modules/review/review.test.ts
```

The first run may download a MongoDB binary for the memory server. The auth suite loads `setup-env.mts` before booting the app.

---

## 15. Deployment

The production API runs as a Vercel Function in project `riwaaz`.

| File | Role |
|---|---|
| `vercel.json` | Rewrites every request to `/api`, sets region `sin1` and a 60-second function duration |
| `api/index.ts` | Re-exports the default handler from `src/app/vercel.ts` |
| `src/app/vercel.ts` | Reuses the Express app without calling `listen`; caches the Mongo connection per cold start |
| `src/app.ts` | Express application |
| `src/server.ts` | Long-running host entry with `SIGTERM`/`SIGINT` shutdown |

Vercel resolves `/api` to `api/index.ts`. The handler connects Mongoose once per instance, caches the ready promise so concurrent requests share it, and resets the promise when the driver reports a disconnect. `ensureSuperAdminUser` also runs on cold start; the unique username index makes a race between two cold starts fail with `E11000`, which is ignored.

Deployment requirements:

| Item | Requirement |
|---|---|
| Node | 20.19 or newer in the function runtime |
| MongoDB Atlas | Network access must allow `0.0.0.0/0` because serverless IPs are dynamic |
| CORS | `FRONTEND_URL` plus exact preview origins in `CORS_ORIGINS`; wildcards are not supported |
| Bootstrap admin | Set all `SUPER_ADMIN_*` values; existing passwords are never reset |
| Swagger | Set `API_PUBLIC_URL` to the deployed origin so the Swagger server dropdown points at production |
| Uploads | One image per request, at most 4 MB, to stay under the 4.5 MB request cap |
| Rate limits | Per instance and reset on cold starts |

`render.yaml` is retained for a long-running Render alternative. It is not used by the Vercel deployment.

---

## 16. Content management

There is no seed script and no seed contract. A fresh environment starts empty and is populated through the admin:

1. Sign in with the bootstrap super admin.
2. Create collections and their images.
3. Create products, assign collections, set sizes, stock, status and images.
4. Configure the homepage hero and sections.
5. Fill in site settings: logos, favicon, contact details, social links, footer copy and SEO.

Products, collections, reviews, homepage and settings are read from live MongoDB on every request. Images live in Cloudinary and are uploaded or replaced from the admin. Orders and payments are intentionally absent: the storefront hands the cart off to WhatsApp, Messenger or Instagram.
