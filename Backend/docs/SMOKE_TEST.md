# Riwaaz — Deployment Smoke Test

Run this checklist against a freshly deployed environment (staging or
production) after content setup and after any deploy that touches the API, auth, data
or the storefront. Record the deployment IDs and the tester in the release
ticket.

Use placeholders in commands. Never paste tokens, passwords or connection
strings into the ticket.

```bash
API="https://your-api.onrender.com"
SITE="https://your-storefront.vercel.app"
```

---

## 0. Preconditions

- [ ] CI passed on the deployed commit
- [ ] Render deploy is live and the health check is green
- [ ] Vercel production deployment is ready
- [ ] Catalogue, collections, homepage and settings created in the admin
- [ ] Admin credentials are in the password manager, not in chat or the repo
- [ ] `FRONTEND_URL`/`CORS_ORIGINS` match the deployed frontend origin
- [ ] Test data can be deleted after the run
- [ ] A rollback target (previous Render/Vercel deployment) is known

---

## 1. Readiness and platform

- [ ] `GET /health` returns `200`:

  ```bash
  curl -i "$API/health"
  ```

  Expect `"success": true`, `"status": "ok"`, `"database": "connected"`.

- [ ] `GET /` returns the lightweight API banner (`200`)
- [ ] `GET /api-docs/` loads the Swagger UI (`200`)
- [ ] TLS is valid on both hosts; no certificate warnings
- [ ] The API process logs a connected MongoDB and a listening server
- [ ] The Render service is on a paid instance and not asleep
- [ ] The Vercel deployment uses the intended production branch and domain
- [ ] `NEXT_PUBLIC_API_URL` in the built site points at the production API
      (check the browser Network tab for `/api/v1/...` requests)
- [ ] No `localhost` API calls appear in the browser Network tab

---

## 2. Public API contract

Run these without an auth header. The happy-path calls should return `200` and
the documented envelope; the error cases at the end should return the listed
status.

- [ ] Product list: `GET /api/v1/products?limit=12`
  - [ ] `meta.total` matches the live catalogue
  - [ ] `meta.limit` is `12`; `meta.totalPage` is `2`
  - [ ] No draft products appear
- [ ] Product detail: `GET /api/v1/products/aariz`
  - [ ] Returns `Aariz`, Cloudinary images and populated collections
- [ ] Filter by collection: `GET /api/v1/products?collection=new-arrivals`
  - [ ] `meta.total` counts only the filtered set
- [ ] Filter by stock: `GET /api/v1/products?stockStatus=OUT_OF_STOCK`
- [ ] Search: `GET /api/v1/products?search=aariz`
- [ ] Sort: `GET /api/v1/products?sort=price-asc`
- [ ] Collections: `GET /api/v1/collections`
  - [ ] 3 active collections; inactive ones are absent
- [ ] Homepage: `GET /api/v1/homepage`
  - [ ] Hero and active sections include populated products
- [ ] Settings: `GET /api/v1/settings`
  - [ ] Brand logos, contact channels and SEO fields are present
- [ ] Reviews: `GET /api/v1/products/aariz/reviews`
  - [ ] Visible reviews and a rating summary are returned
- [ ] Missing product: `GET /api/v1/products/does-not-exist`
  - [ ] `404` with the documented error envelope
- [ ] Invalid query: `GET /api/v1/products?limit=999`
  - [ ] `400` with `errorSource`
- [ ] Unknown route: `GET /api/v1/nope`
  - [ ] `404`, `success: false`

---

## 3. CORS and security

- [ ] Preflight from the production origin succeeds:

  ```bash
  curl -i -X OPTIONS "$API/api/v1/products" \
    -H "Origin: $SITE" \
    -H "Access-Control-Request-Method: GET"
  ```

  Expect `204`/`200` and `Access-Control-Allow-Origin: $SITE`.

- [ ] Preflight from an unlisted origin is rejected (`403`) or omits the allow
      header
- [ ] Auth routes are rate limited; repeated bad logins eventually return `429`
- [ ] A `500` response in production has `err: null` and `stack: null`
- [ ] Security headers are present (`X-Content-Type-Options`, etc.)
- [ ] No secrets, connection strings or tokens appear in Render or Vercel logs
- [ ] Review text is rendered as text, not HTML (try a harmless `<b>test</b>`)

---

## 4. Storefront at 390px and 1440px

Test both widths. No horizontal scrolling, no overlap, no missing images.

- [ ] Home `/`
  - [ ] Hero image, eyebrow, title, CTA render
  - [ ] Three collections render with the expected products
  - [ ] Header is 64px mobile / 84px desktop
  - [ ] Loader does not trap the page
- [ ] Products `/products`
  - [ ] The page reports 24 pieces and loads the first 12 cards
  - [ ] Cards have images, names and prices; load-more fetches page 2
  - [ ] Filters open as a mobile bottom sheet and work on desktop
  - [ ] Search overlay opens, searches and closes
  - [ ] Sort and pagination/load-more work
  - [ ] Filter state survives reload (URL state)
  - [ ] Empty results show an empty state, not a blank grid
- [ ] Product detail `/products/aariz`
  - [ ] Gallery, price, stock status, details, fabric/care/delivery/returns
  - [ ] Related products render
  - [ ] Reviews render; the review form submits
  - [ ] Add to cart works and the header count updates
  - [ ] A missing slug renders the not-found page
- [ ] Cart `/cart`
  - [ ] Items persist across reload
  - [ ] Quantity and remove controls work
  - [ ] Subtotal and delivery note are correct
  - [ ] WhatsApp, Messenger and Instagram links are visible and open the right
        destination
  - [ ] WhatsApp text contains item lines, subtotal, customer fields and the
        delivery note
  - [ ] The cart never calls the Riwaaz API for order storage
- [ ] Footer
  - [ ] Settings contact details, social links and copyright are current
- [ ] Mobile touch targets are at least 44px; no hover-only actions
- [ ] No console errors, hydration warnings or mixed-content warnings

---

## 5. Admin authentication

Use Swagger (`/api-docs/`) or the admin UI. Do not put credentials in shell
history.

- [ ] `/admin/signin` loads at 390px and 1440px
- [ ] Wrong credentials return a generic error and do not reveal which field is
      wrong
- [ ] Correct credentials redirect to `/admin`
- [ ] Access and refresh tokens are stored only through the app's storage
      utility; no token appears in the URL
- [ ] `GET /api/v1/auth/me` returns the current admin
- [ ] Dashboard shows product, stock, collection and review counts
- [ ] Refresh the page; the session is restored without a flash of the sign-in
      screen
- [ ] Sign out clears the session and returns to sign-in
- [ ] An expired/invalid access token triggers one refresh, then sign-in on
      failure
- [ ] A deactivated or deleted admin cannot log in

---

## 6. Admin product CRUD and image upload

Use a clearly named test product, then delete it. Do not edit an existing product
that the storefront smoke test depends on unless you restore it.

- [ ] Open `/admin/products`
  - [ ] Both published and draft products appear (admin list)
  - [ ] The public list does not show drafts
- [ ] Create a draft product with:
  - [ ] name, description, price, at least one collection, stock status
  - [ ] 1–3 images, each under 5MB and a supported type
  - [ ] tags, fabric, care, delivery and returns copy
- [ ] The new product appears in the admin list
- [ ] Open the edit screen; every field and image is present
- [ ] Reorder existing images with `imagesOrder`; save; reload and confirm order
- [ ] Remove one image; save; confirm the Cloudinary asset is gone or replaced
- [ ] Publish the product; it appears on the public list and detail page after
      reload
- [ ] Edit price/stock/copy; the storefront reflects the change on next request
      (API reads are `no-store`)
- [ ] Reject an invalid upload (wrong type or over 5MB) with a clear `400`
- [ ] Delete the test product; it disappears from both lists
- [ ] Deleting a product also removes its reviews and images
- [ ] Create a collection; attach a product; delete is blocked with `409` while
      referenced, then succeeds after detaching
- [ ] Confirm collection image upload/replacement works

---

## 7. Homepage and settings

- [ ] `/admin/homepage` loads the raw singleton, including inactive sections
- [ ] Change the hero eyebrow/title/CTA and upload a test hero image
- [ ] Save; reload the admin screen and the public home page
- [ ] Public home reflects the change after reload
- [ ] Toggle a section inactive; it disappears publicly but remains in admin
- [ ] Reorder sections; the public order matches
- [ ] Change a section limit; the product count matches
- [ ] `/admin/settings` loads current settings
- [ ] Update phone, WhatsApp, Messenger, Instagram, Facebook, address,
      footer blurb, SEO title/description and copyright
- [ ] Upload/replace logo-light, logo-dark and favicon
- [ ] Storefront header/footer and metadata reflect the changes after reload
- [ ] Cart handoff links use the updated settings
- [ ] Restore the original values before finishing

---

## 8. Reviews

- [ ] Public review form submits a valid review
- [ ] Review is auto-published and appears on the product page
- [ ] Rating must be an integer 1–5; invalid values are rejected
- [ ] Name/comment length rules are enforced
- [ ] Review rate limit triggers after repeated submissions
- [ ] `/admin/reviews` lists the review with its product
- [ ] Hide the test review; it disappears publicly but remains in admin
- [ ] Show it again; it returns publicly
- [ ] Delete the test review; it disappears from both
- [ ] Reviews render as plain text; HTML is escaped

---

## 9. Data freshness and caching

- [ ] Edit a product price in admin; reload the storefront product page
  - [ ] The new price is visible (no ISR page cache to wait for)
- [ ] Edit homepage copy; reload `/`
  - [ ] The new copy is visible
- [ ] Edit settings; reload a page with the footer
  - [ ] The new contact details are visible
- [ ] Hard refresh with the Network tab open
  - [ ] API requests are not served from a stale service worker (none should
        be registered)
- [ ] If an image looks stale, confirm its Cloudinary URL changed; otherwise
      purge the asset and retest

---

## 10. Rollback and recovery readiness

- [ ] The previous Render deploy is identifiable and can be redeployed
- [ ] The previous Vercel deployment can be promoted
- [ ] The Atlas backup/restore path is documented and tested
- [ ] A code rollback does not require a database migration
- [ ] After a test rollback, `/health`, home, products and admin login still work

---

## 11. Sign-off

```text
Environment:        staging / production
API deployment:     <commit / Render deploy id>
Frontend deployment:<commit / Vercel deployment id>
Seed counts:        products=__ collections=__ reviews=__ homepage=__ settings=__
Tester:             <name>
Date/time:          <ISO timestamp>
Result:             PASS / FAIL
Notes:              <links to failed checks; no secrets>
```

Do not mark the release done while any readiness, auth, CRUD or CORS check is
failing.
