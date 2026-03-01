/**
 * Optional retention cleanup: delete system_events and system_health rows
 * older than RETENTION_DAYS (default 90). Run via cron or manually.
 * Usage: node scripts/retention-cleanup.js
 */

import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { initSupabase, getClient } from '../src/services/supabase.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const RETENTION_DAYS = Number(process.env.RETENTION_DAYS) || 90;

async function run() {
  initSupabase();
  const supabase = getClient();
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - RETENTION_DAYS);
  const cutoffIso = cutoff.toISOString();

  const { error: e1 } = await supabase
    .from('system_events')
    .delete()
    .lt('created_at', cutoffIso);
  if (e1) console.error('system_events cleanup error:', e1.message);
  else console.log('system_events: deleted rows older than', cutoffIso);

  const { error: e2 } = await supabase
    .from('system_health')
    .delete()
    .lt('created_at', cutoffIso);
  if (e2) console.error('system_health cleanup error:', e2.message);
  else console.log('system_health: deleted rows older than', cutoffIso);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
