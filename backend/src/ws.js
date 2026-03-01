/**
 * MetaShift backend – WebSocket server: track connections, broadcast events.
 */

import { WebSocketServer } from 'ws';

const clients = new Set();
let wss = null;

/**
 * Attach WebSocket server to the HTTP server and track connections.
 * @param {import('http').Server} server
 * @param {string} [path='/ws']
 */
export function attach(server, path = '/ws') {
  if (wss) return;
  wss = new WebSocketServer({ server, path });
  wss.on('connection', (ws) => {
    clients.add(ws);
    ws.on('close', () => clients.delete(ws));
    ws.on('error', () => clients.delete(ws));
  });
}

/**
 * Broadcast an event to all connected clients (JSON stringified).
 * @param {object} event
 */
export function broadcast(event) {
  if (clients.size === 0) return;
  const msg = JSON.stringify(event);
  clients.forEach((ws) => {
    if (ws.readyState === 1) ws.send(msg);
  });
}
