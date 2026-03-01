# Trust & Privacy

## What we store

- **Telemetry only:** system health metrics (e.g. latency, error rate, load), event types and sources, conflict records and resolutions, topology nodes and edges.
- **No user content:** no screen data, no camera or microphone data, no PII.
- **Agent sessions:** the "Realtime session" is opt-in. When you start a session, an external agent service may stream input to the backend; camera/mic are only used if that agent is configured to use them. This app does not store or process raw audio/video.

## What we don’t store

- No user-identifiable information (PII).
- No screen captures or recordings unless an external agent you deploy does so.
- No passwords or credentials in application data (auth is via your Supabase/API keys).

## Retention

- Stored data lives in your Supabase project. Retention is controlled by you (e.g. table retention, Supabase policies). MetaShift does not define a fixed retention period.
- **Configurable retention:** you can run an optional cleanup job to delete or archive old telemetry (e.g. `system_events`, `system_health`) older than a configurable number of days per tenant. See `backend/scripts/retention-cleanup.js` and env `RETENTION_DAYS` (default: 90). Run manually or via cron; conflicts and audit_log are not auto-deleted by this script.

## Compliance and sales

- Use this document and the README for procurement and security questionnaires.
- For packaging and pricing, see `docs/PACKAGING.md` (metrics and units).
