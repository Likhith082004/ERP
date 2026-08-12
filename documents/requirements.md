# Software Requirements Specification (SRS) - ERP System

This document specifies the complete functional, technical, architectural, and business rule requirements for the Minimal Modular ERP & Sales Challan System.

---

## 1. Architectural & Simplicity Constraints

1. **Flat Modular Architecture**:
   - The total manually written project files must remain strictly around **20–25 files** (excluding `node_modules`, build output `dist/`, Prisma generated code, and lock files).
   - Do **NOT** create separate folders or files for every controller, service, repository, route, DTO, schema, interface, helper, or utility.
   - Keep related domain functionality cleanly grouped within module files (`customers.ts`, `products.ts`, `challans.ts`, `auth.ts`, `dashboard.ts`).

2. **Single Responsibility & Defense Requirement**:
   - Every file created must have a clear single responsibility that can be personally explained during technical evaluation interviews.

---

## 2. Functional Requirements

### Module 1: Authentication & User Management
- **FR-1.1 Password Hashing**: Store user passwords securely using `bcryptjs` (salt rounds = 10).
- **FR-1.2 Token Generation**: Issue signed JSON Web Tokens (JWT) containing `{ id, email, name, role }` with a 24-hour expiration payload.
- **FR-1.3 Profile Endpoint**: Expose `GET /api/auth/me` to retrieve the current user's authenticated profile.
- **FR-1.4 Pre-Seeded Accounts**: Database seeder (`seed.ts`) must populate initial test accounts for 4 role tiers (`ADMIN`, `SALES`, `MANAGER`, `WAREHOUSE`).

### Module 2: Role-Based Access Control (RBAC)
- **FR-2.1 Role Enforcement**: Protect endpoints using middleware (`requireRole(...roles)`).
- **FR-2.2 Access Rules**:
  - `ADMIN`: Full system access, customer deletion, product deletion, challan confirmation & cancellation.
  - `SALES`: Customer CRUD, follow-up notes, draft challan creation.
  - `MANAGER`: Product master editing, stock adjustments, challan confirmation & cancellation.
  - `WAREHOUSE`: Product catalog editing, manual stock adjustments (`IN`, `OUT`, `ADJUSTMENT`).

### Module 3: CRM & Customer Management
- **FR-3.1 Customer CRUD**: Create, read, update, and list customer records (`name`, `company`, `email`, `phone`, `address`, `status`).
- **FR-3.2 Search & Filter**: Filter customers by search term (name, company, email, phone) and lead status (`LEAD`, `ACTIVE`, `INACTIVE`).
- **FR-3.3 Pagination**: Paginate customer directory responses (`page`, `limit`).
- **FR-3.4 Interaction Follow-ups**: Add timestamped interaction follow-up notes (`note`, `date`, `createdById`) and view customer interaction history.

### Module 4: Inventory & Stock Management
- **FR-4.1 Product Catalog CRUD**: Manage product master records (`sku`, `name`, `description`, `price`, `stockQuantity`, `minStockLevel`).
- **FR-4.2 Unique SKU Enforcement**: Reject product creation or update if SKU code already exists (`400 Bad Request`).
- **FR-4.3 Low Stock Calculation**: Dynamically calculate low stock products where `stockQuantity <= minStockLevel`.
- **FR-4.4 Manual Stock Movements**: Support manual stock adjustments (`IN`, `OUT`, `ADJUSTMENT`) with quantity, reference, and audit note. Update product `stockQuantity` and log a `StockMovement` record.

### Module 5: Sales Challan Workflow
- **FR-5.1 Challan Number Generation**: Auto-generate unique sequential Challan Numbers (format: `CH-YYYYMM-XXXX`).
- **FR-5.2 Draft Creation**: Create Sales Challan in `DRAFT` status with customer reference, notes, and line items.
- **FR-5.3 Price & Name Snapshotting**: Store snapshot of product name and unit price at time of challan creation.
- **FR-5.4 Stock Availability Validation**: Before confirmation, check available stock for all line items. If requested quantity exceeds available stock, reject with `400 Bad Request` and clear error message (`INSUFFICIENT_STOCK: Product 'X' has insufficient stock`).
- **FR-5.5 Atomic Confirmation Transaction**: Execute `prisma.$transaction` during confirmation:
  - Verify stock availability.
  - Decrement product `stockQuantity` by item quantity.
  - Create `StockMovement` record (`quantity = -item.quantity`, `type = "OUT"`).
  - Update challan status to `CONFIRMED` and set `confirmedAt`.
- **FR-5.6 Cancellation & Stock Restoration**:
  - For `DRAFT` challans: mark status as `CANCELLED`.
  - For `CONFIRMED` challans: execute `prisma.$transaction` to restore product `stockQuantity`, create positive `StockMovement` record (`IN`), and set status to `CANCELLED`.

### Module 6: Executive Dashboard Telemetry
- **FR-6.1 Summary Endpoint**: Expose `GET /api/dashboard/summary` returning:
  - Total Customers count
  - Total Products count
  - Low Stock products count
  - Today's Challans count
  - Today's Confirmed Revenue sum
  - Low stock warning product list
  - 6 most recent Sales Challan transactions

### Module 7: React Admin Portal UI
- **FR-7.1 SPA Navigation**: React Router setup (`/login`, `/dashboard`, `/customers`, `/products`, `/challans`).
- **FR-7.2 Protected Route Guards**: Guard routes based on client session token and role checks.
- **FR-7.3 Design & Aesthetics**: Dark-mode glassmorphism theme (`styles.css`, Tailwind CSS), responsive sidebar, header badge, role indicator, and printable challan document view.

---

## 3. Non-Functional Requirements (NFR)

- **NFR-1 Security**: JWT signed with secret key, CORS origin restriction, Zod input validation, no hardcoded secrets in source files.
- **NFR-2 Data Integrity**: Relational constraints and atomic transactions for stock operations.
- **NFR-3 Performance**: Fast API response times (< 100ms) with SQLite database indexing.
- **NFR-4 Build & Type Safety**: 0 TypeScript compilation errors (`npx tsc --noEmit`) and clean Vite bundle.

---

## 4. Technology Stack Requirements

- **Backend**: Node.js, Express.js, TypeScript, Prisma ORM, SQLite, Zod, bcryptjs, jsonwebtoken, cors.
- **Frontend**: React 18, Vite, TypeScript, Tailwind CSS, React Router DOM, Axios, Lucide React icons.
