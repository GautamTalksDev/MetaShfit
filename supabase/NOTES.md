# Supabase – SQL & notes

This folder holds Supabase-related SQL and notes for MetaShift.

- **Migrations:** Place schema migrations in `migrations/` (e.g. `001_initial.sql`).
- **Privacy:** Telemetry only. No user content, screen data, camera/mic, or PII.
- **Realtime:** Use Supabase Realtime for DB change subscriptions; WebSockets (backend) for custom live events.

## Env

Backend and frontend need:

- `SUPABASE_URL` – project URL
- `SUPABASE_ANON_KEY` – anon/public key

See repo root `backend/.env.example` and `frontend/.env.example`.
