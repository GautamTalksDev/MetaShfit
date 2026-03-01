/**
 * MetaShift frontend – WebSocket client with event subscription.
 * Connects to backend /ws and exposes subscribe() for live events.
 */

function getWsUrl() {
  const backendUrl = import.meta.env.VITE_BACKEND_URL ?? '';
  if (backendUrl) {
    const u = new URL(backendUrl);
    u.protocol = u.protocol === 'https:' ? 'wss:' : 'ws:';
    u.pathname = '/ws';
    return u.toString();
  }
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}/ws`;
}

let ws = null;
let reconnectTimer = null;
const RECONNECT_MS = 3000;
const subscribers = new Set();

function connect() {
  if (ws?.readyState === WebSocket.OPEN) return;
  const url = getWsUrl();
  ws = new WebSocket(url);
  ws.onopen = () => {
    if (reconnectTimer) clearTimeout(reconnectTimer);
    reconnectTimer = null;
  };
  ws.onmessage = (ev) => {
    try {
      const event = JSON.parse(ev.data);
      subscribers.forEach((cb) => {
        try {
          cb(event);
        } catch (e) {
          console.error('[ws] subscriber error:', e);
        }
      });
    } catch (e) {
      console.error('[ws] parse error:', e);
    }
  };
  ws.onclose = () => {
    ws = null;
    if (!reconnectTimer) reconnectTimer = setTimeout(connect, RECONNECT_MS);
  };
  ws.onerror = () => {};
}

/**
 * Subscribe to live WebSocket events. Returns unsubscribe function.
 * @param {(event: object) => void} callback
 * @returns {() => void}
 */
export function subscribe(callback) {
  subscribers.add(callback);
  connect();
  return () => subscribers.delete(callback);
}

/**
 * Get current connection state: 'connecting' | 'open' | 'closed'
 */
export function getState() {
  if (!ws) return 'closed';
  if (ws.readyState === WebSocket.CONNECTING) return 'connecting';
  if (ws.readyState === WebSocket.OPEN) return 'open';
  return 'closed';
}
