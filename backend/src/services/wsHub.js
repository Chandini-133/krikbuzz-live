// WebSocket Hub: fan-out every ball to all connected clients within 1s
// Clients send ?matchId=<id>&since=<seq> to get missed balls on reconnect

const WebSocket = require('ws');
const { verifyToken } = require('../middleware/auth');
const { balls } = require('../models/store');

// matchId -> Set<WebSocket>
const rooms = new Map();

function getRoom(matchId) {
  if (!rooms.has(matchId)) rooms.set(matchId, new Set());
  return rooms.get(matchId);
}

function broadcast(matchId, message) {
  const room = getRoom(matchId);
  const payload = JSON.stringify(message);
  for (const ws of room) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(payload);
    }
  }
}

function setupWebSocket(server) {
  const wss = new WebSocket.Server({ server, path: '/ws' });

  wss.on('connection', (ws, req) => {
    const url = new URL(req.url, 'http://localhost');
    const matchId = url.searchParams.get('matchId') || 'demo-match-001';
    const sinceSeq = parseInt(url.searchParams.get('since') || '0', 10);
    const token = url.searchParams.get('token');

    // Optional auth check
    let clientUser = { id: 'anonymous', role: 'fan' };
    if (token) {
      try {
        clientUser = verifyToken(token);
      } catch {
        // allow anonymous read
      }
    }

    ws.matchId = matchId;
    ws.userId = clientUser.id;

    const room = getRoom(matchId);
    room.add(ws);

    console.log(`[WS] Client connected: match=${matchId}, user=${clientUser.id}, since=${sinceSeq}`);

    // Replay missed balls (reconnect replay)
    const matchBalls = balls.get(matchId) || [];
    const missed = matchBalls.filter(b => b.seq > sinceSeq);
    if (missed.length > 0) {
      for (const ball of missed) {
        ws.send(JSON.stringify({ type: 'ball', seq: ball.seq, data: ball }));
      }
    }

    // Send current state on connect
    ws.send(JSON.stringify({ type: 'connected', matchId, userId: clientUser.id }));

    ws.on('close', () => {
      room.delete(ws);
      console.log(`[WS] Client disconnected: match=${matchId}`);
    });

    ws.on('error', (err) => {
      console.error('[WS] Error:', err.message);
      room.delete(ws);
    });

    // Heartbeat
    ws.isAlive = true;
    ws.on('pong', () => { ws.isAlive = true; });
  });

  // Ping all clients every 30s
  setInterval(() => {
    wss.clients.forEach(ws => {
      if (!ws.isAlive) return ws.terminate();
      ws.isAlive = false;
      ws.ping();
    });
  }, 30000);

  console.log('[WS] WebSocket hub ready on /ws');
  return wss;
}

module.exports = { setupWebSocket, broadcast };
