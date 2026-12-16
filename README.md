# Mobile Shop ERP - Offline Desktop Edition

> Complete ERP/POS for a mobile-phone retail shop: sales, purchases, installments, employees, expenses, cash & bank, audit logs and backup - packaged as an offline Electron desktop app.

## Overview

A full ERP/POS system ("mobile-shop-erp" v7.0) designed for offline desktop use: a Next.js + React core wrapped in Electron, with a local Prisma/SQLite database. It covers the complete shop workflow - from purchasing stock, to selling on cash or installments, to printing receipts and reviewing audit logs.

## Modules

- **Dashboard** - KPIs and reports
- **Products & catalog** - mobile-specific inventory management
- **Sales & purchases** - with printable receipts
- **Installments** - payment plans with installment receipts
- **Customers, suppliers & employees**
- **Expenses** with categories
- **Cash & bank accounts**
- **Notifications** and global search
- **Audit logs, backup & restore, settings**
- **User management** - roles with admin/cashier seed scripts included

## Tech Stack

- Electron (desktop shell) + electron-builder (Windows/Linux installers)
- Next.js 16 + React 19 + TypeScript
- Tailwind CSS 4 + shadcn/ui
- Prisma ORM + SQLite (local database file)
- Recharts, Framer Motion

## Getting Started (Development)

```bash
npm install
npm run db:generate
npm run db:push
npm run electron:dev
```

## Build Installers

```bash
npm run electron:build:win     # Windows installer
npm run electron:build:linux   # Linux installer
```

## Utility Scripts

| Script | Purpose |
|---|---|
| `npm run db:seed` | Seed the database with demo data |
| `npm run db:clean` | Clean reset of all data |
| `scripts/add-cashier.ts` | Add a cashier user |
| `scripts/reset-passwords.ts` | Reset user passwords |

## Author

**Muhammad Yasir** - [GitHub](https://github.com/maharyasirsumra1)

## Firebase Sync (Desktop + Website Same Data)

Desktop application and website both use the same Firebase project
**Mobile ERP** (`mobile-erp-cf6e3`): Firebase Authentication for login
and Cloud Firestore as the single database, so a sale, purchase or
customer added in one place appears in the other.

One-time setup in Firebase Console:
1. Authentication > Get started > enable **Email/Password**, then add
   the owner user (Authentication > Users > Add user). First login
   creates the SUPER_ADMIN profile automatically.
2. Firestore Database > Create database > **Production mode**.
3. Firestore > Rules: paste `firestore.rules` from this repo and Publish.
4. Deploy the website on Vercel from this repo (no env vars required;
   Firebase web config defaults are in `src/lib/firebase.ts`).
5. Build the desktop app with `npm run electron:build:win`.

No card is required; the free Spark plan covers Auth + Firestore.
