# RS Abimbola Enterprise ERP System

> A full-stack, production-grade Enterprise Resource Planning (ERP) system built for **RS Abimbola Enterprise** — a WAMCO & Unilever product distributor based in Nigeria. This system digitalises and automates the company's entire operations including inventory management, customer ordering, payment processing, fleet dispatch, and delivery tracking.

---

## Live Progress

| Phase   | Module                                   | Status      | Progress |
| ------- | ---------------------------------------- | ----------- | -------- |
| Phase 1 | Foundation, Authentication & RBAC        | ✅ Complete | 100%     |
| Phase 2 | Inventory & Warehouse Management         | ✅ Complete | 100%     |
| Phase 3 | Customer Portal & Payments               | ✅ Complete | 100%     |
| Phase 4 | Fleet, GPS & Driver Mobile App           | 🔨 Up Next  | 0%       |
| Phase 5 | Analytics, Reporting & Production Launch | ⏳ Pending  | 0%       |

**Overall Completion: ~60%**

---

## What's Been Built

### ✅ Phase 1 — Foundation & Authentication

- JWT-based authentication with **access tokens (15min)** and **refresh tokens (30 days)** with automatic rotation
- Role-Based Access Control (RBAC) with 4 roles: `ADMIN`, `WAREHOUSE`, `DRIVER`, `CUSTOMER`
- Secure login with role-based redirects to dedicated dashboards
- Full user management — create, suspend, activate, reset passwords (Admin only)
- 8 seeded users across all roles
- Global exception filters, validation pipes, and Prisma ORM integration

### ✅ Phase 2 — Inventory & Warehouse Management

- Complete product catalog with **47 real WAMCO & Unilever products** across 7 categories
- Stock movement system — Goods Received, Stock Out, Returns, Damage, Manual Adjustment
- Low stock alerts and out-of-stock detection
- Barcode scanner integration for quick product lookup
- Category breakdown and inventory valuation stats
- Admin inventory dashboard with real-time stock bars and status badges
- Warehouse staff interface with dedicated goods receiving and movement log views
- All stock movements logged with performer name, reference, and timestamp

### ✅ Phase 3 — Customer Portal & Payments

- Customer-facing product shop with category filtering and search
- Shopping cart with quantity management
- Order placement with delivery address and notes
- **Paystack payment integration** — Card, Bank Transfer, USSD supported
- Automatic payment verification on redirect
- Order history with visual progress tracker (7-stage pipeline)
- Admin orders dashboard with revenue tracking and status management
- Order status lifecycle: `PENDING → CONFIRMED → PROCESSING → READY_FOR_DISPATCH → IN_TRANSIT → DELIVERING → DELIVERED`

---

## What's Left to Build

### Phase 4 — Fleet, GPS & Driver App

- Assign confirmed orders to trucks and drivers
- Driver mobile-friendly delivery interface
- Live GPS location updates from driver's device
- Real-time customer delivery tracking page
- Proof of delivery — photo capture and signature
- Loading checklist before dispatch
- Pick & pack lists for warehouse staff

### Phase 5 — Analytics & Production Launch

- Admin analytics dashboard — sales trends, top products, revenue charts
- Customer purchase history and frequency reports
- Driver performance and delivery time reports
- PDF invoice generation
- SMS & Email notifications via Termii and Nodemailer
- Production deployment to VPS/cloud
- Custom domain, SSL, and Nginx reverse proxy setup
- Automated database backups

---

## 🛠️ Tech Stack

### Backend

| Technology                | Purpose                                                     |
| ------------------------- | ----------------------------------------------------------- |
| **NestJS** (Node.js)      | REST API framework with decorators and dependency injection |
| **Prisma ORM**            | Type-safe database access and migrations                    |
| **PostgreSQL** (Supabase) | Relational database — 18 tables                             |
| **JWT + Passport.js**     | Authentication and token management                         |
| **bcrypt**                | Password hashing (12 rounds)                                |
| **Paystack API**          | Nigerian payment gateway — card, bank transfer, USSD        |
| **class-validator**       | DTO validation and input sanitisation                       |

### Frontend

| Technology                  | Purpose                                              |
| --------------------------- | ---------------------------------------------------- |
| **Next.js 14** (App Router) | React framework with server-side rendering           |
| **TypeScript**              | Type safety across the entire codebase               |
| **Zustand**                 | Lightweight global state management with persistence |
| **Tailwind CSS**            | Utility-first styling                                |
| **DM Sans**                 | Primary typeface (Google Fonts)                      |

### Infrastructure & Tooling

| Technology         | Purpose                        |
| ------------------ | ------------------------------ |
| **Turborepo**      | Monorepo build system          |
| **Supabase**       | Hosted PostgreSQL database     |
| **npm workspaces** | Package management across apps |

---

## Project Structure

```
rs-abimbola-erp/
├── apps/
│   ├── api/                    # NestJS backend (port 3001)
│   │   ├── src/
│   │   │   ├── auth/           # JWT auth, strategies, guards
│   │   │   ├── users/          # User management CRUD
│   │   │   ├── inventory/      # Products, categories, stock movements
│   │   │   ├── orders/         # Orders, Paystack payments
│   │   │   └── common/         # Prisma, guards, decorators, filters
│   │   └── prisma/
│   │       ├── schema.prisma   # 18-table database schema
│   │       └── seed.ts         # Full WAMCO/Unilever product seed
│   ├── web/                    # Next.js 14 frontend (port 3000)
│   │   └── src/
│   │       ├── app/
│   │       │   ├── login/      # Auth page
│   │       │   ├── admin/      # Admin dashboard, inventory, orders
│   │       │   ├── warehouse/  # Warehouse dashboard, inventory
│   │       │   ├── customer/   # Shop, cart, checkout, order history
│   │       │   └── driver/     # Driver dashboard (Phase 4)
│   │       └── store/
│   │           └── auth.store.ts  # Zustand auth store
│   └── mobile/                 # React Native driver app (Phase 4)
└── packages/
    └── types/                  # Shared TypeScript types
```

---

## Database Schema

The PostgreSQL database contains **18 tables** including:

- `User` — all system users with roles
- `RefreshToken` — JWT refresh token rotation
- `Product` — full product catalog with stock levels
- `Category` — product categories
- `StockMovement` — complete audit trail of all stock changes
- `Order` — customer orders with status lifecycle
- `OrderItem` — line items per order
- `Truck` — fleet vehicles
- `Delivery` — delivery assignments and GPS tracking
- `DeliveryProof` — photos and signatures for proof of delivery

---

## Roles & Access

| Role          | Access                                                               |
| ------------- | -------------------------------------------------------------------- |
| **ADMIN**     | Full system access — users, inventory, orders, fleet, reports        |
| **WAREHOUSE** | Inventory management — goods receiving, stock movements, pick & pack |
| **DRIVER**    | Delivery interface — manifest, GPS, proof of delivery                |
| **CUSTOMER**  | Shop, cart, checkout, order tracking, payment                        |

---

## Product Catalog

**47 products across 7 categories:**

| Category        | Products | Brands                               |
| --------------- | -------- | ------------------------------------ |
| Oral Care       | 5        | Close Up, Pepsodent                  |
| Skin Care       | 9        | Dove, Lux, Lifebuoy, Vaseline, Pears |
| Hair Care       | 5        | Sunsilk, TRESemmé                    |
| Deodorants      | 5        | Rexona, Axe                          |
| Home Care       | 8        | OMO, Sunlight, Surf, Domestos, Cif   |
| Foods & Spreads | 8        | Knorr, Hellmann's, Blue Band, Lipton |
| Dairy & Milk    | 7        | Peak Milk, Three Crowns              |

---

## ⚙️ Getting Started (Local Development)

### Prerequisites

- Node.js v18+
- npm v9+
- PostgreSQL database (Supabase recommended)

### Setup

```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/rs-abimbola-erp.git
cd rs-abimbola-erp

# Install all dependencies
npm install

# Set up environment variables
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.local.example apps/web/.env.local
# Fill in your database URL, JWT secret, and Paystack keys

# Run database migrations
cd apps/api
npx prisma migrate deploy
npx prisma db seed

# Start development servers (two terminals)
# Terminal 1 — API
cd apps/api && npm run dev

# Terminal 2 — Web
cd apps/web && npm run dev
```

### Environment Variables

**`apps/api/.env`**

```env
DATABASE_URL=             # PostgreSQL connection string
JWT_SECRET=               # Strong random secret
PAYSTACK_SECRET_KEY=      # sk_test_... or sk_live_...
PAYSTACK_PUBLIC_KEY=      # pk_test_... or pk_live_...
WEB_URL=http://localhost:3000
PORT=3001
```

**`apps/web/.env.local`**

```env
NEXT_PUBLIC_API_URL=http://localhost:3001/api/v1
NEXT_PUBLIC_PAYSTACK_KEY=  # pk_test_... or pk_live_...
```

---

## Test Accounts

| Role      | Email                    | Password       |
| --------- | ------------------------ | -------------- |
| Admin     | admin@rsabimbola.com     | Admin@1234     |
| Warehouse | warehouse@rsabimbola.com | Warehouse@1234 |
| Driver    | driver1@rsabimbola.com   | Driver@1234    |
| Customer  | customer1@rsabimbola.com | Customer@1234  |

---

## Business Impact

When complete, this ERP system will:

- **Eliminate manual stock tracking** — real-time inventory with automatic low-stock alerts
- **Digitise the entire order lifecycle** — from customer placement to doorstep delivery
- **Integrate payment collection** — customers pay online via card, bank transfer, or USSD
- **Enable live fleet visibility** — track all 5 trucks on a map in real time
- **Give customers full transparency** — live delivery tracking and order history
- **Generate business intelligence** — sales trends, top products, driver performance
- **Reduce operational errors** — automated stock deductions on confirmed orders
- **Scale with the business** — built on enterprise-grade architecture that can handle growth

---

## Developer

Built by Ogunkanmi Taiwo an intern developer as a real-world production system — not a tutorial project. Every feature is designed around actual business requirements from RS Abimbola Enterprise's daily operations.

---

## 📄 License

Private — built for RS Abimbola Enterprise. Not for redistribution.
