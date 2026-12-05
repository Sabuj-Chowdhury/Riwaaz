# Riwaaz API Contract

> Source of truth for frontend and backend agents.
> Base URL: `/api/v1`
> Auth: `Authorization: Bearer <accessToken>`
> No cookies. No sessions. No orders stored on the backend.

---

## 1. Response shapes

### Success

```json
{
  "success": true,
  "message": "Human readable message",
  "meta": {
    "page": 1,
    "limit": 12,
    "total": 24,
    "totalPage": 2
  },
  "data": {}
}
```

`meta` only appears on paginated list endpoints.

### Error

```json
{
  "success": false,
  "message": "Validation error",
  "errorSource": [
    { "path": "price", "message": "Price must be a positive number" }
  ],
  "err": null,
  "stack": null
}
```

`err` and `stack` are development-only. Production returns `null`.

### Status codes

| Code | Meaning |
|---|---|
| 200 | OK |
| 201 | Created |
| 400 | Validation / bad request |
| 401 | Missing/invalid/expired token |
| 403 | Forbidden role |
| 404 | Not found |
| 409 | Duplicate |
| 429 | Rate limited |
| 500 | Server error |

---

## 2. Auth

### POST `/auth/login`

Public.

```json
{
  "username": "admin",
  "password": "********"
}
```

Response:

```json
{
  "success": true,
  "message": "Logged in successfully",
  "data": {
    "accessToken": "jwt",
    "refreshToken": "jwt",
    "user": {
      "_id": "ObjectId",
      "name": "Super Admin",
      "username": "admin",
      "role": "SUPER_ADMIN",
      "isActive": true,
      "lastLoginAt": "2026-12-04T00:00:00.000Z"
    }
  }
}
```

Rules:

- Generic error: `Invalid username or password`.
- Rate limited per IP.
- Access token 15m, refresh token 7d (env-configurable).
- Tokens include `tokenVersion`.
- Password never returned.
- No public signup.

### POST `/auth/refresh-token`

Public.

```json
{ "refreshToken": "jwt" }
```

Response: new `accessToken` + `refreshToken`.

### POST `/auth/logout`

Requires access token.

Response: success. Increments `tokenVersion`, invalidating refresh tokens.

### POST `/auth/change-password`

Requires access token.

```json
{
  "oldPassword": "********",
  "newPassword": "********"
}
```

Response: success. Increments `tokenVersion`; frontend clears localStorage and redirects to signin.

### GET `/auth/me`

Requires access token.

Response: the current admin.

---

## 3. Products

### GET `/products`

Public.

Query:

| Param | Type | Notes |
|---|---|---|
| `search` | string | name, tags, description |
| `collection` | string | collection slug |
| `minPrice` | number | BDT |
| `maxPrice` | number | BDT |
| `stockStatus` | `IN_STOCK` / `OUT_OF_STOCK` | optional |
| `sort` | `newest` / `price-asc` / `price-desc` / `name` | default `newest` |
| `page` | number | default 1 |
| `limit` | number | default 12, max 48 |

Response:

```json
{
  "success": true,
  "message": "Products retrieved",
  "meta": { "page": 1, "limit": 12, "total": 24, "totalPage": 2 },
  "data": [
    {
      "_id": "ObjectId",
      "name": "Aariz",
      "slug": "aariz",
      "price": 28500,
      "images": ["https://res.cloudinary.com/.../aariz-1.jpg"],
      "collections": [
        { "_id": "ObjectId", "name": "New Arrivals", "slug": "new-arrivals" }
      ],
      "stockStatus": "IN_STOCK",
      "sizes": ["S", "M", "L"],
      "isFeatured": true
    }
  ]
}
```

### GET `/products/:slug`

Public.

Response:

```json
{
  "success": true,
  "message": "Product retrieved",
  "data": {
    "_id": "ObjectId",
    "name": "Aariz",
    "slug": "aariz",
    "description": "…",
    "price": 28500,
    "images": ["…"],
    "collections": [{ "_id": "ObjectId", "name": "New Arrivals", "slug": "new-arrivals" }],
    "stockStatus": "IN_STOCK",
    "sizes": ["S", "M", "L"],
    "status": "PUBLISHED",
    "tags": ["panjabi", "festive"],
    "fabric": "…",
    "careInstructions": "…",
    "deliveryInfo": "…",
    "returnPolicy": "…",
    "isFeatured": true,
    "displayOrder": 1,
    "ratingAverage": 4.8,
    "reviewCount": 8,
    "related": [
      { "_id": "ObjectId", "name": "Faras", "slug": "faras", "price": 26500, "images": ["…"], "collections": [] }
    ]
  }
}
```

### POST `/products` (admin)

`Content-Type: multipart/form-data`

Fields:

- `data` — JSON string:

```json
{
  "name": "Aariz",
  "description": "…",
  "price": 28500,
  "collections": ["ObjectId", "ObjectId"],
  "stockStatus": "IN_STOCK",
  "sizes": ["S", "M", "L"],
  "status": "PUBLISHED",
  "tags": ["panjabi", "festive"],
  "fabric": "…",
  "careInstructions": "…",
  "deliveryInfo": "…",
  "returnPolicy": "…",
  "isFeatured": true,
  "displayOrder": 1
}
```

- `files` — one or more image files.

Response: created product.

### GET `/products/admin` (admin)

Phase 2 addition. Requires Bearer auth. Same query params as the public list plus:

| Param | Type | Notes |
|---|---|---|
| `status` | `DRAFT` / `PUBLISHED` | optional; omitted returns both |

Cards include `status` in addition to the public card fields. `meta` counts the filtered query.

### GET `/products/admin/:slug` (admin)

Phase 2 addition. Requires Bearer auth. Returns the full editable product (including `DRAFT`) with populated collections and rating summary. Does not include `related`.

### PATCH `/products/:id` (admin)

Same multipart shape, all fields optional, plus:

```json
{
  "deleteImagesUrl": ["https://res.cloudinary.com/.../old.jpg"],
  "imagesOrder": ["https://res.cloudinary.com/.../kept-2.jpg", "https://res.cloudinary.com/.../kept-1.jpg"]
}
```

`imagesOrder` (Phase 2 addition) sets the order of existing images. Newly uploaded files are appended after the ordered existing images. Response: updated product.

### DELETE `/products/:id` (admin)

Deletes product, Cloudinary images and its reviews.

---

## 4. Collections

### GET `/collections`

Public.

Response:

```json
{
  "success": true,
  "data": [
    {
      "_id": "ObjectId",
      "name": "New Arrivals",
      "slug": "new-arrivals",
      "description": "…",
      "image": "https://res.cloudinary.com/.../collection.jpg",
      "displayOrder": 1,
      "isActive": true
    }
  ]
}
```

### GET `/collections/admin` (admin)

Phase 2 addition. Requires Bearer auth. Returns every collection, including inactive ones, sorted by `displayOrder`.

### GET `/collections/:slug`

Public.

### POST `/collections` (admin)

Multipart:

- `data` — `{ name, description?, displayOrder, isActive }`
- `file` — collection image.

### PATCH `/collections/:id` (admin)

Multipart, optional fields.

### DELETE `/collections/:id` (admin)

Returns 409 if any product still references the collection or if any homepage section references it, including inactive sections.

---

## 5. Homepage

### GET `/homepage`

Public.

Response:

```json
{
  "success": true,
  "data": {
    "hero": {
      "image": "https://res.cloudinary.com/.../hero.jpg",
      "eyebrow": "New Arrivals",
      "title": "RIWAAZ, WORN FORWARD",
      "subtitle": "Explore the Collection",
      "ctaLabel": "Explore the Collection",
      "ctaHref": "/products"
    },
    "sections": [
      {
        "title": "New Arrivals",
        "slug": "new-arrivals",
        "limit": 6,
        "displayOrder": 1,
        "isActive": true,
        "showShopAll": true,
        "products": [
          { "_id": "ObjectId", "name": "Aariz", "slug": "aariz", "price": 28500, "images": ["…"], "collections": [] }
        ]
      }
    ]
  }
}
```

### GET `/homepage/admin` (admin)

Phase 2 addition. Requires Bearer auth. Returns the raw singleton document, including inactive sections and each section's `collection` ObjectId (hex string), so the editor can load every section.

### PATCH `/homepage` (admin)

Multipart:

- `data` — full hero + sections JSON.
- `file` — optional new hero image.

Sections reference collections by `ObjectId`. The backend populates up to `limit` products per section. Inactive sections are excluded from the public response.

---

## 6. Settings

### GET `/settings`

Public.

```json
{
  "success": true,
  "data": {
    "logoLight": "https://res.cloudinary.com/.../riwaaz-lockup-white.png",
    "logoDark": "https://res.cloudinary.com/.../riwaaz-lockup-black.png",
    "favicon": "https://res.cloudinary.com/.../favicon.png",
    "email": "bdriwaaz@gmail.com",
    "phones": ["+880 1632-631133", "+880 01843742952"],
    "whatsapp": "+8801632631133",
    "messenger": "https://m.me/61585639251682",
    "instagram": "https://www.instagram.com/riwaaz_bd/",
    "facebook": "https://www.facebook.com/p/Riwaaz-BD-61585639251682/",
    "address": "Dhaka, Bangladesh",
    "footerBlurb": "…",
    "seoTitle": "Riwaaz",
    "seoDescription": "…",
    "copyright": "© 2026 RIWAAZ. All Rights Reserved."
  }
}
```

### PATCH `/settings` (admin)

Multipart:

- `data` — settings JSON.
- `logoLight`, `logoDark`, `favicon` — optional files.

---

## 7. Reviews

### GET `/products/:slug/reviews`

Public. Returns visible reviews + summary.

```json
{
  "success": true,
  "data": {
    "reviews": [
      {
        "_id": "ObjectId",
        "name": "Tanvir",
        "rating": 5,
        "comment": "…",
        "createdAt": "2026-12-04T00:00:00.000Z"
      }
    ],
    "ratingAverage": 4.8,
    "reviewCount": 8
  }
}
```

### POST `/reviews`

Public. Rate limited.

```json
{
  "productId": "ObjectId",
  "name": "Tanvir",
  "email": "optional@example.com",
  "rating": 5,
  "comment": "…"
}
```

Rules:

- Auto-published (`isVisible: true`).
- Rating integer 1–5.
- Name 2–80 chars, comment 5–1000 chars.
- Text only, never HTML.
- No admin approval step.

### GET `/reviews` (admin)

Paginated list with product and visibility.

### PATCH `/reviews/:id` (admin)

```json
{ "isVisible": false }
```

### DELETE `/reviews/:id` (admin)

---

## 8. Dashboard

### GET `/dashboard/stats` (admin)

```json
{
  "success": true,
  "data": {
    "products": 24,
    "inStock": 20,
    "outOfStock": 4,
    "collections": 3,
    "reviews": 8,
    "recentProducts": []
  }
}
```

---

## 9. Health

### GET `/health`

Public.

```json
{
  "success": true,
  "message": "Riwaaz API is healthy",
  "data": { "status": "ok", "database": "connected", "uptime": 123.4 }
}
```

---

## 10. Domain types

```ts
export type StockStatus = "IN_STOCK" | "OUT_OF_STOCK";
export type ProductStatus = "DRAFT" | "PUBLISHED";
export type Size = "S" | "M" | "L";
export type AdminRole = "SUPER_ADMIN" | "ADMIN";

export interface AdminUser {
  _id: string;
  name: string;
  username: string;
  role: AdminRole;
  isActive: boolean;
  lastLoginAt?: string;
}

export interface CollectionRef {
  _id: string;
  name: string;
  slug: string;
}

export interface Collection extends CollectionRef {
  description?: string;
  image?: string;
  displayOrder: number;
  isActive: boolean;
}

export interface ProductCard {
  _id: string;
  name: string;
  slug: string;
  price: number;
  images: string[];
  collections: CollectionRef[];
  stockStatus: StockStatus;
  sizes: Size[];
  isFeatured: boolean;
}

export interface ProductDetail extends ProductCard {
  description?: string;
  status: ProductStatus;
  tags: string[];
  fabric?: string;
  careInstructions?: string;
  deliveryInfo?: string;
  returnPolicy?: string;
  displayOrder: number;
  ratingAverage: number;
  reviewCount: number;
  related: ProductCard[];
}

export interface Review {
  _id: string;
  product: string | ProductCard;
  name: string;
  email?: string;
  rating: number;
  comment: string;
  isVisible: boolean;
  createdAt: string;
}

export interface Hero {
  image: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
}

export interface HomeSection {
  title: string;
  slug: string;
  limit: number;
  displayOrder: number;
  isActive: boolean;
  showShopAll: boolean;
  products: ProductCard[];
}

export interface Homepage {
  hero: Hero;
  sections: HomeSection[];
}

export interface SiteSettings {
  logoLight: string;
  logoDark: string;
  favicon: string;
  email: string;
  phones: string[];
  whatsapp: string;
  messenger: string;
  instagram: string;
  facebook: string;
  address: string;
  footerBlurb: string;
  seoTitle: string;
  seoDescription: string;
  copyright: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPage: number;
}
```

---

## 11. Cart order message

The frontend builds this locally. The backend stores no orders.

```text
New Riwaaz order

1. Aariz — 1 × ৳28,500
2. Noor — 2 × ৳27,500

Subtotal: ৳83,500

Name: ...
Phone: ...
Address: ...
Note: ...

Delivery charge will be confirmed in chat.
```

Channel links:

```text
WhatsApp  https://wa.me/8801632631133?text=<encoded message>
Messenger https://m.me/61585639251682
Instagram https://ig.me/m/riwaaz_bd
```

- WhatsApp supports prefilled text.
- Messenger and Instagram do not. Copy the order text to the clipboard, open the chat, toast: “Order copied — paste it in the chat.”
- All channel buttons are monochrome with icons; WhatsApp is primary.

---

## 12. Environment names

Frontend:

```text
NEXT_PUBLIC_API_URL
NEXT_PUBLIC_SITE_URL
NEXT_PUBLIC_USE_DUMMY_DATA   # true until Phase 2
```

Backend:

```text
PORT
NODE_ENV
DB_URL
JWT_ACCESS_SECRET
JWT_ACCESS_EXPIRES
JWT_REFRESH_SECRET
JWT_REFRESH_EXPIRES
BCRYPT_SALT_ROUND
SUPER_ADMIN_NAME
SUPER_ADMIN_USERNAME
SUPER_ADMIN_PASSWORD
FRONTEND_URL
CORS_ORIGINS
CLOUDINARY_CLOUD_NAME
CLOUDINARY_API_KEY
CLOUDINARY_API_SECRET
CLOUDINARY_FOLDER
```

No Google, SSLCommerz or cookie secrets.
