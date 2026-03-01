import { useState, useEffect, useMemo } from 'react';
import { subscribe } from '../lib/ws.js';

const MAX_EVENTS = 20;
const MAX_LIFECYCLE = 25;

const LIFECYCLE_TYPES = new Set([
  'telemetry_ingested',
  'conflict_detected',
  'resolution_proposed',
  'tool_executed',
  'conflict_resolved',
  'resolution_verified',
  'agent_event',
]);

/**
 * WebSocket live events + lifecycle events for Autonomy Timeline.
 */
export function useEvents() {
  const [events, setEvents] = useState([]);
  const [lifecycleEvents, setLifecycleEvents] = useState([]);

  useEffect(() => {
    const unsub = subscribe((event) => {
      setEvents((prev) => [event, ...prev].slice(0, MAX_EVENTS));
      if (LIFECYCLE_TYPES.has(event.type)) {
        setLifecycleEvents((prev) =>
          [
            {
              ...event,
              _key: `${event.type}-${event.timestamp ?? Date.now()}-${Math.random().toString(36).slice(2)}`,
            },
            ...prev,
          ].slice(0, MAX_LIFECYCLE)
        );
      }
    });
    return unsub;
  }, []);

  return useMemo(
    () => ({
      events,
      lifecycleEvents,
      maxEvents: MAX_EVENTS,
      maxLifecycle: MAX_LIFECYCLE,
      lifecycleTypes: LIFECYCLE_TYPES,
    }),
    [events, lifecycleEvents]
  );
}
