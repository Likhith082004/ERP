# Pre-Seeded Development Test Credentials & RBAC Scope

This document lists the pre-seeded user accounts populated by `npm run seed` (`backend/prisma/seed.ts`) and explains their exact Role-Based Access Control (RBAC) scopes.

## User Accounts Matrix

| Role | Corporate Email | Password | Primary Domain & Responsibilities |
| :--- | :--- | :--- | :--- |
| **ADMIN** | `admin@erp.com` | `admin123` | Full system governance, user profile inspection, Customer deletion, Product deletion, Challan confirmation & cancellation. |
| **SALES** | `sales@erp.com` | `sales123` | CRM Customer management, Lead creation, Follow-up notes, Draft Sales Challan generation. |
| **MANAGER** | `manager@erp.com` | `manager123` | Operations management, Product master editing, Manual stock adjustments, Challan confirmation, Challan cancellation. |
| **WAREHOUSE** | `warehouse@erp.com` | `warehouse123` | Inventory stock oversight, Product creation/editing, Manual stock movements (`IN`, `OUT`, `ADJUSTMENT`). |

---

## Role Permissions Matrix

| Endpoint Action | ADMIN | SALES | MANAGER | WAREHOUSE |
| :--- | :---: | :---: | :---: | :---: |
| **POST /api/auth/login** | ✅ | ✅ | ✅ | ✅ |
| **GET /api/auth/me** | ✅ | ✅ | ✅ | ✅ |
| **GET /api/customers** | ✅ | ✅ | ✅ | ✅ |
| **POST /api/customers** | ✅ | ✅ | ✅ | ❌ |
| **PUT /api/customers/:id** | ✅ | ✅ | ✅ | ❌ |
| **DELETE /api/customers/:id** | ✅ | ❌ | ❌ | ❌ |
| **POST /api/customers/:id/followups** | ✅ | ✅ | ✅ | ❌ |
| **GET /api/products** | ✅ | ✅ | ✅ | ✅ |
| **POST /api/products** | ✅ | ❌ | ✅ | ✅ |
| **PUT /api/products/:id** | ✅ | ❌ | ✅ | ✅ |
| **DELETE /api/products/:id** | ✅ | ❌ | ❌ | ❌ |
| **POST /api/products/:id/stock** | ✅ | ❌ | ✅ | ✅ |
| **POST /api/challans** (Draft) | ✅ | ✅ | ✅ | ❌ |
| **POST /api/challans/:id/confirm** | ✅ | ✅ | ✅ | ❌ |
| **POST /api/challans/:id/cancel** | ✅ | ❌ | ✅ | ❌ |
| **GET /api/dashboard/summary** | ✅ | ✅ | ✅ | ✅ |
