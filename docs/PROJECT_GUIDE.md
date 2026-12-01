# Prime Fast EV — Project Guide

E-commerce storefront + admin panel for **Prime Fast EV** (EV batteries & spares).  
Stack: **Next.js 16 (App Router)** · **React 19** · **MongoDB/Mongoose** · **Tailwind CSS 4** · **Razorpay** · **ImageKit** · **Firebase (Google login)**

---

## 1. High-level architecture

```
Browser
  ├── Storefront  →  app/(user)/*     (public shop)
  ├── Login       →  app/login        (admin only)
  └── Admin       →  app/admin/*      (role=admin + JWT cookie)

API layer         →  app/api/*/route.js
  └── Controllers →  controllers/*
  └── Services    →  services/*
  └── Models      →  models/*  (MongoDB)
  └── Lib helpers →  lib/*

UI                →  components/user | components/admin | components/ui
```

**Data mode**

- Agar `MONGODB_URI` set hai → live MongoDB se data.
- Agar URI missing hai, ya `USE_STATIC_DATA=1` → JSON se static data (`data/batteries.json`, `data/ui-content.json`). Logic: `lib/dataMode.js`.

---

## 2. Root folders (poora project)

| Folder / file | Kaam |
|---|---|
| `app/` | Next.js App Router — pages, layouts, API routes |
| `components/` | React UI (user, admin, ui, seo) |
| `context/` | Auth / Cart React context stubs |
| `controllers/` | Business logic jo API routes call karti hain |
| `services/` | Product, order, payment, upload, email services |
| `models/` | Mongoose schemas (MongoDB collections) |
| `lib/` | Shared helpers (auth, catalog, pricing, JWT, ImageKit, etc.) |
| `hooks/` | `useAuth`, `useCart`, `useProducts` |
| `validations/` | Zod schemas (auth, product, order, user) |
| `data/` | Static JSON catalog + UI content (preview / no-DB mode) |
| `scripts/` | `seed.mjs` — DB seed |
| `public/` | Static assets (logo, SVG) |
| `middleware.js` | Host redirect + admin auth guard |
| `next.config.js` | Image remote hosts (ImageKit, Cloudinary, etc.) |
| `.env.local` | Secrets (Mongo, JWT, Razorpay, ImageKit, Firebase) |
| `docs/` | Project documentation (yeh file) |

---

## 3. `app/` — routes & sections

Next.js App Router groups:

### 3.1 Root (`app/`)

| Path | Purpose |
|---|---|
| `layout.jsx` | Root HTML, global metadata, brand SEO |
| `globals.css` | Global styles / CSS variables |
| `not-found.jsx` | Global 404 |
| `robots.js` | robots.txt |
| `sitemap.js` | sitemap.xml |

### 3.2 Storefront — `app/(user)/`

Route group `(user)` URL mein nahi dikhta. Sab public shop pages yahan hain.  
Layout: OfferCarousel + Navbar + CartDrawer + Footer (`CatalogProvider` wrap).

| URL | Folder | Kaam |
|---|---|---|
| `/` | `page.jsx` | Homepage — hero, categories, promo, featured, deal, bestsellers, new arrivals, testimonials, trust bar |
| `/products` | `products/page.jsx` | Product listing + filters |
| `/products/[slug]` | `products/[slug]/page.jsx` | Product detail |
| `/categories` | `categories/page.jsx` | All categories |
| `/categories/[slug]` | `categories/[slug]/page.jsx` | Category products |
| `/cart` | `cart/` | Cart page |
| `/checkout` | `checkout/` | Checkout + Razorpay |
| `/wishlist` | `wishlist/` | Wishlist |
| `/orders` | `orders/` | User order list |
| `/orders/[id]` | `orders/[id]/` | Order detail |
| `/account` | `account/` | Account hub |
| `/profile` | `profile/` | Profile / addresses |
| `/blog` | `blog/` | Blog list |
| `/blog/[slug]` | `blog/[slug]/` | Blog article |
| `/about` | `about/` | About |
| `/contact` | `contact/` | Contact |
| `/policies/[slug]` | `policies/[slug]/` | Dynamic policy pages |
| `/privacy` | `privacy/` | Privacy |
| `/terms` | `terms/` | Terms |
| `/shipping` | `shipping/` | Shipping info |
| `/returns` | `returns/` | Returns info |

**Homepage sections** (components in `components/user/home/`):

1. `HeroBanner` — banner slides  
2. `CategoryShowcase` — category grid  
3. `PromoBanner` — promo strip  
4. `FeaturedProducts` — featured products  
5. `DealOfTheDay` — deal block  
6. `BestSellers` — best sellers  
7. `NewArrivals` — new arrivals  
8. `Testimonials` — reviews  
9. `TrustBar` — trust / shipping cues  
10. Top `OfferCarousel` (layout level)

### 3.3 Auth — `app/login/`

- Admin login page (email/password + Google via Firebase).
- Middleware: agar already `role=admin` hai to `/admin` pe redirect.

### 3.4 Admin — `app/admin/`

**Sirf admin role** (`middleware.js` JWT cookie `token` check karta hai).  
Layout: `AdminShell` (sidebar + top bar).

| URL | Section | Kaam |
|---|---|---|
| `/admin` | Dashboard | Products / orders / users / revenue cards |
| `/admin/products` | Products | List, create, edit |
| `/admin/products/create` | | New product |
| `/admin/products/[id]/edit` | | Edit product |
| `/admin/categories` | Categories | List, create, edit |
| `/admin/categories/create` | | New category |
| `/admin/categories/[id]/edit` | | Edit category |
| `/admin/attributes` | Attributes | Voltage/capacity/brand options (dummy data based UI) |
| `/admin/attributes/create` | | Add attribute |
| `/admin/attributes/[id]/edit` | | Edit attribute |
| `/admin/orders` | Orders | Order list |
| `/admin/orders/[id]` | | Order detail / status |
| `/admin/coupons` | Coupons | Coupon list, create, edit |
| `/admin/banners` | Homepage | Banner / homepage slides CRUD |
| `/admin/testimonials` | Reviews | Testimonial CRUD |
| `/admin/articles` | Blog | Blog article CRUD |
| `/admin/policies` | Policies | Policy pages CRUD |
| `/admin/footer` | Footer | Footer links CRUD |
| `/admin/users` | Users | User list / manage |
| `/admin/settings` | Settings | Store profile (name, contact, etc.) |

Sidebar links defined in `components/admin/Sidebar.jsx`.

### 3.5 API — `app/api/`

| Endpoint group | Methods (typical) | Purpose |
|---|---|---|
| `/api/auth/login` | POST | Email/password login → JWT cookie |
| `/api/auth/register` | POST | Register user |
| `/api/auth/google` | POST | Firebase Google token → JWT |
| `/api/auth/me` | GET | Current user |
| `/api/auth/logout` | POST | Clear cookie |
| `/api/products` | GET/POST | List / create products |
| `/api/products/[id]` | GET/PUT/DELETE | Single product |
| `/api/categories` | GET/POST | Categories |
| `/api/categories/[id]` | GET/PUT/DELETE | Single category |
| `/api/cart` | GET/POST/… | Cart |
| `/api/cart/merge` | POST | Guest cart → logged-in cart |
| `/api/wishlist` | … | Wishlist |
| `/api/wishlist/merge` | POST | Guest wishlist merge |
| `/api/orders` | GET/POST | Orders |
| `/api/orders/[id]` | GET/PATCH | Order detail / update |
| `/api/payment/create-order` | POST | Razorpay order create |
| `/api/payment/verify` | POST | Payment verify |
| `/api/checkout/quote` | POST | Shipping / bill quote |
| `/api/coupons` | CRUD | Coupons |
| `/api/banners` | CRUD | Homepage banners |
| `/api/testimonials` | CRUD | Testimonials |
| `/api/articles` | CRUD | Blog |
| `/api/policies` | CRUD | Policies |
| `/api/footer-links` | CRUD | Footer links |
| `/api/users` | GET | Users (admin) |
| `/api/users/[id]` | … | User manage |
| `/api/store-profile` | GET/PUT | Store settings |
| `/api/home` | GET | Aggregated homepage content |
| `/api/upload` | POST | Image upload (ImageKit) |

---

## 4. `components/` — UI building blocks

### `components/user/`

Storefront UI: Navbar, Footer, ProductCard, ProductGrid, ProductFilters, ProductDetails, CartDrawer, CartItem, CheckoutForm, SearchBar, Breadcrumbs, GoogleAuthButton, CatalogProvider, LegalPage, etc.

### `components/user/home/`

Homepage-only sections (HeroBanner, CategoryShowcase, PromoBanner, FeaturedProducts, DealOfTheDay, BestSellers, NewArrivals, Testimonials, TrustBar, OfferCarousel).

### `components/admin/`

Admin shell + tables/forms:

- Shell: `AdminShell`, `AdminNavbar`, `Sidebar`, `AdminPageHeader`, `DashboardCard`, `AdminFormSection`, `SeoFields`
- CRUD: `ProductForm/Table`, `CategoryForm/Table`, `AttributeForm/Table`, `OrderTable`, `CouponForm/Table`, `BannerForm/Table`, `TestimonialForm/Table`, `ArticleForm/Table`, `PolicyForm/Table`, `FooterLinkForm/Table`, `UserTable`, `StoreProfileForm`

### `components/ui/`

Shared primitives: `Button`, `Input`, `Textarea`, `Select`, `Modal`, `Loader`, `Pagination`, `RemoteImg`.

### `components/seo/`

`JsonLd` — structured data for SEO.

---

## 5. `models/` — MongoDB collections

| Model | Use |
|---|---|
| `User` | Customers + admins (`role`) |
| `Product` | Catalog items (price, stock, variants/attributes, SEO, featured flags) |
| `Category` | Product categories |
| `Cart` | User cart |
| `Wishlist` | Wishlist |
| `Order` | Orders + line items + payment status |
| `Coupon` | Discount codes |
| `CouponRedemption` | Who used which coupon |
| `Banner` | Homepage hero / promo slides |
| `Testimonial` | Customer reviews on home |
| `Article` | Blog posts |
| `Policy` | Legal / policy pages |
| `FooterLink` | Footer navigation links |
| `StoreProfile` | Store name, contact, address |
| `Review` | Product reviews |

---

## 6. `lib/` — important helpers

| File | Role |
|---|---|
| `mongodb.js` | DB connection |
| `jwt.js` | Sign / verify auth cookies |
| `auth.js` | Server-side auth helpers |
| `dataMode.js` | Static vs Mongo switch |
| `staticStore.js` / `catalog.js` / `homeContent.js` | Catalog & home data loading |
| `batteryCatalog.js` / `batteryParse.js` | Battery product parsing from JSON |
| `brand.js` | Brand name, colors, logo paths |
| `site.js` | Site URL, titles, preview detection |
| `pageMeta.js` | Page metadata helper |
| `apiClient.js` | Browser `api()` fetch wrapper |
| `pricing.js` / `checkoutBill.js` | Price & bill calculations |
| `razorpay.js` | Razorpay client |
| `imagekit.js` | Image uploads |
| `firebaseClient.js` / `firebaseConfig.js` / `verifyFirebaseToken.js` | Google auth |
| `variants.js` / `sku.js` | Variant / SKU helpers |
| `*Input.js` | Sanitize/normalize admin form payloads |

---

## 7. Controllers & services

**Controllers** (`controllers/`): `auth`, `product`, `category`, `cart`, `wishlist`, `order`, `payment`, `user`, `review` — API route handlers inhein call karte hain.

**Services** (`services/`):

- `productService` — product queries / writes  
- `orderService` — order lifecycle  
- `paymentService` — Razorpay create/verify  
- `uploadService` — ImageKit upload  
- `emailService` — transactional email hooks  

**Validations** (`validations/`): Zod schemas for auth, product, order, user.

---

## 8. Auth & security flow

1. User / admin login → `/api/auth/login` or `/api/auth/google`.
2. Server JWT set karta hai HTTP-only cookie `token` mein (`JWT_SECRET`).
3. `middleware.js`:
   - Production pe wrong host → canonical domain redirect.
   - `/admin` aur `/admin/*` → cookie verify; `role === 'admin'` chahiye, warna `/login`.
   - `/login` pe already-admin → `/admin`.
4. Admin APIs typically same JWT / role checks controllers / `lib/auth` se karti hain.

---

## 9. Commerce flow (customer)

```
Browse products → Add to cart (guest ok) → Wishlist optional
  → Checkout → Address + coupon quote (/api/checkout/quote)
  → Razorpay create-order → Pay → /api/payment/verify
  → Order saved → /orders / /orders/[id]
```

Guest cart/wishlist login ke baad `/api/cart/merge` aur `/api/wishlist/merge` se merge hote hain.

---

## 10. Admin working (kaise use hota hai)

1. `/login` se admin credentials / Google (admin role wala user).
2. Dashboard pe counts: products, orders, users, revenue.
3. **Catalog:** Categories → Attributes (labels) → Products (images via `/api/upload`).
4. **Homepage:** Banners + Testimonials control home sections.
5. **Marketing:** Coupons, Blog articles.
6. **Ops:** Orders status update; Users list.
7. **Content:** Policies + Footer links → storefront legal/footer.
8. **Settings:** Store profile (brand contact, etc.).

Har admin list page usually:

- `AdminPageHeader` + Table component  
- Create / `[id]/edit` pages with Form components  
- Forms `api()` se `/api/...` hit karti hain  

---

## 11. Env setup

Copy `.env.example` → `.env.local`:

| Variable | Need |
|---|---|
| `MONGODB_URI` | Database |
| `JWT_SECRET` / `JWT_EXPIRES_IN` | Auth cookies |
| `IMAGEKIT_*` | Image uploads |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | Payments |
| `NEXT_PUBLIC_APP_URL` | Public site URL |
| `FIREBASE_*` + `NEXT_PUBLIC_FIREBASE_*` | Google login |
| `USE_STATIC_DATA` | Optional force JSON mode |

---

## 12. Scripts

```bash
npm run dev      # local Next.js server
npm run build    # production build
npm run start    # run built app
npm run lint     # ESLint
npm run seed     # seed MongoDB (scripts/seed.mjs)
```

---

## 13. Quick mental map

| Area | Where to look |
|---|---|
| Public pages | `app/(user)/` |
| Admin pages | `app/admin/` |
| Admin nav | `components/admin/Sidebar.jsx` |
| APIs | `app/api/` |
| DB schemas | `models/` |
| Business logic | `controllers/` + `services/` |
| Shared utils | `lib/` |
| Home UI blocks | `components/user/home/` |
| Brand tokens | `lib/brand.js` |
| Auth gate | `middleware.js` |
| Static preview data | `data/` + `lib/dataMode.js` |

---

*Generated from the current codebase layout. Update this file when major routes or admin sections change.*
