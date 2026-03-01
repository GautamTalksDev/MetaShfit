import React from 'react';
import { Button } from './ui/index.js';

const ONBOARDING_KEY = 'metashift_onboarding_done';
const STEPS = [
  { id: 'start', label: 'Start demo', done: false },
  { id: 'systems', label: 'See systems', done: false },
  { id: 'conflict', label: 'See conflict', done: false },
  { id: 'resolution', label: 'See resolution', done: false },
];

export function FirstRunOnboarding({
  demoRunning,
  systemsCount,
  conflictCount,
  resolutionCount,
  onStartDemo,
  onDismiss,
}) {
  const dismissed = typeof window !== 'undefined' && localStorage.getItem(ONBOARDING_KEY);
  const [closed, setClosed] = React.useState(dismissed);

  const dismiss = () => {
    if (typeof window !== 'undefined') localStorage.setItem(ONBOARDING_KEY, '1');
    setClosed(true);
    onDismiss?.();
  };

  const stepsWithProgress = STEPS.map((s, i) => {
    let done = false;
    if (s.id === 'start') done = demoRunning;
    if (s.id === 'systems') done = systemsCount > 0;
    if (s.id === 'conflict') done = conflictCount > 0 || resolutionCount > 0;
    if (s.id === 'resolution') done = resolutionCount > 0;
    return { ...s, done };
  });

  if (closed) return null;

  return (
    <section
      className="rounded-xl border border-cyan-500/30 bg-slate-900/80 p-6 mb-6"
      aria-label="Get started with MetaShift"
    >
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-white font-sans mb-1">
            See what needs attention and what was done about it
          </h2>
          <p className="text-slate-400 text-sm font-sans mb-4 max-w-xl">
            Run the demo to populate the Overview, then explore Systems, Incidents, and Replay to see how MetaShift detects, resolves, and verifies conflicts across your estate.
          </p>
          <ul className="flex flex-wrap gap-2 mb-4" aria-label="Getting started steps">
            {stepsWithProgress.map((step, i) => (
              <li
                key={step.id}
                className={`inline-flex items-center gap-1.5 text-xs font-sans px-2 py-1 rounded ${
                  step.done
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                    : 'bg-slate-700/50 text-slate-400 border border-slate-600'
                }`}
              >
                {step.done ? (
                  <span aria-hidden>✓</span>
                ) : (
                  <span className="font-mono text-slate-500">{i + 1}</span>
                )}
                {step.label}
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="primary"
              size="md"
              onClick={onStartDemo}
              disabled={demoRunning}
            >
              {demoRunning ? 'Demo running…' : 'Start demo'}
            </Button>
            <button
              type="button"
              onClick={dismiss}
              className="text-slate-500 hover:text-slate-300 text-sm font-sans focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/50 rounded"
            >
              Dismiss
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
