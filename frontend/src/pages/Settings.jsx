import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { getUsage, postUsageAggregate, getWebhooks, postWebhook, deleteWebhook, getAuditLog, getApiKeys, postApiKey, deleteApiKey, downloadExportCsv } from '../lib/api.js';
import { Card } from '../components/ui/Card.jsx';
import { Button } from '../components/ui/index.js';

export function Settings() {
  const [usage, setUsage] = useState({ usage: [], period_start: '', period_end: '' });
  const [loading, setLoading] = useState(true);
  const [aggregating, setAggregating] = useState(false);
  const [error, setError] = useState(null);

  const fetchUsage = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getUsage();
      setUsage({
        usage: data.usage ?? [],
        period_start: data.period_start ?? '',
        period_end: data.period_end ?? '',
        tenant_id: data.tenant_id,
      });
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsage();
  }, [fetchUsage]);

  const runAggregate = async () => {
    setAggregating(true);
    setError(null);
    try {
      await postUsageAggregate();
      await fetchUsage();
    } catch (e) {
      setError(e.message);
    } finally {
      setAggregating(false);
    }
  };

  const row = usage.usage[0];
  const eventCount = row?.event_count ?? 0;
  const resolutionCount = row?.resolution_count ?? 0;
  const environmentCount = row?.environment_count ?? 1;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-cyan-500/30 bg-slate-900/80 py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <div>
            <Link
              to="/"
              className="text-cyan-400 hover:underline text-sm font-medium"
            >
              ← Dashboard
            </Link>
            <h1 className="text-xl font-bold text-white mt-1">
              Settings
            </h1>
          </div>
        </div>
      </header>
      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <Card>
          <h2 className="text-lg font-semibold text-white mb-3">Usage & Billing</h2>
          <p className="text-slate-400 text-sm mb-4">
            Current period: {usage.period_start || '—'} to {usage.period_end || '—'}
          </p>
          {error && (
            <p className="text-rose-400 text-sm mb-3" role="alert">
              {error}
            </p>
          )}
          {loading ? (
            <p className="text-slate-500 text-sm">Loading usage…</p>
          ) : (
            <>
              <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                <div>
                  <dt className="text-slate-500">Events</dt>
                  <dd className="font-mono text-cyan-400">{eventCount.toLocaleString()}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Conflicts resolved</dt>
                  <dd className="font-mono text-cyan-400">{resolutionCount.toLocaleString()}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Environments</dt>
                  <dd className="font-mono text-cyan-400">{environmentCount}</dd>
                </div>
              </dl>
              <p className="text-slate-500 text-xs mt-3">
                Plan limits can be configured per tenant. Contact support to change your plan.
              </p>
              <Button
                variant="secondary"
                size="sm"
                className="mt-3"
                loading={aggregating}
                onClick={runAggregate}
              >
                Refresh usage
              </Button>
            </>
          )}
        </Card>

        <Card>
          <h2 className="text-lg font-semibold text-white mb-3">Audit log</h2>
          <p className="text-slate-400 text-sm mb-3">Recent actions in this workspace.</p>
          <AuditLogList />
        </Card>

        <Card>
          <h2 className="text-lg font-semibold text-white mb-3">API keys</h2>
          <p className="text-slate-400 text-sm mb-4">
            Use API keys for programmatic access. Send as <code className="text-cyan-400">X-API-Key</code> header. The full key is shown only once when created.
          </p>
          <ApiKeysList />
        </Card>

        <Card>
          <h2 className="text-lg font-semibold text-white mb-3">Export</h2>
          <p className="text-slate-400 text-sm mb-3">Download events or conflicts for a date range (CSV).</p>
          <ExportButtons />
        </Card>

        <Card>
          <h2 className="text-lg font-semibold text-white mb-3">Webhooks</h2>
          <p className="text-slate-400 text-sm mb-4">
            Get notified when conflicts are detected or resolved. We send a POST with JSON to your URL.
          </p>
          <WebhooksList />
        </Card>
      </main>
    </div>
  );
}

function ExportButtons() {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  useEffect(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    setFrom(`${y}-${m}-01`);
    const last = new Date(y, now.getMonth() + 1, 0);
    setTo(`${y}-${m}-${String(last.getDate()).padStart(2, '0')}`);
  }, []);
  const handleDownload = async (type) => {
    setError(null);
    setLoading(true);
    try {
      await downloadExportCsv(type, from || undefined, to || undefined);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };
  return (
    <>
      <div className="flex flex-wrap gap-3 items-end mb-3">
        <div>
          <label className="block text-xs text-slate-500 mb-1">From</label>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="rounded border border-slate-600 bg-slate-800 px-2 py-1 text-sm text-white" />
        </div>
        <div>
          <label className="block text-xs text-slate-500 mb-1">To</label>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="rounded border border-slate-600 bg-slate-800 px-2 py-1 text-sm text-white" />
        </div>
      </div>
      {error && <p className="text-rose-400 text-sm mb-2">{error}</p>}
      <div className="flex gap-2">
        <Button size="sm" variant="secondary" onClick={() => handleDownload('events')} loading={loading}>Download events (CSV)</Button>
        <Button size="sm" variant="secondary" onClick={() => handleDownload('conflicts')} loading={loading}>Download conflicts (CSV)</Button>
      </div>
    </>
  );
}

function AuditLogList() {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    getAuditLog(30).then((list) => {
      setEntries(Array.isArray(list) ? list : []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);
  if (loading) return <p className="text-slate-500 text-sm">Loading…</p>;
  if (entries.length === 0) return <p className="text-slate-500 text-sm">No audit entries yet.</p>;
  return (
    <ul className="space-y-1.5 text-sm max-h-48 overflow-y-auto">
      {entries.map((e) => (
        <li key={e.id} className="flex justify-between gap-2 text-slate-400">
          <span><span className="text-cyan-400">{e.action}</span> {e.resource_type && `${e.resource_type} ${e.resource_id || ''}`}</span>
          <span className="text-xs text-slate-500">{e.created_at ? new Date(e.created_at).toLocaleString() : ''}</span>
        </li>
      ))}
    </ul>
  );
}

function ApiKeysList() {
  const [keys, setKeys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [newKey, setNewKey] = useState(null);
  const [error, setError] = useState(null);

  const fetchKeys = useCallback(async () => {
    setLoading(true);
    try {
      const list = await getApiKeys();
      setKeys(Array.isArray(list) ? list : []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchKeys();
  }, [fetchKeys]);

  const handleCreate = async () => {
    setError(null);
    setSubmitting(true);
    setNewKey(null);
    try {
      const data = await postApiKey({});
      setNewKey(data.key);
      await fetchKeys();
    } catch (e) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRevoke = async (id) => {
    if (!confirm('Revoke this API key? It will stop working immediately.')) return;
    try {
      await deleteApiKey(id);
      await fetchKeys();
    } catch (e) {
      setError(e.message);
    }
  };

  if (loading) return <p className="text-slate-500 text-sm">Loading…</p>;
  return (
    <>
      {error && (
        <p className="text-rose-400 text-sm mb-3" role="alert">
          {error}
        </p>
      )}
      {newKey && (
        <div className="mb-4 p-3 rounded border border-cyan-500/50 bg-cyan-500/10 text-sm">
          <p className="text-cyan-400 font-medium mb-1">New API key (copy now — shown once):</p>
          <code className="block break-all text-slate-300">{newKey}</code>
        </div>
      )}
      <Button size="sm" onClick={handleCreate} loading={submitting} className="mb-3">
        Create API key
      </Button>
      <ul className="space-y-2">
        {keys.filter((k) => !k.revoked_at).length === 0 ? (
          <li className="text-slate-500 text-sm">No API keys yet.</li>
        ) : (
          keys.filter((k) => !k.revoked_at).map((k) => (
            <li key={k.id} className="flex items-center justify-between rounded border border-slate-700 bg-slate-800/50 px-3 py-2 text-sm">
              <span className="text-slate-300 font-mono">{k.key_prefix}…</span>
              <Button variant="ghost" size="sm" onClick={() => handleRevoke(k.id)}>
                Revoke
              </Button>
            </li>
          ))
        )}
      </ul>
    </>
  );
}

function WebhooksList() {
  const [webhooks, setWebhooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [url, setUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const fetchWebhooks = useCallback(async () => {
    setLoading(true);
    try {
      const list = await getWebhooks();
      setWebhooks(Array.isArray(list) ? list : []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWebhooks();
  }, [fetchWebhooks]);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!url.trim()) return;
    setError(null);
    setSubmitting(true);
    try {
      await postWebhook({ url: url.trim() });
      setUrl('');
      await fetchWebhooks();
    } catch (e) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteWebhook(id);
      await fetchWebhooks();
    } catch (e) {
      setError(e.message);
    }
  };

  if (loading) return <p className="text-slate-500 text-sm">Loading webhooks…</p>;
  return (
    <>
      {error && (
        <p className="text-rose-400 text-sm mb-3" role="alert">
          {error}
        </p>
      )}
      <form onSubmit={handleAdd} className="flex gap-2 mb-4">
        <input
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://your-server.com/webhook"
          className="flex-1 rounded border border-slate-600 bg-slate-800 px-3 py-2 text-white text-sm placeholder-slate-500 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
        />
        <Button type="submit" loading={submitting} size="sm">
          Add
        </Button>
      </form>
      <ul className="space-y-2">
        {webhooks.length === 0 ? (
          <li className="text-slate-500 text-sm">No webhooks yet.</li>
        ) : (
          webhooks.map((w) => (
            <li key={w.id} className="flex items-center justify-between rounded border border-slate-700 bg-slate-800/50 px-3 py-2 text-sm">
              <span className="text-slate-300 truncate">{w.url}</span>
              <Button variant="ghost" size="sm" onClick={() => handleDelete(w.id)}>
                Remove
              </Button>
            </li>
          ))
        )}
      </ul>
    </>
  );
}
