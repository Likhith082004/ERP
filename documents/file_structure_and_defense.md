# File Structure & Architectural Defense Guide

This document provides a complete, 1-to-1 architectural defense guide explaining why every source/config file exists, what single responsibility it holds, and how it interacts with other files in the system.

## Project File Layout

```text
ERP/
├── backend/
│   ├── src/
│   │   ├── server.ts         # Application startup entry point
│   │   ├── app.ts            # Express factory, global middleware, & route registration
│   │   ├── config.ts         # Environment variable loader
│   │   ├── middleware.ts     # JWT authentication & RBAC authorization
│   │   ├── auth.ts           # Login, current user (/me), & bcrypt password hashing
│   │   ├── customers.ts      # CRM customer CRUD & interaction follow-up notes
│   │   ├── products.ts       # Inventory product master & manual stock movement audit log
│   │   ├── challans.ts       # Sales Challan lifecycle & atomic stock transactions
│   │   ├── dashboard.ts      # Dashboard analytics summary API
│   │   └── validation.ts     # Reusable Zod validation schemas
│   ├── prisma/
│   │   ├── schema.prisma     # Single source of truth for 7 database models
│   │   └── seed.ts           # Development database seeder
│   ├── test_suite.ts         # Integration test suite runner
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/
│   ├── src/
│   │   ├── main.tsx          # React DOM render entry point
│   │   ├── App.tsx           # React Router & protected route guards
│   │   ├── api.ts            # Centralized Axios HTTP client with JWT interceptor
│   │   ├── auth.ts           # Client-side session and role utilities
│   │   ├── Layout.tsx        # Responsive navigation shell layout
│   │   ├── Login.tsx         # Authentication view with demo account shortcuts
│   │   ├── Dashboard.tsx     # Executive analytics overview view
│   │   ├── Customers.tsx     # CRM Customers view & follow-ups drawer
│   │   ├── Products.tsx      # Inventory Products view & stock movement modal
│   │   ├── Challans.tsx      # Sales Challans transaction engine view
│   │   └── styles.css        # Tailwind CSS directives
│   ├── .env.example
│   ├── index.html
│   ├── vite.config.ts
│   ├── package.json
│   └── tsconfig.json
│
└── README.md                 # Master documentation & setup guide
```

---

## File-by-File Evaluation Defense Guide

### Backend Service Files (`backend/`)

#### 1. [`backend/src/server.ts`](file:///c:/Users/likhi/ERP/backend/src/server.ts)
- **Why it exists**: Application HTTP server entry point.
- **Responsibility**: Loads configured HTTP port from `config.ts`, binds Express app instance from `app.ts`, and initiates socket listening.
- **Interacts with**: `app.ts`, `config.ts`.

#### 2. [`backend/src/app.ts`](file:///c:/Users/likhi/ERP/backend/src/app.ts)
- **Why it exists**: Express application factory and router pipeline assembly.
- **Responsibility**: Configures global middleware (CORS, JSON body parser), mounts health endpoint (`GET /api/health`), mounts domain routers (`authRouter`, `customersRouter`, `productsRouter`, `challansRouter`, `dashboardRouter`), and mounts global error handler.
- **Interacts with**: `server.ts`, `config.ts`, `auth.ts`, `customers.ts`, `products.ts`, `challans.ts`, `dashboard.ts`.

#### 3. [`backend/src/config.ts`](file:///c:/Users/likhi/ERP/backend/src/config.ts)
- **Why it exists**: Environment configuration abstraction.
- **Responsibility**: Parses and exports strongly-typed environment variables (`PORT`, `DATABASE_URL`, `JWT_SECRET`, `FRONTEND_URL`) without hardcoding secrets in source files.
- **Interacts with**: `server.ts`, `app.ts`, `middleware.ts`, `auth.ts`.

#### 4. [`backend/src/middleware.ts`](file:///c:/Users/likhi/ERP/backend/src/middleware.ts)
- **Why it exists**: Central security and authorization middleware.
- **Responsibility**: `authenticateToken` extracts and verifies JWT bearer headers, attaching `req.user`. `requireRole(...roles)` enforces RBAC permission boundaries (`ADMIN`, `SALES`, `MANAGER`, `WAREHOUSE`).
- **Interacts with**: `config.ts`, `auth.ts`, `customers.ts`, `products.ts`, `challans.ts`, `dashboard.ts`.

#### 5. [`backend/src/auth.ts`](file:///c:/Users/likhi/ERP/backend/src/auth.ts)
- **Why it exists**: Authentication API controller & cryptographic helper module.
- **Responsibility**: Handles `POST /api/auth/login` (bcrypt password verification, JWT generation), `GET /api/auth/me` (current profile), and token signing.
- **Interacts with**: `middleware.ts`, `validation.ts`, Prisma Client.

#### 6. [`backend/src/customers.ts`](file:///c:/Users/likhi/ERP/backend/src/customers.ts)
- **Why it exists**: Unified CRM Customer and interaction log module.
- **Responsibility**: Customer listing (`GET /api/customers`), Customer CRUD, and interaction follow-up note logging (`POST /api/customers/:id/followups`).
- **Interacts with**: `middleware.ts`, `validation.ts`, Prisma Client.

#### 7. [`backend/src/products.ts`](file:///c:/Users/likhi/ERP/backend/src/products.ts)
- **Why it exists**: Unified Product Master and Stock Movement module.
- **Responsibility**: Product listing (`GET /api/products`), Low Stock alerts (`stockQuantity <= minStockLevel`), Product CRUD, and manual stock movements (`POST /api/products/:id/stock`).
- **Interacts with**: `middleware.ts`, `validation.ts`, Prisma Client.

#### 8. [`backend/src/challans.ts`](file:///c:/Users/likhi/ERP/backend/src/challans.ts)
- **Why it exists**: Core Sales Challan transaction engine.
- **Responsibility**: Auto-generates sequential numbers (`CH-YYYYMM-XXXX`), creates Draft sales challans, snapshots product prices/names, executes atomic Prisma transactions for Confirmation with stock checks and `StockMovement` creation, and manages cancellation stock restoration.
- **Interacts with**: `middleware.ts`, `validation.ts`, Prisma Client.

#### 9. [`backend/src/dashboard.ts`](file:///c:/Users/likhi/ERP/backend/src/dashboard.ts)
- **Why it exists**: Dashboard summary analytics endpoint.
- **Responsibility**: Exposes `GET /api/dashboard/summary` returning total customers, total products, low stock count, today's challans count, revenue, and recent transactions.
- **Interacts with**: `middleware.ts`, Prisma Client.

#### 10. [`backend/src/validation.ts`](file:///c:/Users/likhi/ERP/backend/src/validation.ts)
- **Why it exists**: Reusable Zod validation schemas.
- **Responsibility**: Enforces input validation rules for login, customer records, products, stock movements, and sales challans.
- **Interacts with**: `auth.ts`, `customers.ts`, `products.ts`, `challans.ts`.

#### 11. [`backend/prisma/schema.prisma`](file:///c:/Users/likhi/ERP/backend/prisma/schema.prisma)
- **Why it exists**: Database schema source of truth.
- **Responsibility**: Defines all 7 relational entities (`User`, `Customer`, `CustomerFollowup`, `Product`, `StockMovement`, `Challan`, `ChallanItem`).

#### 12. [`backend/prisma/seed.ts`](file:///c:/Users/likhi/ERP/backend/prisma/seed.ts)
- **Why it exists**: Database initialization seeder.
- **Responsibility**: Seeds default role accounts (`ADMIN`, `SALES`, `MANAGER`, `WAREHOUSE`), initial customers, and initial products.

#### 13. [`backend/test_suite.ts`](file:///c:/Users/likhi/ERP/backend/test_suite.ts)
- **Why it exists**: Automated integration test runner.
- **Responsibility**: Verifies 16 critical business rules and edge cases across authentication, RBAC, CRM, inventory, sales challans, and analytics.

---

### Frontend Application Files (`frontend/`)

#### 14. [`frontend/src/main.tsx`](file:///c:/Users/likhi/ERP/frontend/src/main.tsx)
- **Why it exists**: React DOM render entry point.
- **Responsibility**: Mounts `<App />` into index.html DOM root element under `React.StrictMode`.

#### 15. [`frontend/src/App.tsx`](file:///c:/Users/likhi/ERP/frontend/src/App.tsx)
- **Why it exists**: Main React Router router configuration.
- **Responsibility**: Configures application routes (`/login`, `/dashboard`, `/customers`, `/products`, `/challans`) and enforces `ProtectedRoute` guards.

#### 16. [`frontend/src/api.ts`](file:///c:/Users/likhi/ERP/frontend/src/api.ts)
- **Why it exists**: Centralized HTTP client configured with Axios.
- **Responsibility**: Automatically attaches JWT `Authorization: Bearer <token>` headers and handles global 401 unauthenticated redirection.

#### 17. [`frontend/src/auth.ts`](file:///c:/Users/likhi/ERP/frontend/src/auth.ts)
- **Why it exists**: Client-side authentication and session state manager.
- **Responsibility**: Stores/retrieves tokens from `localStorage`, checks role permissions (`hasRole`), and manages sign-out.

#### 18. [`frontend/src/Layout.tsx`](file:///c:/Users/likhi/ERP/frontend/src/Layout.tsx)
- **Why it exists**: Main UI shell layout.
- **Responsibility**: Provides responsive sidebar navigation, top app header, user profile badge, active route highlighting, and sign-out button.

#### 19. [`frontend/src/Login.tsx`](file:///c:/Users/likhi/ERP/frontend/src/Login.tsx)
- **Why it exists**: User authentication page.
- **Responsibility**: Dark-mode glassmorphism login form with development role shortcuts and error alert banners.

#### 20. [`frontend/src/Dashboard.tsx`](file:///c:/Users/likhi/ERP/frontend/src/Dashboard.tsx)
- **Why it exists**: Executive overview home view.
- **Responsibility**: Renders telemetry KPI cards, low stock warning alerts, recent sales challan history, and quick action shortcuts.

#### 21. [`frontend/src/Customers.tsx`](file:///c:/Users/likhi/ERP/frontend/src/Customers.tsx)
- **Why it exists**: CRM Customers management view.
- **Responsibility**: Customer search, status filter, pagination, Add/Edit customer modal, and Follow-up interaction log drawer.

#### 22. [`frontend/src/Products.tsx`](file:///c:/Users/likhi/ERP/frontend/src/Products.tsx)
- **Why it exists**: Inventory Master Catalog view.
- **Responsibility**: Product catalog, low stock filter toggle, Add/Edit product modal, manual stock movement modal (`IN`/`OUT`/`ADJUSTMENT`), and stock audit log drawer.

#### 23. [`frontend/src/Challans.tsx`](file:///c:/Users/likhi/ERP/frontend/src/Challans.tsx)
- **Why it exists**: Sales Challan transaction engine view.
- **Responsibility**: Sales Challan list with status filter tabs (`ALL`, `DRAFT`, `CONFIRMED`, `CANCELLED`), Draft creator with dynamic line item rows, stock validation error alert modal, printable document view, Confirm action, and Cancel action.
