import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getHealthStatus } from '../lib/api.js';

export function Status() {
  const [status, setStatus] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    getHealthStatus()
      .then((data) => setStatus(data))
      .catch((err) => setError(err.message));
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-cyan-500/30 bg-slate-900/80 py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <div>
            <Link to="/" className="text-cyan-400 hover:underline text-sm font-medium">
              ← Dashboard
            </Link>
            <h1 className="text-xl font-bold text-white mt-1">System status</h1>
          </div>
        </div>
      </header>
      <main className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <p className="text-rose-400 mb-4" role="alert">
            {error}
          </p>
        )}
        {status && (
          <div className="rounded-lg border border-slate-700 bg-slate-900/60 p-6">
            <p className="text-slate-400 text-sm mb-1">MetaShift API</p>
            <p className="text-emerald-400 font-medium capitalize">{status.status ?? 'operational'}</p>
            <p className="text-slate-500 text-xs mt-2">Last updated: {status.updated ? new Date(status.updated).toLocaleString() : '—'}</p>
          </div>
        )}
      </main>
    </div>
  );
}
