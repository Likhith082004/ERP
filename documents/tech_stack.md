# Technology Stack & Architectural Design Justification

This document details the technology choices, framework selections, and architectural design principles used in the Minimal Modular ERP system.

## Backend Technology Stack

1. **Node.js & Express.js**:
   - Lightweight, unopinionated web framework providing low latency and fast route dispatching.
   - Ideal for flat, modular router organization without requiring heavy enterprise framework abstractions (e.g., NestJS dependency injection overhead).

2. **TypeScript (v5.3+)**:
   - Provides full static type safety across API requests, middleware payloads, and database queries.
   - Configured with `NodeNext` ES module resolution targeting `ES2022`.

3. **Prisma ORM (v5.10+)**:
   - Modern type-safe database client.
   - Provides `prisma.$transaction` for executing atomic stock deductions and audit-log creations.
   - Uses SQLite (`dev.db`) for zero-config, self-contained local development while remaining compatible with PostgreSQL/MySQL in production.

4. **Authentication & Cryptography**:
   - **`jsonwebtoken`**: Issues signed JWT Bearer Tokens with a 24-hour expiration payload (`id`, `email`, `name`, `role`).
   - **`bcryptjs`**: Hashes user passwords using salt rounds (10) for secure storage.

5. **Validation**:
   - **`zod`**: Schema-based validation enforcing runtime type boundaries on request bodies before processing.

---

## Frontend Technology Stack

1. **React 18**:
   - Component-driven Single Page Application (SPA) architecture.

2. **Vite (v5.1+)**:
   - Next-generation frontend build tool providing fast Hot Module Replacement (HMR) and optimized ES module bundling.

3. **Tailwind CSS (v3.4+)**:
   - Utility-first CSS framework enabling a sleek, modern, dark-themed glassmorphic design system (`styles.css`).

4. **React Router DOM (v6.22+)**:
   - Client-side routing with protected route wrapper guards (`ProtectedRoute`).

5. **Axios (v1.6+)**:
   - Centralized HTTP client configured with request interceptors to automatically attach JWT authorization headers and response interceptors for global 401 unauthorized handling.

6. **Lucide React Icons**:
   - Modern icon suite for UI components.

---

## Architectural Justification: Minimal Modular Architecture

### Why Avoid Folder Bloat?
Traditional enterprise architectures create separate folders for every module's controller, service, repository, DTO, schema, interface, helper, and route file. In a case study environment with 12 hours remaining, this creates unnecessary complexity:
- ❌ 50+ files to navigate and explain during evaluation.
- ❌ Fragmented business logic spread across multiple files.
- ❌ Excessive boilerplate mapping code.

### The Solution: Domain-Driven Module Files
By keeping related domain logic together in designated files (`customers.ts`, `products.ts`, `challans.ts`), we achieve:
- ✅ **~25 Total Files**: Extremely compact and easy to present during evaluation.
- ✅ **100% Code Clarity**: Route endpoints, validation calls, database transactions, and error handling live together cleanly in their domain file.
- ✅ **Zero Compromise on Features**: Maintains full TypeScript typing, bcrypt security, JWT auth, RBAC guards, Zod validation, and atomic database transactions.
