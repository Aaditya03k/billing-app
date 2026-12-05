# Billing – GST Tax Invoice app

Single-user billing app. **React (Vite + TypeScript) talks directly to Supabase** (free tier, email/password login, Row Level Security). No separate backend. PDFs are generated in the browser with `@react-pdf/renderer`.

## Features
- Supplier name, GSTIN, address and email are fixed in `src/lib/supplier.ts` (not editable in the UI). Settings holds signatory, GST rate and next invoice no.
- Companies and their products (HSN + rate, activate/deactivate)
- Invoices list with filters (company / status / date), duplicate, delete (drafts only)
- Invoice editor: 15-row grid, live CGST/SGST/totals, **autosave** of drafts, Finalize / Reopen, Download PDF any time, warning before leaving with unsaved changes
- Item rates are **snapshotted** per bill, so editing a product never changes old invoices

## Project layout
```
supabase/migrations/001_init.sql   schema + indexes + RLS
supabase/seed.ts, seed-data.ts     sample data (S R Mouldings / Besmak, invoice 9)
src/lib/calc.ts, words.ts          pure money maths + Indian amount-in-words (unit-tested)
src/lib/api.ts                     all Supabase queries
src/pdf/InvoicePdf.tsx             A4 single-page PDF layout
src/pages/*                        Login, Settings, Companies, CompanyDetail, Invoices, InvoiceEditor
scripts/sample-pdf.tsx             renders the sample invoice to out/sample-invoice-9.pdf
```

## Setup (step by step)
1. **Create a Supabase project** at https://supabase.com (free tier).
2. **Run the SQL**: Dashboard → SQL Editor → run `supabase/migrations/001_init.sql`, then `supabase/migrations/002_financial_year.sql`.
3. **Create your user**: Dashboard → Authentication → Users → *Add user* (email + password, tick "Auto Confirm User").
4. **Disable public sign-ups** (important – this is a single-user app): Authentication → Sign In / Providers (or Settings) → turn **off "Allow new users to sign up"**. RLS already isolates data by `owner_id`, but this stops anyone else creating accounts.
5. **Env vars**: copy `.env.example` to `.env` and fill `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (Dashboard → Project Settings → API). `.env` is git-ignored – never commit it.
6. **Run locally**: `npm install` then `npm run dev`. Sign in, open **Settings** and fill in supplier details.
7. *(Optional)* **Seed test data**: add `SEED_EMAIL` / `SEED_PASSWORD` (your user) to `.env`, then `npm run seed`.

## Deploy on Vercel
1. Push this folder to a GitHub repository (without `.env`).
2. Vercel → *Add New Project* → import the repo. Framework preset: **Vite** (build `npm run build`, output `dist`).
3. Add environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
4. Deploy. `vercel.json` already contains the SPA rewrite so deep links such as `/invoices/<id>` work on refresh.

## Calculations
`amount = qty × rate`; `CGST = SGST = amount × rate%` (default 9); line total = amount + CGST + SGST. Full precision is kept; rounding happens only on display and for the final totals (`Total Invoice Value = round(taxable + tax, 2)` from unrounded values).

## Scripts
| Command | What it does |
|---|---|
| `npm run dev` | dev server |
| `npm run build` | type-check + production build |
| `npm test` | unit tests (reproduces sample invoice 9: 505,671.96 / 91,020.95 / 596,692.92) |
| `npm run sample-pdf` | writes `out/sample-invoice-9.pdf` |

## Notes
- **Invoice numbers restart on 1 April.** Numbers are unique per financial year (1 Apr – 31 Mar, derived from the invoice date). A new bill gets `max + 1` within its FY, or `1` for the first bill of a new FY. Changing an invoice's date into another FY re-suggests the number for that FY. The number stays editable (e.g. to start the first FY bill at a different number).
- **Download / Share PDF**: files are named `<Company>_<DD-MM-YYYY>_Inv-<no>.pdf`. On a phone, *Share PDF* opens the share sheet with the PDF attached (choose WhatsApp, then a chat). On desktop it downloads the PDF and opens WhatsApp Desktop / Web; WhatsApp links cannot attach files, so attach the downloaded PDF with the paperclip.
- Duplicating an invoice copies items using the **current** product rates, a new number and today's date.
- Windows tip: if Vitest fails with "failed to find the current suite", run it from a terminal whose path starts with an upper-case drive letter (`C:\...`).
