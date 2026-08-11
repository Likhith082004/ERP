# Project Running Commands & Quickstart Guide

This document contains step-by-step terminal commands for setting up, seeding, running, and testing the Minimal Modular ERP Application.

## 1. Initial Setup Commands

### Step A: Clone & Backend Dependencies
```bash
# Navigate to backend directory
cd backend

# Install dependencies
npm install

# Generate Prisma Client
npx prisma generate

# Push database schema to SQLite (dev.db)
npx prisma db push
```

### Step B: Seed Development Database
```bash
# Execute seed script to create default accounts, customers, and products
npm run seed
```

### Step C: Frontend Dependencies
```bash
# Navigate to frontend directory
cd ../frontend

# Install dependencies
npm install
```

---

## 2. Development Execution Commands

### Start Backend Development Server
```bash
cd backend
npm run dev
```
*Backend server will start listening on `http://localhost:5000`.*

### Start Frontend Development Server
```bash
cd frontend
npm run dev
```
*Frontend web application will launch at `http://localhost:5173`.*

---

## 3. Verification & Build Commands

### Run Backend TypeScript Type Check
```bash
cd backend
npx tsc --noEmit
```

### Run Frontend Production Build
```bash
cd frontend
npm run build
```

### Execute Automated Validation Test Suite
```bash
cd backend
npx tsx test_suite.ts
```

---

## 4. Useful Production Commands

### Build Backend JavaScript Bundle
```bash
cd backend
npm run build
```

### Preview Production Frontend Build
```bash
cd frontend
npm run preview
```
