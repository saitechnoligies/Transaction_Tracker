# Transaction Tracker

A web app for civil contractors to track **tenders (works), vendors, purchases (debits) and payments**, with budgets, vendor balances, ledgers, receipts and exports.

Payments are matched to each vendor's oldest unpaid bills automatically, tender budgets are enforced, and every amount is calculated on the server to the paisa.

**Try it without an account:** open `/demo` on the deployed site, or click **Try the demo** on the sign-in page. See [Demo mode](#demo-mode).

---

## Contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Scripts](#scripts)
- [Local test mode](#local-test-mode)
- [Demo mode](#demo-mode)
- [How the money logic works](#how-the-money-logic-works)
- [API overview](#api-overview)
- [Testing](#testing)
- [Deployment](#deployment)

---

## Features

**Masters**
- **Contacts:** vendors, contractors and clients, with GSTIN, PAN, Aadhaar and address checks. A contact with debits or payments can't be deleted.
- **Items:** a material and labour catalogue with unit, rate and GST %.
- **Tenders:** department, notice number, tender value and percentage. The work value is calculated, and spend against it is tracked live.
  - Mark a tender completed or reopen it.
  - **Archive** a tender to hide it while keeping every record.
  - **Delete** a tender only when no debits use it; deletion asks you to type the notice number.

**Transactions**
- **Debits (purchases):** several line items per bill, each with its own GST split into CGST and SGST.
  - Optional **instant payment** when the bill is paid on the spot.
  - Editing or deleting a debit re-matches that vendor's payments.
- **Payments:** cash, UPI, bank transfer or cheque, with a reference and notes. Each payment is applied to the vendor's oldest unpaid debits. Money left over is held as **advance** and used on the next bill.
- **Receipts:** a PDF payment receipt for every payment.

**Reports**
- **Dashboard:** outstanding amount, payments this month, tender budget usage, recent debits and payments.
- **Vendor ledger:** debits, payments and running balance per vendor.
  - With a From date, the ledger opens with an **opening balance**.
  - An All-vendors view summarises payable, paid, outstanding and advance.
- **Project ledger:** spend per tender, shown as vendor summary, item summary, ledger details and analytics.
- **Exports:** PDF, Excel, CSV and Print on Debits, Payments and both ledgers.
  - All four formats use the same layout and follow the on-screen Columns menu.

**General**
- Clerk sign-in; every record belongs to the signed-in user.
- Light and dark theme, collapsible sidebar, and phone-friendly layouts.
- Screens load on demand, so the PDF, Excel and chart libraries download only when a screen needs them.

---

## Tech stack

| Part | Built with |
| --- | --- |
| Client | React 19, Vite 7, Tailwind CSS v4, React Router 7, React Hook Form, Recharts, lucide-react |
| Exports | jsPDF + jspdf-autotable (PDF), SheetJS `xlsx` (Excel), file-saver |
| Server | Node.js, Express 5, Mongoose 9 |
| Database | MongoDB **replica set** (e.g. MongoDB Atlas), required for transactions |
| Auth | Clerk (`@clerk/clerk-react`, `@clerk/express`) |
| Receipts | pdfkit with the embedded Inter font |
| Tests | Node's built-in test runner + mongodb-memory-server |

---

## Project structure

```
Transaction_Tracker/
├── client/                    React app (Vite)
│   └── src/
│       ├── apis/              axiosInstance (adds the Clerk token to API calls)
│       ├── auth/clerk.jsx     the only place Clerk is imported (real or demo user)
│       ├── components/        screens: contacts, tenders, items, debits, credits, ledgers, dashboard
│       │   ├── ui.jsx         shared UI: cards, badges, stat cards, skeletons
│       │   └── report.jsx     shared list tools: filters, sort headers, export menu
│       ├── demo/              demo mode: in-browser API, sample data, banner, receipt
│       ├── pages/             layout, sign-in and sign-up
│       └── utils/
│           ├── money.js       paise rounding and line totals (same rules as the server)
│           ├── format.js      dates and status/payment-mode labels
│           ├── reportKit.js   shared PDF / Excel / CSV / Print builder
│           └── export*.js     per-screen filters, summaries and export specs
├── server/                    Express API
│   ├── apis/                  routes: Contact, Item, Tender, Transaction (debits),
│   │                          CreditTransaction (payments), Ledger, User
│   ├── models/                Mongoose schemas
│   ├── utils/
│   │   ├── allocation.js      FIFO payment matching engine
│   │   ├── debit.js           line totals, tax split, tender budget checks
│   │   ├── money.js           paise rounding helpers
│   │   ├── http.js            errors and the transaction wrapper
│   │   └── generatePaymentReceipt.js
│   └── tests/                 API and money tests (in-memory MongoDB)
└── dev/                       local test mode: in-memory API, Clerk stubs
```

---

## Getting started

**Requirements**
- Node.js 18+; Node 22.15+ for [local test mode](#local-test-mode).
- A MongoDB **replica set**. MongoDB Atlas works as is; a plain standalone `mongod` doesn't support transactions.
- A Clerk application: a publishable key and a secret key.

```powershell
# 1. Install
cd server; npm install
cd ../client; npm install

# 2. Configure (see Environment variables below)
copy server\.env.example server\.env      # then fill in the values
# create client\.env with the VITE_ variables

# 3. Run (two terminals)
cd server; npm run dev        # API on http://localhost:4000 (PORT)
cd client; npm run dev        # app on http://localhost:5173
```

> To try the app without a database or a Clerk account, use [local test mode](#local-test-mode) instead.

---

## Environment variables

**`server/.env`** (template in `server/.env.example`; never commit it)

| Variable | Purpose |
| --- | --- |
| `DBURL` | MongoDB connection string (must be a replica set) |
| `PORT` | API port (default 4000) |
| `CLERK_PUBLISHABLE_KEY` | Clerk publishable key |
| `CLERK_SECRET_KEY` | Clerk secret key |
| `CLIENT_ORIGINS` | Comma-separated front-end URLs allowed by CORS, e.g. `https://your-app.vercel.app`. If empty, every origin is allowed; set it in production. |

**`client/.env`**

| Variable | Purpose |
| --- | --- |
| `VITE_CLERK_PUBLISHABLE_KEY` | Clerk publishable key |
| `VITE_API_URL` | Base URL of the API, e.g. `https://your-api.example.com` (`VITE_API_BASE_URL` also works) |

---

## Scripts

| Where | Command | What it does |
| --- | --- | --- |
| server | `npm run dev` | API with auto-restart on file changes |
| server | `npm start` | API for production |
| server | `npm test` | API and money tests against an in-memory MongoDB |
| server | `npm run dev:local` | Local test mode API (in-memory database) |
| client | `npm run dev` | Vite dev server |
| client | `npm run build` | Production build to `client/dist` |
| client | `npm run lint` | ESLint |
| client | `npm run dev:local` | Local test mode client (points at the local API, Clerk stubbed) |

---

## Local test mode

Runs the whole app on your machine as a fake **Test User**, against a throwaway in-memory database. Nothing touches your real data or Clerk.

```powershell
cd server; npm run dev:local     # terminal 1: API on http://localhost:3000
cd client; npm run dev:local     # terminal 2: app on http://localhost:5173
```

- **Data:** the database starts empty and is wiped when the API stops. `DBURL` is never used.
- **Sign-in:** Clerk is replaced by stubs in `dev/stubs/`.
- **Production is unaffected:** the build, `npm run dev`, `npm start` and the deployed app never load anything from `dev/`.

More detail: [dev/README.md](dev/README.md).

---

## Demo mode

A shareable demo of the full app for people without an account.

- **Start it:** open **`https://<your-site>/demo`**, or click **Try the demo** on the sign-in page.
- **Sample data:** visitors explore a sample company, *Demo Constructions*: three works, several suppliers, and five months of purchases and payments. Dates are relative to today.
- **Full app:** every screen works, including dashboards, ledgers, exports and receipts. Visitors can add, edit and delete records, and the app follows the same rules as the real one (payment matching, tender budgets, delete checks).
- **Nothing is saved:** demo requests never reach the server or database. They are answered in the browser by `client/src/demo/demoApi.js`, and changes live in `sessionStorage` for that tab only. They survive a refresh and are cleared when the tab closes.
- **Banner:** a "Demo mode" strip on every screen offers **Reset** (restore the sample data) and **Exit demo**.
- **No account needed:** demo mode never contacts Clerk. `client/src/auth/clerk.jsx` swaps in a demo user.

> **Keeping the demo accurate:** `demoApi.js` mirrors `server/utils/allocation.js`, `server/utils/debit.js` and `server/apis/LedgerApi.js`. When you change those rules on the server, make the same change there.

---

## How the money logic works

- **Line totals:** each line's taxable amount, tax, CGST (half the tax) and SGST (the rest) are rounded to the paisa, so CGST + SGST always equals the tax. Totals are calculated on the server; the client shows the same figures using the same rules (`client/src/utils/money.js`).
- **Tender budget:** each debit adds to its tender's spend. A debit that would push spend past the work value is refused. Only active, non-archived tenders accept new debits.
- **Payment matching (FIFO):** a payment is applied to the vendor's oldest unpaid debits first. Leftover money stays as advance and is applied automatically when the next bill arrives.
- **Edits and deletes:** editing or deleting a debit or a payment releases the money involved and re-matches that vendor's payments, so no money is lost or counted twice. Each change runs in one MongoDB transaction.
- **Rules always kept:**
  - a debit's paid amount = the sum of payments applied to it;
  - a payment's allocated + unallocated = its total;
  - a tender's spend = the sum of its debits.
- **Snapshots:** each payment allocation keeps a copy of the debit it paid, so receipts stay readable even if that debit is deleted later.

---

## API overview

All routes need a Clerk session, and every record is scoped to the signed-in user.

| Area | Routes |
| --- | --- |
| User | `GET /user/getUser` |
| Contacts | `GET /contact`, `GET /contact/:id`, `POST /contact/newcontact`, `PUT /contact/:id`, `DELETE /contact/:id` |
| Items | `GET /item`, `GET /item/:id`, `POST /item/newitem`, `PUT /item/:id`, `DELETE /item/:id` |
| Tenders | `GET /tender?archived=include\|only`, `GET /tender/:id`, `GET /tender/:id/usage`, `POST /tender/newtender`, `PUT /tender/:id`, `PATCH /tender/:id/complete\|reopen\|archive\|unarchive`, `DELETE /tender/:id` (body `confirmNoticeNo`) |
| Debits | `GET /transaction/debit`, `GET /transaction/debit/:id`, `GET /transaction/debit/:id/credits`, `POST /transaction/debit`, `PUT /transaction/debit/:id`, `DELETE /transaction/debit/:id` |
| Payments | `GET /transaction/credit`, `GET /transaction/credit/:id`, `GET /transaction/credit/:id/receipt` (PDF), `POST /transaction/credit`, `PUT /transaction/credit/:id`, `DELETE /transaction/credit/:id` |
| Ledgers | `GET /ledger/vendor/:vendorId?from=&to=`, `GET /ledger/vendors`, `GET /ledger/project?tenderId=` |

---

## Testing

```powershell
cd server; npm test
```

The tests run against an in-memory MongoDB replica set, with Clerk mocked. They cover:
- tax and rounding;
- payment matching, including edits, deletes, instant payments and advance;
- tender budgets, delete rules and archiving;
- contact rules;
- vendor-ledger opening balances and project-ledger scope;
- receipt generation.

The first run downloads a MongoDB test binary.

---

## Deployment

- **Client:** deploy `client/` as a static site (`npm run build` produces `client/dist`). `client/vercel.json` sends every route to `index.html`, so links like `/demo` and `/transactions/debit` work on Vercel. Set `VITE_CLERK_PUBLISHABLE_KEY` and `VITE_API_URL` in the host's settings.
- **Server:** deploy `server/` as a long-running Node service (`npm start`), with the variables from `server/.env.example`. Set `CLIENT_ORIGINS` to the client's URL.
- **Startup migration:** on startup the server runs a small, safe migration that fixes the contact email index.
- **Secrets:** keep `.env` files and `db-backups/` out of Git (both are ignored).
