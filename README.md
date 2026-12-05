# Riwaaz

Contemporary menswear storefront and admin. Dhaka-based menswear, quiet craftsmanship, black/white/cream editorial design.

## Live

| Surface | URL | Notes |
|---|---|---|
| Storefront | <https://riwaaz-storefront.vercel.app> | Public |
| Admin | <https://riwaaz-storefront.vercel.app/admin> | Sign-in required; credentials are private |
| API | <https://riwaaz-flame.vercel.app> | Health at `/health`, data under `/api/v1` |
| API docs | <https://riwaaz-flame.vercel.app/api-docs/> | Swagger UI |

## What's inside

### Storefront

- **Home** — admin-managed hero and editorial sections.
- **Catalogue** — product grid with collections, sorting, price filters and search held in the URL.
- **Product detail** — image gallery with hover zoom, size selection, details and reviews.
- **Cart** — local cart persisted in the browser.
- **Order handoff** — checkout composes the order and hands it to WhatsApp, Messenger or Instagram; no payment is taken.
- **Reviews** — customers submit reviews, which publish immediately.
- **About and Contact** — brand story, studio details and contact channels.

### Admin

- **Dashboard** — product, stock, collection and review counts.
- **Products** — create, edit, publish or draft, reorder images and manage stock.
- **Collections** — create and order collections with Cloudinary imagery.
- **Homepage** — edit hero and section content.
- **Settings** — brand copy, contact channels and share images.
- **Reviews** — hide or delete published reviews.
- **Account** — sign in, refresh the session and change the password.

## Tech stack

| Layer | Choices |
|---|---|
| Frontend | Next.js 16.5 (App Router), React 19, TypeScript, Tailwind CSS 4, shadcn/ui |
| Client state and data | Zustand, TanStack Query, nuqs, axios |
| Forms and validation | react-hook-form, Zod |
| Backend | Express 5, TypeScript, MongoDB with Mongoose |
| Auth and media | JWT access/refresh tokens, Cloudinary |
| Hosting | Vercel (Next.js frontend and serverless API) |

## Repository layout

```text
Riwaaz/
├── Frontend/              Next.js storefront and admin UI
├── Backend/               Express API, Swagger spec and Postman collection
├── contracts/             API_CONTRACT.md — endpoints, payloads, enums and errors
└── README.md
```

The API contract is the source of truth for request and response shapes. Change it in the same pull request as the code that depends on it.

## Getting started

### Prerequisites

- Node.js 20.19 or newer and npm.
- MongoDB — a local instance or an Atlas cluster.
- A Cloudinary account for image uploads from the admin.

### 1. Clone

```bash
git clone <repository-url>
cd Riwaaz
```

### 2. Environment files

```bash
cp Frontend/.env.example Frontend/.env.local
cp Backend/.env.example Backend/.env
```

Both templates contain variable names and placeholders only. Fill in local values; never commit the filled files.

### 3. Install

```bash
cd Backend && npm install
cd ../Frontend && npm install
```

### 4. Run the API

Run the API and the storefront in two terminals. The storefront fetches data from the API, so start the API first.

```bash
cd Backend
npm run dev
```

- API root: `http://localhost:5000`
- Health: `http://localhost:5000/health`
- Swagger: `http://localhost:5000/api-docs/`

The API connects to MongoDB before it starts listening. A failed connection exits with a non-zero status.

### 5. Run the storefront

```bash
cd Frontend
npm run dev
```

- Storefront: `http://localhost:3000`
- Admin: `http://localhost:3000/admin`

Local CORS allows `http://localhost:3000` by default. If you use another port, update `FRONTEND_URL` and `CORS_ORIGINS` in `Backend/.env` and restart the API.

### 6. Sign in to the admin

Open `http://localhost:3000/admin`. On first boot the API creates the super admin from `SUPER_ADMIN_USERNAME` and `SUPER_ADMIN_PASSWORD`, so use those values to sign in, then change the password from **Account**. If an admin already exists in the database, its current password is unchanged by the env values.

### 7. Run the checks

```bash
cd Frontend
npm run lint && npm run typecheck && npm test

cd ../Backend
npm run lint && npm test
```

Playwright e2e needs both servers running:

```bash
cd Frontend
npx playwright test
```

## Environment variables

Names only. Values belong in local `.env` files or the host's secret manager, never in the repository.

### Frontend

| Name | Purpose |
|---|---|
| `NEXT_PUBLIC_API_URL` | API base URL, including `/api/v1` and no trailing slash. Public and compiled into the build. |
| `NEXT_PUBLIC_SITE_URL` | Public storefront origin used for canonical and Open Graph URLs. Public. |

### Backend

| Name | Purpose |
|---|---|
| `PORT` | HTTP port; defaults to `5000` locally. |
| `NODE_ENV` | Runtime mode. |
| `DB_URL` | MongoDB connection string, including the database name. |
| `JWT_ACCESS_SECRET` | Signs short-lived access tokens. |
| `JWT_ACCESS_EXPIRES` | Access token lifetime. |
| `JWT_REFRESH_SECRET` | Signs refresh tokens; must differ from the access secret. |
| `JWT_REFRESH_EXPIRES` | Refresh token lifetime. |
| `BCRYPT_SALT_ROUND` | Password hashing cost. |
| `SUPER_ADMIN_NAME` | Display name for the bootstrap admin. |
| `SUPER_ADMIN_USERNAME` | Username for the bootstrap admin. |
| `SUPER_ADMIN_PASSWORD` | Initial password for the bootstrap admin; change it after first sign-in. |
| `FRONTEND_URL` | Exact storefront origin; always allowed by CORS. |
| `CORS_ORIGINS` | Comma-separated extra exact origins, such as preview deployments. |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name. |
| `CLOUDINARY_API_KEY` | Cloudinary API key. |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret. |
| `CLOUDINARY_FOLDER` | Cloudinary folder prefix for uploads. |
| `API_PUBLIC_URL` | Public API origin used by the deployed Swagger spec. |
| `PUBLIC_CACHE_ENABLED` | Enables HTTP caching for public reads. |
| `PUBLIC_CACHE_MAX_AGE` | `max-age` for public responses. |
| `PUBLIC_CACHE_STALE_WHILE_REVALIDATE` | `stale-while-revalidate` window for public responses. |

## Scripts

### Frontend

| Command | Purpose |
|---|---|
| `npm run dev` | Start the Next.js dev server on port 3000. |
| `npm run build` | Production build. |
| `npm run start` | Serve the production build. |
| `npm run lint` | ESLint. |
| `npm run typecheck` | TypeScript check without emitting. |
| `npm test` | Vitest unit tests. |
| `npm run test:e2e` | Playwright end-to-end tests. |
| `npm run test:e2e:ui` | Playwright interactive mode. |

### Backend

| Command | Purpose |
|---|---|
| `npm run dev` | Start the API with `tsx watch`. |
| `npm run build` | Compile TypeScript to `dist/`. |
| `npm run start` | Run the compiled server. |
| `npm run lint` | ESLint. |
| `npm run typecheck` | TypeScript check without emitting. |
| `npm run test` | Vitest suite against an in-memory MongoDB. |
| `npm run test:watch` | Vitest in watch mode. |
| `npm run verify:indexes` | Check that the expected MongoDB indexes exist. |
| `npm run benchmark:public` | Measure public API latency. |

## Testing

| Suite | Tests | Command |
|---|---|---|
| Frontend unit | 60 | `cd Frontend && npm test` |
| Backend | 158 | `cd Backend && npm test` |
| Playwright e2e | 12 | `cd Frontend && npm run test:e2e` |

The e2e suite expects the storefront on `http://localhost:3000` and the API on `http://localhost:5000`, and uses system Chrome. Tests skip with a reason when either server or the admin credentials are unavailable. Run unit and integration tests before opening a pull request; run e2e for changes that touch storefront or admin flows.

## Deployment

Both apps deploy on Vercel.

- **Frontend** — import the repository with `Frontend` as the root directory. Set `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_SITE_URL` for each environment and redeploy after changing them; public values are compiled into the build.
- **Backend** — a serverless deployment using `Backend/vercel.json`; requests are rewritten to `Backend/api/index.ts`, which boots MongoDB once per cold start. Set `API_PUBLIC_URL` to the deployed API origin so Swagger points at the right host.
- **MongoDB Atlas** — create a dedicated database user, allow the serverless egress (Vercel functions use dynamic IPs, so `0.0.0.0/0` is required unless you pin a fixed egress), and put the connection string in `DB_URL`.
- **Cloudinary** — use a dedicated production account and keep its key and secret in the host environment.
- **CORS** — set `FRONTEND_URL` and `CORS_ORIGINS` to the exact production and preview origins; wildcards are not supported.

Operational details, rollback, smoke tests and credential rotation are in [`Backend/docs/DEPLOYMENT.md`](./Backend/docs/DEPLOYMENT.md) and [`Backend/docs/SMOKE_TEST.md`](./Backend/docs/SMOKE_TEST.md).

## Content management

Catalogue, collections, homepage sections and settings are created in the admin. There is no seed script: an empty database is filled by signing in and adding content.

- The bootstrap admin is created from the `SUPER_ADMIN_*` variables on first boot; existing accounts are not reset.
- Start with collections, then products, then homepage sections and settings.
- Images are uploaded to Cloudinary from the admin and removed when replaced or when the owning document is deleted.

## Further docs

- [`Frontend/README.md`](./Frontend/README.md)
- [`Backend/README.md`](./Backend/README.md)
- [`contracts/API_CONTRACT.md`](./contracts/API_CONTRACT.md)

## Credits

Developed by [Sabuj Chowdhury](https://sabuj-chowdhury-portfolio.vercel.app).
