# Minimal Modular ERP & Sales Challan Management System

A high-performance, minimal, and modular Full-Stack Enterprise Resource Planning (ERP) application built with Node.js, Express, TypeScript, Prisma (SQLite), React, and Tailwind CSS.

Designed specifically for clear technical evaluation defense, maintaining a minimal file count with zero boilerplate abstraction while delivering production-ready business logic, atomic database transactions, role-based authorization (RBAC), and full CRM & Inventory operations.

---

## Executive Summary & Architecture Highlights

- **Architecture Philosophy**: Minimal, modular, flat architecture. Reusable logic resides cleanly in module domain files without splitting into dozens of redundant controllers, services, repositories, DTOs, or route handlers.
- **Authentication**: JWT Bearer Tokens with bcrypt password hashing.
- **Role-Based Access Control (RBAC)**: Fine-grained permissions for `ADMIN`, `SALES`, `MANAGER`, and `WAREHOUSE` roles.
- **Atomic Sales Challan Transactions**: `prisma.$transaction` guarantees multi-product stock validation, inventory stock deduction, and audit-logged `StockMovement` creation during challan confirmation. Reverts stock automatically on cancellation.

---

## Development Accounts & Seed Credentials

Execute `npm run seed` inside `backend/` to seed the database with initial accounts:

| Role | Email | Password | Allowed Permissions |
| :--- | :--- | :--- | :--- |
| **ADMIN** | `admin@erp.com` | `admin123` | Full System Access, User Management, Customer/Product Deletion |
| **SALES** | `sales@erp.com` | `sales123` | Customer CRM, Follow-up notes, Draft Sales Challan creation |
| **MANAGER** | `manager@erp.com` | `manager123` | Product Master, Challan Confirmation, Challan Cancellation |
| **WAREHOUSE** | `warehouse@erp.com` | `warehouse123` | Inventory Catalog, Manual Stock Adjustments (`IN`, `OUT`, `ADJUSTMENT`) |

---

## Quickstart & Installation Guide

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn

### 1. Backend Setup
```bash
cd backend
npm install
npx prisma generate
npx prisma db push
npm run seed
npm run dev
```
*Backend server will start listening on `http://localhost:5000`.*

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
*Frontend application will launch at `http://localhost:5173`.*

### 3. Run Automated Validation Test Suite
```bash
cd backend
npx tsx test_suite.ts
```

---

## File-by-File Evaluation Defense Guide

Use this section during technical evaluation interviews to explain every source file:

### Backend Module Responsibilities (`backend/`)

#### [`backend/src/server.ts`](file:///c:/Users/likhi/ERP/backend/src/server.ts)
- **Why it exists**: Server startup entry point.
- **Responsibility**: Loads configured HTTP port from `config.ts`, binds Express application instance from `app.ts`, and initiates socket listening.
- **Interacts with**: `app.ts`, `config.ts`.

#### [`backend/src/app.ts`](file:///c:/Users/likhi/ERP/backend/src/app.ts)
- **Why it exists**: Express application factory and router pipeline.
- **Responsibility**: Configures global middleware (CORS, JSON body parser), mounts health endpoint (`GET /api/health`), mounts domain routers (`authRouter`, `customersRouter`, `productsRouter`, `challansRouter`, `dashboardRouter`), and handles global error responses.
- **Interacts with**: `server.ts`, `config.ts`, `auth.ts`, `customers.ts`, `products.ts`, `challans.ts`, `dashboard.ts`.

#### [`backend/src/config.ts`](file:///c:/Users/likhi/ERP/backend/src/config.ts)
- **Why it exists**: Environment configuration abstraction.
- **Responsibility**: Reads and exports environment variables (`PORT`, `DATABASE_URL`, `JWT_SECRET`, `FRONTEND_URL`) without hardcoded secrets.
- **Interacts with**: `server.ts`, `app.ts`, `middleware.ts`, `auth.ts`.

#### [`backend/src/middleware.ts`](file:///c:/Users/likhi/ERP/backend/src/middleware.ts)
- **Why it exists**: Central security and authorization middleware.
- **Responsibility**: `authenticateToken` extracts and verifies JWT bearer headers, attaching `req.user`. `requireRole(...roles)` enforces RBAC permission boundaries.
- **Interacts with**: `config.ts`, `auth.ts`, `customers.ts`, `products.ts`, `challans.ts`, `dashboard.ts`.

#### [`backend/src/auth.ts`](file:///c:/Users/likhi/ERP/backend/src/auth.ts)
- **Why it exists**: Authentication API controller & cryptographic helper module.
- **Responsibility**: Handles `POST /api/auth/login` (bcrypt password verification, JWT generation), `GET /api/auth/me` (current profile), and token signing.
- **Interacts with**: `middleware.ts`, `validation.ts`, Prisma Client.

#### [`backend/src/customers.ts`](file:///c:/Users/likhi/ERP/backend/src/customers.ts)
- **Why it exists**: Unified CRM Customer and interaction log module.
- **Responsibility**: Customer listing (`GET /api/customers`), Customer CRUD, and interaction follow-up note logging (`POST /api/customers/:id/followups`).
- **Interacts with**: `middleware.ts`, `validation.ts`, Prisma Client.

#### [`backend/src/products.ts`](file:///c:/Users/likhi/ERP/backend/src/products.ts)
- **Why it exists**: Unified Product Master and Stock Movement module.
- **Responsibility**: Product listing (`GET /api/products`), Low Stock alerts (`stockQuantity <= minStockLevel`), Product CRUD, and manual stock movements (`POST /api/products/:id/stock`).
- **Interacts with**: `middleware.ts`, `validation.ts`, Prisma Client.

#### [`backend/src/challans.ts`](file:///c:/Users/likhi/ERP/backend/src/challans.ts)
- **Why it exists**: Core Sales Challan transaction engine.
- **Responsibility**: Generates sequential numbers (`CH-YYYYMM-XXXX`), creates Draft sales challans, snapshots product prices/names, executes atomic Prisma transactions for Confirmation with stock checks and `StockMovement` creation, and manages cancellation stock restoration.
- **Interacts with**: `middleware.ts`, `validation.ts`, Prisma Client.

#### [`backend/src/dashboard.ts`](file:///c:/Users/likhi/ERP/backend/src/dashboard.ts)
- **Why it exists**: Dashboard summary analytics endpoint.
- **Responsibility**: Exposes `GET /api/dashboard/summary` returning total customers, total products, low stock count, today's challans count, revenue, and recent transactions.
- **Interacts with**: `middleware.ts`, Prisma Client.

#### [`backend/src/validation.ts`](file:///c:/Users/likhi/ERP/backend/src/validation.ts)
- **Why it exists**: Reusable Zod validation schemas.
- **Responsibility**: Enforces input validation rules for login, customer records, products, stock movements, and sales challans.
- **Interacts with**: `auth.ts`, `customers.ts`, `products.ts`, `challans.ts`.

#### [`backend/prisma/schema.prisma`](file:///c:/Users/likhi/ERP/backend/prisma/schema.prisma)
- **Why it exists**: Database schema source of truth.
- **Responsibility**: Defines all 7 relational entities (`User`, `Customer`, `CustomerFollowup`, `Product`, `StockMovement`, `Challan`, `ChallanItem`).

#### [`backend/prisma/seed.ts`](file:///c:/Users/likhi/ERP/backend/prisma/seed.ts)
- **Why it exists**: Database initialization seeder.
- **Responsibility**: Seeds default role accounts (`ADMIN`, `SALES`, `MANAGER`, `WAREHOUSE`), initial customers, and initial products.

---

### Frontend Module Responsibilities (`frontend/`)

#### [`frontend/src/main.tsx`](file:///c:/Users/likhi/ERP/frontend/src/main.tsx)
- **Why it exists**: React DOM entry point.
- **Responsibility**: Mounts `<App />` into index.html DOM root element.

#### [`frontend/src/App.tsx`](file:///c:/Users/likhi/ERP/frontend/src/App.tsx)
- **Why it exists**: Main React Router router configuration.
- **Responsibility**: Configures application routes (`/login`, `/dashboard`, `/customers`, `/products`, `/challans`) and enforces `ProtectedRoute` guards.

#### [`frontend/src/api.ts`](file:///c:/Users/likhi/ERP/frontend/src/api.ts)
- **Why it exists**: Centralized HTTP client configured with Axios.
- **Responsibility**: Automatically attaches JWT `Authorization: Bearer <token>` headers and handles global 401 unauthenticated redirection.

#### [`frontend/src/auth.ts`](file:///c:/Users/likhi/ERP/frontend/src/auth.ts)
- **Why it exists**: Client-side authentication and session state manager.
- **Responsibility**: Stores/retrieves tokens from `localStorage`, checks role permissions (`hasRole`), and manages sign-out.

#### [`frontend/src/Layout.tsx`](file:///c:/Users/likhi/ERP/frontend/src/Layout.tsx)
- **Why it exists**: Main UI shell layout.
- **Responsibility**: Provides responsive sidebar navigation, top app header, user profile badge, active route highlighting, and sign-out button.

#### [`frontend/src/Login.tsx`](file:///c:/Users/likhi/ERP/frontend/src/Login.tsx)
- **Why it exists**: User authentication page.
- **Responsibility**: Dark-mode glassmorphism login form with development role shortcuts and error alert banners.

#### [`frontend/src/Dashboard.tsx`](file:///c:/Users/likhi/ERP/frontend/src/Dashboard.tsx)
- **Why it exists**: Executive home view page.
- **Responsibility**: Renders telemetry KPI cards, low stock warning alerts, recent sales challan history, and quick action shortcuts.

#### [`frontend/src/Customers.tsx`](file:///c:/Users/likhi/ERP/frontend/src/Customers.tsx)
- **Why it exists**: CRM Customers management view.
- **Responsibility**: Customer search, status filter, pagination, Add/Edit customer modal, and Follow-up interaction log drawer.

#### [`frontend/src/Products.tsx`](file:///c:/Users/likhi/ERP/frontend/src/Products.tsx)
- **Why it exists**: Inventory Master Catalog view.
- **Responsibility**: Product catalog, low stock filter toggle, Add/Edit product modal, manual stock movement modal (`IN`/`OUT`/`ADJUSTMENT`), and stock audit log drawer.

#### [`frontend/src/Challans.tsx`](file:///c:/Users/likhi/ERP/frontend/src/Challans.tsx)
- **Why it exists**: Sales Challan transaction engine view.
- **Responsibility**: Sales Challan list with status filter tabs (`ALL`, `DRAFT`, `CONFIRMED`, `CANCELLED`), Draft creator with dynamic line item rows, stock validation error alert modal, printable document view, Confirm action, and Cancel action.

---

## API Catalog & Sample cURL Requests

### 1. User Login
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@erp.com","password":"admin123"}'
```

### 2. Get Current User Profile
```bash
curl -X GET http://localhost:5000/api/auth/me \
  -H "Authorization: Bearer <TOKEN>"
```

### 3. Create Draft Sales Challan
```bash
curl -X POST http://localhost:5000/api/challans \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <TOKEN>" \
  -d '{
    "customerId": "<CUSTOMER_ID>",
    "notes": "Priority order dispatch",
    "items": [
      { "productId": "<PRODUCT_ID>", "quantity": 2 }
    ]
  }'
```

### 4. Confirm Sales Challan (Atomic Stock Deduction)
```bash
curl -X POST http://localhost:5000/api/challans/<CHALLAN_ID>/confirm \
  -H "Authorization: Bearer <TOKEN>"
```

---

## Documentation & Evaluation Files

All detailed documentation files are organized inside the [`documents/`](file:///c:/Users/likhi/ERP/documents) folder:

- [`documents/requirements.md`](file:///c:/Users/likhi/ERP/documents/requirements.md): Software Requirements Specification (SRS), business rules, & functional specs.
- [`documents/file_structure_and_defense.md`](file:///c:/Users/likhi/ERP/documents/file_structure_and_defense.md): File-by-file defense guide mapping every file's purpose & responsibilities.
- [`documents/pre_seeded_credentials.md`](file:///c:/Users/likhi/ERP/documents/pre_seeded_credentials.md): Seed accounts (`ADMIN`, `SALES`, `MANAGER`, `WAREHOUSE`) & RBAC permission matrix.
- [`documents/git_commits.md`](file:///c:/Users/likhi/ERP/documents/git_commits.md): Complete Git commit history & phase breakdown log.
- [`documents/implementation_walkthrough.md`](file:///c:/Users/likhi/ERP/documents/implementation_walkthrough.md): Implementation plan walkthrough across all 7 phases.
- [`documents/tech_stack.md`](file:///c:/Users/likhi/ERP/documents/tech_stack.md): Technology stack overview & minimal modular architecture justification.
- [`documents/running_commands.md`](file:///c:/Users/likhi/ERP/documents/running_commands.md): Step-by-step terminal commands for setup, seeding, running, and testing.

