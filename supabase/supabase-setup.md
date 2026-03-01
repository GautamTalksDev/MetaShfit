# Supabase setup for MetaShift

Exact steps to create the MetaShift (ObserverShift) schema in the Supabase UI.

---

## 1. Create a project (if you don’t have one)

1. Go to [https://supabase.com](https://supabase.com) and sign in.
2. Click **New project**.
3. Pick your **Organization** (or create one).
4. Set **Name** (e.g. `metashift`), **Database password**, **Region**.
5. Click **Create new project** and wait until the project is ready.

---

## 2. Run the schema (SQL Editor)

1. In the left sidebar, click **SQL Editor**.
2. Click **New query** (top right).
3. Open this repo’s **`supabase/schema.sql`** in your editor.
4. Copy the entire file contents (Ctrl+A, Ctrl+C).
5. Paste into the Supabase SQL Editor (Ctrl+V).
6. Click **Run** (or press Ctrl+Enter).
7. Confirm: you should see “Success. No rows returned” (tables and policies were created; seed runs with `on conflict do nothing`).

To confirm tables and seed data:

- Go to **Table Editor** in the left sidebar.
- You should see: `system_health`, `system_events`, `conflicts`, `system_topology`.
- Open **system_topology** and confirm three rows: `backend`, `frontend`, `observer_shift`.

---

## 3. Where to find your keys and URL

1. In the left sidebar, click **Project Settings** (gear icon at bottom).
2. Click **API** in the left menu under “Project Settings”.
3. You’ll see:
   - **Project URL** → use as `SUPABASE_URL` (backend) and `VITE_SUPABASE_URL` (frontend).
   - **Project API keys**:
     - **anon public** → use as `SUPABASE_ANON_KEY` (backend) and `VITE_SUPABASE_ANON_KEY` (frontend). Safe for client-side.
     - **service_role** → backend-only, never expose in frontend; use for admin or server-side writes when you add them.

Copy **Project URL** and **anon public** into:

- `backend/.env`: `SUPABASE_URL`, `SUPABASE_ANON_KEY`
- `frontend/.env`: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`

(Use the same values; frontend uses the `VITE_` prefix so Vite exposes them to the client.)

---

## Checkpoint

- **schema.sql** is ready to paste into Supabase SQL Editor and matches MetaShift app needs (ObserverShift: system_health, system_events, conflicts, system_topology with seed + RLS + demo read policies).
- After running it, Table Editor shows the four tables and `system_topology` has the initial seed rows.
