/**
 * API key generation and lookup (hashed storage).
 */

import crypto from 'crypto';
import { getClient } from './supabase.js';

const PREFIX = 'msk_';
const BYTES = 24;

function hashKey(key) {
  return crypto.createHash('sha256').update(key, 'utf8').digest('hex');
}

/**
 * Generate a new API key (prefix + random). Returns { key, key_prefix, key_hash }.
 */
export function generateKey() {
  const secret = crypto.randomBytes(BYTES).toString('base64url');
  const key = PREFIX + secret;
  return {
    key,
    key_prefix: key.slice(0, 12),
    key_hash: hashKey(key),
  };
}

/**
 * Create API key for tenant; store hash; return row + key (show once).
 */
export async function createApiKey(tenantId, name = null) {
  const supabase = getClient();
  const { key, key_prefix, key_hash } = generateKey();
  const { data, error } = await supabase
    .from('api_keys')
    .insert({
      tenant_id: tenantId,
      name: name || null,
      key_prefix,
      key_hash,
    })
    .select('id, tenant_id, name, key_prefix, created_at')
    .single();
  if (error) throw error;
  return { ...data, key };
}

/**
 * List API keys for tenant (no key values).
 */
export async function listApiKeys(tenantId) {
  const supabase = getClient();
  const { data, error } = await supabase
    .from('api_keys')
    .select('id, name, key_prefix, created_at, revoked_at')
    .eq('tenant_id', tenantId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

/**
 * Revoke an API key (set revoked_at).
 */
export async function revokeApiKey(id, tenantId) {
  const supabase = getClient();
  const { error } = await supabase
    .from('api_keys')
    .update({ revoked_at: new Date().toISOString() })
    .eq('id', id)
    .eq('tenant_id', tenantId);
  if (error) throw error;
}

/**
 * Find API key by raw key (hash lookup). Returns { id, tenant_id } or null.
 */
export async function findApiKeyByRawKey(rawKey) {
  if (!rawKey || typeof rawKey !== 'string' || !rawKey.startsWith(PREFIX)) return null;
  const keyHash = hashKey(rawKey.trim());
  const supabase = getClient();
  const { data, error } = await supabase
    .from('api_keys')
    .select('id, tenant_id')
    .eq('key_hash', keyHash)
    .is('revoked_at', null)
    .maybeSingle();
  if (error || !data) return null;
  return data;
}
