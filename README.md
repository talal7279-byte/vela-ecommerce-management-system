# Vela — Complete E-Commerce Management System

A full-stack, responsive E-Commerce Storefront and Multi-Warehouse Operations Dashboard built with **Next.js (App Router)**, **React**, **Tailwind CSS**, **TypeScript**, and **MySQL** — strictly implementing the provided **16-table Entity Relationship Diagram (ERD)**.

---

## 1. System Architecture

```
Browser (Storefront / Admin Dashboard)
        │
        ▼
Next.js App Router + Middleware (RBAC route protection)
        │
        ├── Server Components & Client Pages (app/)
        ├── REST API Route Handlers (app/api/**)
        │       ├── Zod input validation (lib/validators.ts)
        │       ├── JWT HttpOnly cookie auth (lib/auth.ts)
        │       └── Parameterized error handler (lib/errors.ts)
        │
        ▼
Domain Service Layer (services/)
        ├── catalog.service.ts       (Products, categories, reviews)
        ├── cart.service.ts          (Cart, items, coupon evaluation)
        ├── order.service.ts         (Atomic checkout & restock cancellation)
        ├── fulfillment.service.ts   (Warehouses, inventory, suppliers, carriers, shipments, payments)
        └── admin.service.ts         (Live SQL KPIs & Recharts series)
        │
        ▼
MySQL 8.0+ / MariaDB 10.6+ (mysql2/promise pool + InnoDB transactions)
```

---

## 2. Database Design — Exact 16-Table ERD

`migrations/001_erd_schema.sql` strictly preserves every entity, primary key, composite key, foreign key, and secondary index (IE) from the supplied ERD:

| # | Table | Key(s) | Relationships |
|---|-------|--------|---------------|
| 1 | `CATEGORY` | PK: `CATEGORY_ID` | 1 : 0..N `PRODUCT` |
| 2 | `CUSTOMER` | PK: `CUSTOMER_ID` | 1 : 0..N `CART`, `ADDRESS`, `REVIEW`, `ORDERS` |
| 3 | `ADDRESS` | PK: `ADDRESS_ID`, FK: `CUSTOMER_ID` | 1 : 0..N `ORDERS` |
| 4 | `PRODUCT` | PK: `PRODUCT_ID`, FK: `CATEGORY_ID` | 1 : 0..N `CART_ITEM`, `INVENTORY`, `PRODUCT_SUPPLIER`, `REVIEW`, `ORDER_ITEM` |
| 5 | `CART` | PK: `CART_ID`, FK: `CUSTOMER_ID` | 1 : 0..N `CART_ITEM` |
| 6 | `CART_ITEM` | Composite PK: `(CART_ID, PRODUCT_ID)` | Prevents duplicate cart items per product |
| 7 | `WAREHOUSE` | PK: `WAREHOUSE_ID` | 1 : 0..N `INVENTORY` |
| 8 | `INVENTORY` | Composite PK: `(WAREHOUSE_ID, PRODUCT_ID)` | Tracks qty, reorder level, bin, last count |
| 9 | `SUPPLIER` | PK: `SUPPLIER_ID` | 1 : 0..N `PRODUCT_SUPPLIER` |
| 10 | `PRODUCT_SUPPLIER` | Composite PK: `(PRODUCT_ID, SUPPLIER_ID)` | Cost, lead days, min order, preferred flag |
| 11 | `REVIEW` | PK: `REVIEW_ID`, FKs: `CUSTOMER_ID`, `PRODUCT_ID` | Ratings constrained `BETWEEN 1 AND 5` |
| 12 | `ORDERS` | PK: `ORDER_ID`, FKs: `CUSTOMER_ID`, `ADDRESS_ID` | 1 : 0..N `ORDER_ITEM`, `SHIPMENT`; 1 : 0..1 `PAYMENT` |
| 13 | `ORDER_ITEM` | Composite PK: `(ORDER_ID, PRODUCT_ID)` | Snapshots `OI_UNIT_PRICE` at purchase time |
| 14 | `PAYMENT` | PK & FK: `ORDER_ID` | Strict 1 : 0..1 identifying link to `ORDERS` |
| 15 | `CARRIER` | PK: `CARRIER_ID` | 1 : 0..N `SHIPMENT` |
| 16 | `SHIPMENT` | PK: `SHIP_ID`, FKs: `ORDER_ID`, `CARRIER_ID` | Unique `SHIP_TRACKING` |

### Documented Additive Extensions (`migrations/002_app_extensions.sql`)
Because the original ERD does not include authentication, product imagery, coupons, wishlist, review moderation, or estimated delivery columns, these are cleanly isolated in a separate migration file:
- `CUSTOMER`: `CUST_PASSWORD_HASH`, `CUST_ROLE` (`customer` | `admin`), `CUST_IS_ACTIVE`
- `PRODUCT`: `PROD_IMAGE_URL`, `PROD_FEATURED`, `PROD_CREATED_AT`
- `REVIEW`: `REV_STATUS` (`pending` | `approved` | `rejected`)
- `SHIPMENT`: `SHIP_ESTIMATED`
- `ORDERS`: `ORD_DISCOUNT`, `ORD_SHIPPING`, `ORD_COUPON`
- Supporting tables: `AUTH_TOKEN` (hashed single-use password reset tokens), `COUPON` (backs `CART.CART_COUPON`), `WISHLIST_ITEM`

---

## 3. Project Structure

```
├── app/                     # Next.js App Router pages & REST API routes
│   ├── api/                 # Backend REST endpoints (auth, catalog, cart, orders, admin, upload)
│   ├── account/             # Customer profile, addresses, order history, tracking, wishlist
│   ├── admin/               # Protected sidebar admin dashboard (12 operational modules)
│   ├── cart/                # Shopping cart & coupon application
│   ├── checkout/            # Multi-step transactional checkout
│   ├── products/[id]/       # Product detail, warehouse stock & reviews
│   ├── shop/                # Search, filters, sorting & catalog grid
│   ├── login/, register/, forgot-password/, reset-password/
│   └── page.tsx             # Editorial homepage
├── components/              # Reusable UI primitives, layout, storefront & admin chart components
├── lib/                     # DB pool, auth/JWT/bcrypt, Zod schemas, errors, formatters, Stripe verifier
├── services/                # SQL domain services & transactional business logic
├── hooks/                   # AuthProvider, CartProvider, ToastProvider, useDebounce
├── types/                   # TypeScript interfaces matching all 16 ERD tables
├── public/images/           # Local product SVG artwork
├── public/uploads/          # Product image upload destination
├── database/                # Combined schema.sql, migrate.ts, seed.ts, verify.ts
├── migrations/              # 001_erd_schema.sql & 002_app_extensions.sql
├── seed/                    # Pure SQL seed reference
└── middleware.ts            # Edge route protection for /admin, /account, /checkout
```

---

## 4. Installation & Setup

### Prerequisites
- Node.js 18+ (tested with Node 26)
- MySQL 8.0+ or MariaDB 10.6+

### Steps

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and set your MySQL credentials and a strong `JWT_SECRET`:
   ```bash
   cp .env.example .env.local
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```

3. **Run database migrations & seed sample data:**
   ```bash
   npm run db:migrate
   npm run db:seed
   ```
   Or combined:
   ```bash
   npm run db:setup
   ```

4. **Verify all 16 ERD tables and foreign keys:**
   ```bash
   npm run db:verify
   ```

5. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

### Default Seeded Demo Accounts (change immediately in production)
Defined in `.env.example` (`SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` and `SEED_CUSTOMER_EMAIL` / `SEED_CUSTOMER_PASSWORD`):
- **Admin:** `admin@velashop.com` / `Admin@123456!`
- **Customer:** `sara.khan@example.com` / `Customer@12345!`

### Seeded Discount Coupons
- `WELCOME10` — 10% off orders over $50
- `SAVE25` — $25 off orders over $150
- `FREESHIP` — $15 off orders over $75

---

## 5. Payment & Security Highlights

- **Password Security:** `bcryptjs` with cost factor 12 — plain-text passwords are never stored.
- **Sessions & RBAC:** Signed HS256 JWT stored in `HttpOnly`, `SameSite=Lax` cookie (`vela_session`). Both `middleware.ts` and server-side API guards (`requireAuth()` / `requireAdmin()`) enforce role checks.
- **SQL Injection Protection:** 100% parameterized `mysql2` prepared statements.
- **Transactional Integrity:** Checkout runs inside `withTransaction()` with `SELECT ... FOR UPDATE` locks, deducting inventory across warehouses atomically, snapshotting `OI_UNIT_PRICE`, and rolling back automatically on insufficient stock.
- **Verified Payment Policy:** Orders always start with `PAY_STATUS = 'pending'`. Payments are **never** marked `paid` without either:
  1. A cryptographically verified Stripe HMAC webhook (`POST /api/payments/verify` when `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` are configured), or
  2. Explicit admin verification confirmation with a receipt/transaction reference (`PATCH /api/admin/payments/[orderId]`).
- **Safe Order Cancellation:** Restores item quantities to warehouse inventory transactionally.

---

## 6. Verification Checklist

```bash
npm run typecheck    # TypeScript strict check
npm run build        # Production Next.js build verification
npm run db:verify    # Confirms all 16 ERD tables, FK counts, and transaction rollback
```
