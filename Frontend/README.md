# Riwaaz — Storefront & Admin

A production storefront and content admin for **Riwaaz**, a contemporary menswear label from Dhaka. The storefront is built for browsing on a phone first: editorial product imagery, server-rendered catalogue filtering, a persistent cart, and an order handoff that opens a ready-to-send chat message instead of a checkout form.

**Live site:** [https://riwaaz-storefront.vercel.app](https://riwaaz-storefront.vercel.app)

---

## Overview

Riwaaz sells panjabi, festive and signature pieces in small runs. The frontend has two applications that share one design language and one API:

- **Storefront** — home, catalogue, product detail, cart and chat-based ordering, about and contact.
- **Admin** — JWT-protected screens for the dashboard, products, collections, homepage content, site settings, reviews and account.

There is no payment or order database. A cart becomes an order message that the customer sends on WhatsApp, Messenger or Instagram; delivery is confirmed in the conversation.

---

## Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16.5, App Router, React Server Components |
| UI runtime | React 19 |
| Language | TypeScript (strict), no `any` |
| Styling | Tailwind CSS 4 with CSS-first `@theme` tokens |
| Components | shadcn/ui primitives on Radix UI |
| Client state | Zustand for the cart |
| Server state (admin) | TanStack Query |
| URL state | nuqs |
| Forms | react-hook-form + Zod |
| Type | Instrument Serif for display headings, Switzer for body and UI |
| Images | `next/image` + Cloudinary delivery transforms |
| Tests | Vitest + Testing Library, Playwright E2E with system Chrome |

---

## Architecture

```text
Frontend/
├── src/
│   ├── app/
│   │   ├── (storefront)/
│   │   │   ├── (home)/                 Home: page.tsx + loading.tsx
│   │   │   ├── products/               Catalogue: page.tsx + loading.tsx
│   │   │   │   └── [slug]/             Product detail: page.tsx + loading.tsx
│   │   │   ├── cart/                   Cart: page.tsx + loading.tsx
│   │   │   ├── about-us/               About: page.tsx + loading.tsx
│   │   │   ├── contact/                Contact: page.tsx + loading.tsx
│   │   │   └── layout.tsx              Header, footer, search overlay gate, metadata
│   │   │                               Errors render inline per screen; global 404 lives in app/not-found.tsx
│   │   ├── (admin)/admin/
│   │   │   ├── signin/                 Admin sign-in screen
│   │   │   └── (protected)/            Auth-gated shell: dashboard, products,
│   │   │                               collections, homepage, settings, reviews, account
│   │   ├── api/search/                 Route handler used by the search overlay
│   │   ├── design-system/              Internal component and token reference
│   │   ├── layout.tsx                  Fonts, providers, global metadata, home boot script
│   │   ├── not-found.tsx               Global 404
│   │   └── globals.css                 Tailwind import, tokens, base styles, motion rules
│   ├── components/
│   │   ├── ui/                         shadcn/Radix primitives
│   │   ├── shared/                     Product card/grid, price, empty state, credit, etc.
│   │   ├── layout/                     Site header, footer, header skeleton, scroll-to-top
│   │   ├── brand/                      Logo lockup/wordmark/emblem and home preloader
│   │   ├── skeletons/                  Shared product and page skeletons
│   │   └── cart/                       Header cart link and count
│   ├── features/
│   │   ├── home/                       Hero, editorial sections, homepage data
│   │   ├── catalog/                    Repository, URL parsers, grid, filters, toolbar, load more
│   │   ├── product/                    Gallery, summary, size selector, tabs, reviews, related
│   │   ├── cart/                       Cart island, line items, summary, order handoff
│   │   ├── search/                     Search overlay, gate and recent searches
│   │   ├── about/                      About page composition
│   │   ├── contact/                    Contact view and channel links
│   │   └── admin/                      Auth, dashboard, CRUD screens, API clients, shell, guard
│   ├── stores/cart.ts                  Zustand cart with localStorage persistence
│   ├── lib/
│   │   ├── axios.ts                    Admin HTTP client, Bearer token and 401 refresh
│   │   ├── api.ts                      Validated API base URL
│   │   ├── cloudinary.ts               On-the-fly Cloudinary image transforms
│   │   ├── order-channels.ts           Order text, WhatsApp/Messenger/Instagram links
│   │   ├── storefront-settings.ts      Cached shell settings and metadata
│   │   ├── token-storage.ts            SSR-safe admin session storage
│   │   ├── refresh.ts                  Single-flight token refresh
│   │   ├── fonts.ts                    Instrument Serif and Switzer setup
│   │   ├── format.ts                   Price, date and text formatting
│   │   └── utils.ts                    Class-name helper
│   ├── providers/                      App providers, React Query provider, admin auth provider
│   ├── config/                         Brand, navigation and site constants
│   ├── types/                          API contract types and third-party declarations
│   └── test/                           Vitest setup and shared unit tests
├── e2e/                                Playwright specs and helpers
├── docs/screenshots/                   Desktop and mobile screenshots used below
├── public/                             Local brand, about and dummy product imagery
├── scripts/                            Repository utility scripts
├── next.config.ts                      Image, Turbopack and bundle-analyzer config
└── vercel.json                         Vercel build settings and region
```

### Loading, errors and not-found

- Every storefront route has a `loading.tsx` that mirrors its final layout, so navigation does not shift content.
- API failures are rendered as inline error states (`CatalogErrorState`, `ProductLoadError`, admin error panels) with a retry path.
- Unmatched routes fall through to the global `app/not-found.tsx`.
- Empty states are explicit: no catalogue matches, empty cart, no homepage sections, no admin rows.

---

## Rendering model

- **Server Components by default.** Pages, layouts and feature data loaders fetch on the server.
- **Client components only where the browser is required:** cart state, gallery/zoom, catalogue filters and toolbar, search overlay, and the entire admin application.
- **Filtering is server-side.** The catalogue page parses its URL `searchParams` into a `ProductFilters` object and calls the API. There is no client-side filtering of an already-loaded list.
- **URL state via nuqs.** Filter, sort and load-more controls write query parameters; the server component re-renders from those parameters. This keeps filtered catalogues linkable and back/forward-friendly.
- **Suspense boundaries** wrap hero, homepage sections, catalogue content and admin boot so a slow request never blocks the shell.

### Caching notes

- Catalogue, homepage and product reads are **request-time** (`cache: "no-store"`) so admin edits appear on the next page load.
- The storefront shell (logo, contact details, footer copy, SEO defaults) uses Next.js Cache Components: `getStorefrontSettings()` is marked `"use cache"`, uses `cacheLife("minutes")` and is tagged `storefront-settings`. Admin settings edits can therefore take up to the cache lifetime to appear.
- There is no time-based ISR window. The settings tag is in place for a future on-demand `revalidateTag` call from an admin mutation.
- Admin screens use TanStack Query for client-side caching, optimistic delete, and invalidation after mutations.

---

## Route map

| Route | File | Rendering | Purpose |
|---|---|---|---|
| `/` | `app/(storefront)/(home)/page.tsx` | Server | Editorial hero and homepage sections from the admin |
| `/products` | `app/(storefront)/products/page.tsx` | Server | Catalogue with URL-driven search, collection, price, stock, sort and limit |
| `/products/[slug]` | `app/(storefront)/products/[slug]/page.tsx` | Server | Product detail, gallery, size selection, tabs, reviews, related pieces |
| `/cart` | `app/(storefront)/cart/page.tsx` | Server shell + client island | Bag, delivery details, order-message handoff |
| `/about-us` | `app/(storefront)/about-us/page.tsx` | Server | Brand story and craft |
| `/contact` | `app/(storefront)/contact/page.tsx` | Server | Contact details and channel links |
| `/design-system` | `app/design-system/page.tsx` | Server | Internal token and component reference (`noindex`) |
| `/admin/signin` | `app/(admin)/admin/signin/page.tsx` | Client form | Admin sign-in |
| `/admin` | `app/(admin)/admin/(protected)/page.tsx` | Client, gated | Dashboard counts and recent products |
| `/admin/products` | `app/(admin)/admin/(protected)/products/page.tsx` | Client, gated | Product list, filters, pagination and delete |
| `/admin/products/new` | `app/(admin)/admin/(protected)/products/new/page.tsx` | Client, gated | Create a product |
| `/admin/products/[slug]/edit` | `app/(admin)/admin/(protected)/products/[slug]/edit/page.tsx` | Client, gated | Edit a product, images, sizes and stock |
| `/admin/collections` | `app/(admin)/admin/(protected)/collections/page.tsx` | Client, gated | Create, edit and delete collections |
| `/admin/homepage` | `app/(admin)/admin/(protected)/homepage/page.tsx` | Client, gated | Hero image/copy and homepage sections |
| `/admin/settings` | `app/(admin)/admin/(protected)/settings/page.tsx` | Client, gated | Brand marks, contact channels, footer and SEO |
| `/admin/reviews` | `app/(admin)/admin/(protected)/reviews/page.tsx` | Client, gated | Moderate, hide and delete reviews |
| `/admin/account` | `app/(admin)/admin/(protected)/account/page.tsx` | Client, gated | Admin identity and password change |
| `/api/search` | `app/api/search/route.ts` | Route handler | Product typeahead for the search overlay |
| unmatched | `app/not-found.tsx` | Server | Global 404 |

The protected admin tree uses a server layout for the provider and a client `AdminGuard` for the redirect. The Express API remains the real authorization boundary; the guard only hides the UI.

---

## Feature modules

| Module | What it owns |
|---|---|
| `features/home` | Hero image/copy/CTA, homepage section list, section headings, section skeletons, homepage API loader |
| `features/catalog` | API repository, search-param parsing, nuqs parsers/adapters, product grid, filter panel and mobile filter sheet, sort toolbar, active filter chips, load-more, error state and page skeleton |
| `features/product` | Gallery with thumbnails, arrows and hover/zoom dialog, product summary, size selector, size guide, add-to-cart and mobile purchase bar, details/reviews tabs, review form and list, star rating, related products, JSON-LD |
| `features/cart` | Hydration-safe cart island, line items with quantity controls, order summary, empty cart with suggestions, delivery form, WhatsApp/Messenger/Instagram handoff, Zod schema and tests |
| `features/search` | Search overlay, header-trigger gate, recent searches, `/api/search` calls, keyboard and focus handling |
| `features/about` | About page sections, imagery and loading skeleton |
| `features/contact` | Contact details, social/channel links, map embed and skeleton |
| `features/admin` | Sign-in, protected shell and navigation, guard, dashboard, products (list/create/edit/delete), collections, homepage editor, settings, reviews, account, React Query API clients, shared admin UI and skeletons |

---

## Core libraries

| File | Responsibility |
|---|---|
| `lib/axios.ts` | Shared admin axios instance. Adds the Bearer access token to every non-auth request; on a 401 it runs the single-flight refresh and replays the original request once; clears the session and emits `riwaaz:admin:session-expired` when refresh fails. |
| `lib/api.ts` | Reads `NEXT_PUBLIC_API_URL` and throws a clear error at startup if it is missing. No hardcoded API host. |
| `lib/cloudinary.ts` | Injects `f_auto,q_auto,w_…` (and optional height/crop/gravity) into Cloudinary upload URLs so cards and thumbnails receive right-sized AVIF/WebP assets. Local paths pass through unchanged. |
| `lib/order-channels.ts` | Builds the exact order message, formats BDT, normalises WhatsApp numbers, resolves Messenger/Instagram links, falls back to brand channels, and provides a clipboard helper. |
| `lib/storefront-settings.ts` | Cached storefront shell settings, safe image URLs, fallback settings, and the metadata builder shared by the storefront layout and pages. |
| `lib/token-storage.ts` | The only module allowed to touch admin auth storage. SSR-safe reads/writes, token expiry check, user parsing and a single `clear()`. |
| `lib/refresh.ts` | One in-flight refresh promise shared by concurrent 401s; rotates and persists tokens exactly once. |
| `lib/fonts.ts` | Loads Instrument Serif from Google Fonts and Switzer locally, exposing `--font-instrument-serif` and `--font-switzer`. |

`lib/format.ts` handles BDT prices and dates; `lib/utils.ts` exposes the `cn()` class helper.

---

## State and data flow

### Cart — Zustand

`stores/cart.ts` is the single source of cart truth.

- **Line identity:** `lineId = ${productId}::${size || "default"}`. One line per product and size, so Aariz in M and Aariz in L are separate lines.
- **Persistence:** localStorage key `riwaaz-cart`, persistence version `2`. Custom storage swallows private-mode and quota failures so the in-memory cart keeps working.
- **Migration:** old or malformed persisted rows are normalised on hydrate. Rows without a size become a `default` line, duplicate product/size rows merge, invalid rows are dropped.
- **Quantity rules:** clamped to `1…99`; adding the same line increments it; decrementing at `1` removes the line; `setQuantity(0)` removes it.
- **Stock:** out-of-stock products cannot be added.
- **Derived values:** `cartCount`, `cartSubtotal` and `cartLineTotal` are pure helpers.

### Admin server state — TanStack Query

- Queries are namespaced under `["admin", …]`, e.g. `["admin", "products", params]`.
- Lists use `keepPreviousData`, a 300 ms debounced search, server pagination and optimistic delete with rollback.
- Mutations invalidate the affected list, detail and dashboard queries.
- A 401 is handled below React Query by axios; the provider then signs the user out and the guard redirects.

### Catalogue URL state — nuqs

| Parameter | Type | Meaning |
|---|---|---|
| `collection` | string | Collection slug |
| `minPrice` | integer | Minimum price in BDT |
| `maxPrice` | integer | Maximum price in BDT |
| `stockStatus` | `IN_STOCK` or `OUT_OF_STOCK` | Stock filter |
| `sort` | `newest`, `price-asc`, `price-desc`, `name` | Sort order |
| `limit` | integer | Visible result count; normalised to 16, 32 or 48 |
| `search`, `q` | string | Search overlay state; removed when the overlay closes |

<!-- -->

- `PAGE_LIMIT` is 16 and `MAX_LIMIT` is 48. “Load more” raises `limit`, and the server refetches with the larger page.
- The toolbar and filter sheet use `useQueryStates`; the server page uses the pure `parseCatalogSearchParams()` helper so nuqs never enters the server bundle.

---

## User flows

### 1. Browse, filter, choose a size, order in chat

```mermaid
flowchart LR
  A["Home /"] --> B["Catalogue /products"]
  B --> C{"Filter, sort or search?"}
  C -->|"Yes"| D["nuqs writes URL state"]
  D --> E["Server component reads searchParams"]
  E --> F["GET /products with search, collection, price, stock, sort, limit"]
  C -->|"No"| F
  F --> G["Server-rendered product grid"]
  G --> H["Load more raises limit 16 to 32 to 48"]
  H --> F
  G --> I["Product detail /products/slug"]
  I --> J["Select size S, M or L"]
  J --> K["Add to cart"]
  K --> L["Zustand cart + localStorage, one line per product + size"]
  L --> M["Cart /cart"]
  M --> N["Delivery form: name, phone, address, note"]
  N --> O["Build order text with items, sizes, quantities, subtotal"]
  O --> P["WhatsApp opens with the message prefilled"]
  O --> Q["Messenger or Instagram copies the message, then opens the chat"]
```

The customer completes the order in the chat app. Riwaaz stores no order or payment data on the site.

### 2. Admin content loop

```mermaid
flowchart TD
  A["/admin/signin"] --> B["POST /auth/login returns JWT tokens"]
  B --> C["token-storage saves access and refresh tokens"]
  C --> D["AdminAuthProvider restores the session"]
  D --> E["AdminGuard checks authentication"]
  E -->|"Signed out"| A
  E -->|"Authenticated"| F["AdminShell with sidebar and account menu"]
  F --> G["Dashboard: counts and recent products"]
  G --> H["Products: list, search, filter, paginate"]
  H --> I["Create or edit a product"]
  I --> J["Upload images one at a time, 4 MB each"]
  I --> K["Set price, stock, status, sizes and collections"]
  G --> L["Collections"]
  G --> M["Homepage: hero and sections"]
  G --> N["Settings: brand, contact, SEO"]
  G --> O["Reviews: hide or delete"]
  F --> P["Axios attaches the Bearer access token"]
  P --> Q{"401 response?"}
  Q -->|"Yes"| R["Refresh once, then replay the request"]
  R --> P
  Q -->|"No"| S["TanStack Query updates the admin UI"]
```

---

## Design system

### Typography

- **Headings:** Instrument Serif, regular weight. `--font-heading` and `--font-serif` map to it.
- **Body and UI:** Switzer, loaded locally at 400/500/600/700. `--font-sans` maps to it.
- **Numerals:** tabular figures are enabled globally for prices and counts.

### Palette and tokens

| Token | Value | Use |
|---|---|---|
| `cream` | `#FBF7F0` | Loader, soft surfaces, admin background |
| `cream-deep` | `#F5F0E8` | Image wells, secondary surfaces |
| `ink` | `#0A0A0A` | Text, primary buttons, footer, admin sidebar |
| `body` | `#545454` | Secondary copy, meta text |
| `faint` | `#A1A1A1` | Placeholders and disabled states |
| `line` | `#EBE8E2` | Hairlines, borders, dividers |
| `background` | `#FFFFFF` | Page surface |
| `foreground` | `#0A0A0A` | Default text |

shadcn aliases map onto the same values: `primary` is ink, `primary-foreground` is white, `border`/`input` are line, `ring` is ink, and `--radius` is `0.625rem`. The storefront stays black, white and cream; there is no brown or red in brand surfaces.

### Layout and responsiveness

- Built **390px first**, then scaled to desktop.
- Breakpoints follow Tailwind defaults: `sm` 640, `md` 768, `lg` 1024, `xl` 1280.
- Page container caps at `90rem` (`max-w-page`).
- Header is 64px on mobile and 84px on desktop; it is transparent over the home hero and becomes solid after a small scroll.
- Home hero is 648px on mobile and `100svh` on desktop.
- Home product grid is 2 columns on mobile and 3 on desktop. Catalogue is 2 / 3 / 4 columns. Related products are 2 / 4.
- Filtering is available through a mobile sheet and a desktop panel; controls are never hover-only.
- Focus rings, skip-to-content, labelled icon buttons, 44px minimum targets and `prefers-reduced-motion` handling are part of the shared primitives.

---

## Screenshots

All screenshots were captured from the live production site at 1440px and 390px. Cart screenshots contain a real product added in size **M**.

| File | Viewport | Notes | Size |
|---|---|---|---|
| [home-1440.jpg](docs/screenshots/home-1440.jpg) | 1440 | Full homepage, hero through footer | 532 KB |
| [home-390.jpg](docs/screenshots/home-390.jpg) | 390 | Mobile homepage | 172 KB |
| [catalog-1440.jpg](docs/screenshots/catalog-1440.jpg) | 1440 | Full catalogue | 285 KB |
| [catalog-390.jpg](docs/screenshots/catalog-390.jpg) | 390 | Mobile catalogue | 140 KB |
| [pdp-1440.jpg](docs/screenshots/pdp-1440.jpg) | 1440 | Product detail, size selector and related pieces | 189 KB |
| [pdp-390.jpg](docs/screenshots/pdp-390.jpg) | 390 | Mobile product detail | 120 KB |
| [cart-1440.jpg](docs/screenshots/cart-1440.jpg) | 1440 | Filled cart and delivery form | 108 KB |
| [cart-390.jpg](docs/screenshots/cart-390.jpg) | 390 | Filled mobile cart | 89 KB |
| [admin-dashboard-1440.jpg](docs/screenshots/admin-dashboard-1440.jpg) | 1440 | Signed-in dashboard | 73 KB |
| [admin-products-1440.jpg](docs/screenshots/admin-products-1440.jpg) | 1440 | Product list with filters and pagination | 118 KB |

### Storefront

| Home — 1440 | Home — 390 |
|---|---|
| [![Home page at 1440px](docs/screenshots/home-1440.jpg)](docs/screenshots/home-1440.jpg) | [![Home page at 390px](docs/screenshots/home-390.jpg)](docs/screenshots/home-390.jpg) |

| Catalogue — 1440 | Catalogue — 390 |
|---|---|
| [![Catalogue at 1440px](docs/screenshots/catalog-1440.jpg)](docs/screenshots/catalog-1440.jpg) | [![Catalogue at 390px](docs/screenshots/catalog-390.jpg)](docs/screenshots/catalog-390.jpg) |

| Product detail — 1440 | Product detail — 390 |
|---|---|
| [![Product detail at 1440px](docs/screenshots/pdp-1440.jpg)](docs/screenshots/pdp-1440.jpg) | [![Product detail at 390px](docs/screenshots/pdp-390.jpg)](docs/screenshots/pdp-390.jpg) |

| Cart — 1440 | Cart — 390 |
|---|---|
| [![Filled cart at 1440px](docs/screenshots/cart-1440.jpg)](docs/screenshots/cart-1440.jpg) | [![Filled cart at 390px](docs/screenshots/cart-390.jpg)](docs/screenshots/cart-390.jpg) |

### Admin

| Dashboard — 1440 | Products — 1440 |
|---|---|
| [![Admin dashboard at 1440px](docs/screenshots/admin-dashboard-1440.jpg)](docs/screenshots/admin-dashboard-1440.jpg) | [![Admin products at 1440px](docs/screenshots/admin-products-1440.jpg)](docs/screenshots/admin-products-1440.jpg) |

---

## Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | Yes | Backend base URL including `/api/v1`, no trailing slash. Used by server fetches and the admin axios client. |
| `NEXT_PUBLIC_SITE_URL` | Yes | Public storefront origin used for canonical URLs, Open Graph metadata and the footer site link. |

Both variables are public and ship to the browser. **No secrets belong in this app.** Copy `.env.example` to `.env.local` for local development and set the same names in Vercel for production.

---

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the Next.js dev server |
| `npm run build` | Create a production build |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run `tsc --noEmit` |
| `npm run test` | Run Vitest once |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run test:e2e` | Run Playwright against the local running stack |
| `npm run test:e2e:ui` | Open the Playwright UI |

### Test coverage

- **Vitest:** 11 test files and **60 tests**, covering cart normalisation and quantities, order-channel/URL building, delivery schema, catalogue helpers, Cloudinary transforms, formatting, shared primitives, about, contact links, product JSON-LD and star ratings.
- **Playwright:** 5 spec files covering the storefront, catalogue filters and load more, reviews, admin CRUD and the auth guard. The suite expects the frontend on `localhost:3000` and the API on `localhost:5000/api/v1`; it uses system Chrome and skips with a reason when either server or the admin credentials are unavailable.
- Config modules validate `NEXT_PUBLIC_SITE_URL` and `NEXT_PUBLIC_API_URL` at import time. Provide both when running Vitest in a clean shell; `.env.local` is loaded by Next.js but not by Vitest.

---

## Conventions

- Server Components first. Add `"use client"` only for browser APIs or local state.
- No client-side filtering. Filters are URL state and the server performs the query.
- Every image goes through `next/image` with a `sizes` value; Cloudinary sources are transformed before they reach the optimizer.
- Server reads use native `fetch`; admin calls use the shared axios client. Never hardcode an API host.
- Cart state lives only in `stores/cart.ts`. Auth tokens live only in `lib/token-storage.ts`.
- Toasts use `react-hot-toast`; forms use react-hook-form with Zod.
- No `any`. Isolate and comment if a third-party type is unavoidable.
- Every async screen has loading, empty, error and success states. Skeletons mirror the final layout and avoid layout shift.
- No hover-only actions; mobile controls are always visible. Respect `prefers-reduced-motion`.

---

## Deployment

- **Host:** Vercel, Next.js framework preset, region `sin1`.
- **Production:** [https://riwaaz-storefront.vercel.app](https://riwaaz-storefront.vercel.app)
- **Install/build:** `npm ci --include=dev` then `npm run build` (see `vercel.json`; dev dependencies are needed for the Tailwind and TypeScript build).
- **Environment:** set `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_SITE_URL` in the Vercel project before building. `NEXT_PUBLIC_*` values are inlined at build time, so changing them requires a redeploy.
- **Backend CORS:** the API must allow the exact frontend origin, `https://riwaaz-storefront.vercel.app`, plus any preview origins used for testing. A trailing slash or `http` mismatch will block the storefront.
- **Image uploads:** Vercel caps a function request body at roughly 4.5 MB. The admin form accepts images up to **4 MB each** and uploads them **sequentially**, sending the first image with the product create/update request and appending the rest one at a time.

---

## Credit

Developed by [Sabuj Chowdhury](https://sabuj-chowdhury-portfolio.vercel.app).
