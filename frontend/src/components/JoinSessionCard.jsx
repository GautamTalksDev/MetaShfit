import React from 'react';
import { Panel, Button } from './ui/index.js';

export function JoinSessionCard({
  sessionActive,
  sessionLoading,
  sessionError,
  onSessionToggle,
}) {
  return (
    <Panel
      title="Advanced: Realtime session"
      titleClassName="text-slate-500 text-xs"
      className="mb-6"
    >
      <div className="p-4 space-y-3">
        <p className="text-slate-500 text-sm font-sans">
          Optional. Use when an external MetaShift agent is running and you want to enable realtime input (e.g. StreamCall). Camera and microphone are not used unless you start a session. Disabled by default.
        </p>
        {sessionError && (
          <p className="text-amber-400 text-sm" role="alert">
            {sessionError}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="primary"
            size="md"
            loading={sessionLoading}
            onClick={onSessionToggle}
          >
            {sessionActive ? 'Stop Realtime Session' : 'Start Realtime Session (Opt-in)'}
          </Button>
          {sessionActive && (
            <span className="text-emerald-400 text-sm font-medium" role="status">
              Realtime session active
            </span>
          )}
        </div>
      </div>
    </Panel>
  );
}
