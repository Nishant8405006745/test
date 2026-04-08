# Hyglow ERP

Production-oriented multi-tenant SaaS ERP (inventory, sales, GST-friendly invoicing, admin, reports).  
**Stack:** React (Vite) + Tailwind + FastAPI + Supabase (Postgres + Auth).

## Folder structure

```
Hyglow/
├── frontend/          # Vite + React + TS, TanStack Query, Zustand, dark mode
├── backend/           # FastAPI app under app/
├── supabase/
│   └── migrations/    # SQL schema + seeds
├── docker-compose.yml
└── README.md
```

## Step-by-step setup

### 1. Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. **SQL Editor** → run migrations in order:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_user_audit_tables.sql`
   - `supabase/migrations/003_profile_extended_fields.sql`
   - `supabase/migrations/004_storage_avatars_bucket.sql` (profile photo bucket/policies)
3. **Authentication → Providers**: enable Email; configure **Site URL** (e.g. `http://localhost:5173`) and **Redirect URLs** (same + production URL).
4. Copy **Project URL**, **anon key**, **service_role** key, and **JWT Secret** (Settings → API).

### 2. Backend

```bash
cd backend
cp .env.example .env
# Fill SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_JWT_SECRET, CORS_ORIGINS
python -m venv .venv
.venv\Scripts\activate   # Windows
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

- OpenAPI UI: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)  
- Health: `GET /health`

### 3. Frontend

```bash
cd frontend
cp .env.example .env
# Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY; leave VITE_API_URL empty for local proxy
npm install
npm run dev
```

### Logo (your PDF or design file)

Browsers cannot display a PDF as the app logo. **Export your artwork as PNG or JPG** and save it as **`frontend/public/hyglow-logo.png`** (or **`hyglow-logo.jpg`**). The UI tries those first; if they are missing, it uses the built-in vector file **`frontend/public/hyglow-brand.svg`**.

### Developer demo login (no Supabase auth)

While email login is not configured, you can use **Enter demo workspace** on the right side of the login/signup screens.

1. **Backend** `.env`: `DEMO_MODE=true` and `DEMO_BEARER_TOKEN` (same string as frontend).
2. **Frontend** `.env`: `VITE_DEMO_LOGIN_ENABLED=true` and `VITE_DEMO_BEARER_TOKEN` matching the backend.

Restart the API after changing env. Before production, set `DEMO_MODE=false`, remove `VITE_DEMO_LOGIN_ENABLED`, and clear demo state (log out once).

### “I can’t log in / sign up / create company”

| What you see | What it usually means |
|--------------|------------------------|
| Login or sign up errors immediately | `frontend/.env` still has placeholder `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`. Put **real** values from Supabase → Settings → API and restart Vite. |
| “Email not confirmed” | Supabase is set to confirm emails. Open the link in the sign-up email (check spam), then sign in. Or disable confirmation in Supabase Auth settings for local dev only. |
| Stuck on “Create company” in **demo** mode | Demo already uses **Demo Company**. Use **Go to dashboard** on that page — do not create another company. Demo users are not real Supabase accounts, so “create company” would fail the database foreign key. |
| Create company fails for a **real** user | Backend must use a valid **service role** key; SQL migration must be applied; your user must exist in Supabase Auth (finish sign-up / confirmation). |
| Blank errors / “Failed to fetch” | Backend not running on port 8000, or wrong `VITE_API_URL` in production. Locally, leave `VITE_API_URL` empty so Vite proxies `/api` to 8000. |

If `npm install` fails with `TAR_ENTRY_ERROR` on OneDrive, clone or copy the project to a non-synced folder (for example `C:\dev\Hyglow`) and run installs there.

App: [http://localhost:5173](http://localhost:5173) — API calls proxy to port `8000` via `vite.config.ts`.

### 4. Your logo (from PDF or design file)

Browsers cannot use a PDF as the header image. **Export your artwork as PNG or JPG** and save it as:

- **`frontend/public/hyglow-logo.png`** (preferred), or  
- **`frontend/public/hyglow-logo.jpg`**

The app tries those files first; if they are missing, it shows the built-in **`frontend/public/hyglow-brand.svg`**.

### 5. First company & roles

1. Sign up / verify email (per your Supabase auth settings).
2. In the app, **Create company** (onboarding).
3. The creator is **admin** with full module permissions (except platform `super_admin`).
4. To add **super_admin** for platform operations, update `company_members.role_id` to the `super_admin` role UUID in SQL (or insert a dedicated platform company). Use only for trusted operators.

### 6. Inviting users (MVP)

Insert a row into `company_members` for the new user’s `auth.users.id` and desired `role_id`, after they have signed up once (so `profiles` exists). A full invite flow can use Supabase Admin API or Magic Links later.

## Docker (API only)

```bash
# backend/.env populated
docker compose up --build
```

Run the frontend with `npm run dev` locally, or serve `frontend/dist` behind nginx / Vercel.

## Deployment

| Layer    | Suggested target |
|----------|------------------|
| Frontend | **Vercel** — build command `npm run build`, output `dist`, env vars `VITE_*` |
| API      | **Railway** or **Render** — run `uvicorn app.main:app --host 0.0.0.0 --port $PORT` |
| Database | **Supabase** (already hosted) |

Set `VITE_API_URL` in production to your public API URL and `CORS_ORIGINS` on the API to your Vercel domain.

### Render + Vercel (recommended setup)

1. **Backend on Render**
   - Root: `backend`
   - Build: `pip install -r requirements.txt`
   - Start: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - Health check: `/health`
   - You can use the included repo blueprint: `render.yaml`

2. **Frontend on Vercel**
   - Project root: `frontend`
   - Build: `npm run build`
   - Output: `dist`
   - Rewrites are already configured in `frontend/vercel.json`

3. **Required production env vars**
   - Render (`backend`):
     - `SUPABASE_URL`
     - `SUPABASE_SERVICE_ROLE_KEY` (**real value**, not placeholder)
     - `SUPABASE_JWT_SECRET` (**real value**, not placeholder)
     - `SUPABASE_ANON_KEY` (optional but recommended)
     - `CORS_ORIGINS=https://<your-vercel-domain>`
     - `DEMO_MODE=false`
   - Vercel (`frontend`):
     - `VITE_SUPABASE_URL`
     - `VITE_SUPABASE_ANON_KEY` or `VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY`
     - `VITE_API_URL=https://<your-render-api-domain>`
     - `VITE_DEMO_LOGIN_ENABLED=false`

4. **Database readiness check**
   - Open `https://<render-domain>/health`
   - Ensure:
     - `service_role_key_configured: true`
     - `jwt_secret_configured: true`
   - If either is `false`, backend will not authenticate users against Supabase correctly.

## Environment variables

**Backend (`backend/.env`)** — see `backend/.env.example`.

**Frontend (`frontend/.env`)** — see `frontend/.env.example`.

## API documentation

Interactive: **`/docs`** (Swagger) and **`/redoc`** on the FastAPI server.  
Version prefix: **`/api/v1/`**.

### Auth

- Send `Authorization: Bearer <supabase_access_token>` from `supabase.auth.getSession()`.
- For tenant routes, send **`X-Company-Id: <uuid>`** (the app sets this from the company switcher).

### Main routes

| Method | Path | Notes |
|--------|------|--------|
| GET | `/api/v1/auth/me` | User id from JWT |
| DELETE | `/api/v1/users/me` | Self account deletion + archive to `deleted_accounts` |
| GET | `/api/v1/companies/mine` | Companies for current user |
| POST | `/api/v1/companies` | Create company + membership as admin |
| GET | `/api/v1/companies/{id}/members` | `users:read` |
| GET | `/api/v1/dashboard/kpis` | `reports:read` |
| GET/POST | `/api/v1/inventory/products` | `inventory:read` / `inventory:write` |
| PATCH/DELETE | `/api/v1/inventory/products/{id}` | `inventory:write` |
| POST | `/api/v1/inventory/stock-movement` | Stock in/out + log |
| GET | `/api/v1/inventory/logs` | Recent movements |
| GET/POST | `/api/v1/invoices` | `sales:read` / `sales:write` |
| GET | `/api/v1/invoices/{id}/items` | Line items |
| GET | `/api/v1/invoices/{id}/pdf` | PDF download |
| GET/POST | `/api/v1/customers` | Customers |
| GET | `/api/v1/reports/inventory.csv` | CSV export |
| GET | `/api/v1/admin/users` | `users:read` |
| POST | `/api/v1/admin/assign-role` | `users:write` |
| GET | `/api/v1/admin/activity` | `activity:read` |
| GET | `/api/v1/admin/roles` | Role list |

Permissions are enforced server-side via `company_members` → `roles` → `role_permissions`.

## What’s implemented vs scaffolded

- **Fully wired:** Auth (Supabase), multi-tenant headers, RBAC checks, **inventory** (products + stock + logs), **invoices** (create, list, PDF), customers, dashboard KPIs + chart, admin users/activity, CSV export, activity logging on key writes.
- **Schema ready / UI placeholder:** Purchases, full accounting ledger UI, advanced reports, in-app notifications table, file attachments metadata (add Supabase Storage policies + upload endpoint when needed), Stripe billing.

## Security notes

- The API uses the **service role** key server-side only; never expose it in the browser.
- Prefer tightening **RLS** policies if you expose Supabase REST directly; with BFF-only access, tenant checks in FastAPI + `X-Company-Id` validation are the main guard.
- Rotate JWT secret and service role if leaked.

## License

Proprietary — Hyglow.
#   b a c k e n d - h y g l o w  
 #   b a c k e n d - h y g l o w  
 #   b a c k e n d - h y g l o w  
 #   b a c k e n d - h y g l o w  
 #   b a c k e n d - h y g l o w  
 # backend-hyglow
# new-repo
# test
# test
