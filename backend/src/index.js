const express = require('express');
const http = require('http');
const cors = require('cors');
const { setupWebSocket } = require('./services/wsHub');
const { startSimulator } = require('./services/simulator');
const authRoutes = require('./routes/auth');
const matchRoutes = require('./routes/matches');

const app = express();
const server = http.createServer(app);

// Middleware
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173,http://localhost:3000,http://localhost:4173')
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error('Origin not allowed by CORS'));
  },
  credentials: true,
}));
app.use(express.json());

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/matches', matchRoutes);

// Setup WebSocket hub
setupWebSocket(server);

// Start ball simulator
startSimulator();

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  console.log(`\n🏏 Krikbuzz Live Backend running on http://localhost:${PORT}`);
  console.log(`📡 WebSocket hub on ws://localhost:${PORT}/ws`);
  console.log(`💚 Health: http://localhost:${PORT}/api/health\n`);
});

module.exports = { app, server };
