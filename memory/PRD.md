# Swastik Emporium — Bill Generator (PRD)

## Original Problem Statement
Make a bill generator software for a pooja store named "Swastik Emporium, Moradabad". Users should be able to add/subtract pooja items from the menu and it should generate the bill.

## User Choices (Feb 2026 — initial build)
- No login (single-shop, open-use POS)
- INR currency, with optional GST (CGST/SGST configurable per bill)
- On-screen printable invoice + browser "Save as PDF"
- Preloaded starter menu of common pooja items (35 items, editable)
- Bill history saved to MongoDB

## Architecture
- **Backend**: FastAPI + Motor (MongoDB). Routes prefixed `/api`.
  - Collections: `menu_items`, `bills`
  - Auto-seed 35 pooja items on first startup
  - Atomic-ish `next_invoice_no()` (count-based, MVP)
- **Frontend**: React 19 + react-router 7 + Tailwind + shadcn UI + sonner + lucide.
  - Routes: `/` POS, `/history`, `/menu`, `/invoice/:id`
  - Theme: Saffron/Marigold/Stone (Outfit + IBM Plex Sans + JetBrains Mono)
  - Print CSS for clean B&W invoice on A4

## Personas
- **Shop owner / staff** at counter — primary user, fast item add, generate & print bill.
- **Owner** managing menu — adds/edits items via `/menu`.

## Implemented (Apr 2026)
- [x] Menu CRUD: list/create/update/delete; categories distinct list; search & filter
- [x] Cart-style POS with quantity stepper, inline price edit, discount, CGST/SGST, payment mode, notes
- [x] Bill creation with auto-generated invoice number `SE/YYYY/00001` (incremental)
- [x] Printable A4 tax invoice with shop branding, line items with HSN, totals, T&C
- [x] Bill history with search by customer/phone/invoice + delete
- [x] Stats: total bills, active items, total revenue
- [x] Auto-seed 35 starter pooja items on empty DB
- [x] Two-pane "Control Room Grid" desktop POS layout, marigold/saffron theme

## Backlog (P1)
- Show real GSTIN / shop phone / email on invoice (config-driven)
- Replace count-based invoice number with atomic counter (race-safe)
- Add CSV export of bills + date-range filter on history
- Add per-item image upload (object storage) for the items grid
- Daily / monthly sales report dashboard

## Backlog (P2)
- Multi-user staff login (JWT) with role-based menu editing
- Thermal-printer-friendly receipt format (80mm)
- Stock / inventory tracking per item
- WhatsApp/SMS share-bill button (Twilio)
- Migrate FastAPI startup hooks to lifespan context manager
- Pagination on `/api/bills`

## Test Status
- Backend: 17/17 pytest cases pass (`/app/backend/tests/backend_test.py`)
- Frontend: 100% of tested flows pass via Playwright
- Only non-blocking note: had a Radix DialogDescription a11y warning — fixed.
