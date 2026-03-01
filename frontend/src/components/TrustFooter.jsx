import React from 'react';
import { Link } from 'react-router-dom';

const SUMMARY = (
  <>
    <strong>What we store:</strong> Telemetry only (health metrics, event types, conflicts, topology). No user content, screen data, camera/mic, or PII.
    <br />
    <strong>What we don’t:</strong> No PII, no screen captures, no credentials in app data. Realtime session is opt-in; camera/mic only if an external agent uses them.
  </>
);

export function TrustFooter() {
  const [open, setOpen] = React.useState(false);

  return (
    <footer className="mt-12 py-6 border-t border-slate-700/60 text-center text-slate-500 text-xs font-sans">
      <div className="flex flex-wrap items-center justify-center gap-4 mb-2">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="text-cyan-400/80 hover:text-cyan-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/50 rounded"
        >
          Trust & privacy
        </button>
        <Link to="/status" className="text-cyan-400/80 hover:text-cyan-400">
          System status
        </Link>
        <a href="mailto:support@metashift.example.com" className="text-cyan-400/80 hover:text-cyan-400">
          Help & contact
        </a>
      </div>
      {open && (
        <div className="mt-3 max-w-xl mx-auto text-left px-4 py-2 rounded-lg bg-slate-800/60 text-slate-400">
          {SUMMARY}
        </div>
      )}
    </footer>
  );
}
