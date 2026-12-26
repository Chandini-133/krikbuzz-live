const express = require('express');
const { matches, balls, predictions, chatMessages } = require('../models/store');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');
const { askMatch } = require('../services/ai');
const rateLimit = require('express-rate-limit');

const router = express.Router();

// Chat rate limiter: 5 messages per 10 seconds
const chatLimiter = rateLimit({
  windowMs: 10 * 1000,
  max: 5,
  keyGenerator: (req) => req.user?.id || req.ip,
  message: { error: 'Rate limit: max 5 messages per 10 seconds' },
  standardHeaders: true,
  legacyHeaders: false,
});

// GET /api/matches
router.get('/', (req, res) => {
  const matchList = Array.from(matches.values());
  res.json(matchList);
});

// GET /api/matches/:id
router.get('/:id', (req, res) => {
  const match = matches.get(req.params.id);
  if (!match) return res.status(404).json({ error: 'Match not found' });
  res.json(match);
});

// GET /api/matches/:id/balls?since=<seq>
router.get('/:id/balls', (req, res) => {
  const matchBalls = balls.get(req.params.id) || [];
  const since = parseInt(req.query.since || '0', 10);
  const result = since > 0 ? matchBalls.filter(b => b.seq > since) : matchBalls;
  res.json({ balls: result });
});

// GET /api/matches/:id/leaderboard
router.get('/:id/leaderboard', (req, res) => {
  const matchPreds = predictions.get(req.params.id) || new Map();
  const scoreMap = new Map();

  for (const [key, pred] of matchPreds) {
    const uid = pred.userId;
    const userName = pred.userName;
    if (!scoreMap.has(uid)) {
      scoreMap.set(uid, { userId: uid, userName, points: 0, correct: 0, total: 0 });
    }
    const entry = scoreMap.get(uid);
    entry.total++;
    if (pred.scored) {
      entry.points += pred.points || 0;
      entry.correct++;
    }
  }

  const leaderboard = Array.from(scoreMap.values())
    .sort((a, b) => b.points - a.points)
    .slice(0, 20);

  res.json(leaderboard);
});

// POST /api/matches/:id/predictions — M4: predict bucket for next over
router.post('/:id/predictions', authMiddleware, (req, res) => {
  const { innings, over, bucket } = req.body;
  // bucket: '0-5' | '6-10' | '11+'
  const validBuckets = ['0-5', '6-10', '11+'];
  if (!validBuckets.includes(bucket)) {
    return res.status(422).json({ error: 'Invalid bucket. Use 0-5, 6-10, or 11+' });
  }
  if (innings == null || over == null) {
    return res.status(422).json({ error: 'innings and over are required' });
  }

  const match = matches.get(req.params.id);
  if (!match) return res.status(404).json({ error: 'Match not found' });

  // Lock when over has started
  if (match.score.overs > over || (match.score.overs === over && match.score.balls > 0)) {
    return res.status(422).json({ error: 'Over already started, predictions locked' });
  }

  const matchPreds = predictions.get(req.params.id) || new Map();
  const predKey = `${req.user.id}_${innings}_${over}`;

  if (matchPreds.has(predKey)) {
    return res.status(422).json({ error: 'You already predicted for this over' });
  }

  matchPreds.set(predKey, {
    userId: req.user.id,
    userName: req.user.email,
    innings,
    over,
    bucket,
    scored: false,
    points: 0,
    created_at: new Date().toISOString(),
  });

  predictions.set(req.params.id, matchPreds);
  res.json({ message: 'Prediction recorded', predKey, bucket });
});

// POST /api/matches/:id/chat
router.post('/:id/chat', authMiddleware, chatLimiter, async (req, res) => {
  const { text } = req.body;
  if (!text || text.trim().length === 0) {
    return res.status(400).json({ error: 'text is required' });
  }
  if (text.length > 500) {
    return res.status(400).json({ error: 'Message too long (max 500 chars)' });
  }

  // Basic AI moderation: block abusive keywords
  const blocked = ['spam', 'abuse', 'hate', 'kill', 'die', 'idiot', 'stupid'];
  const lower = text.toLowerCase();
  if (blocked.some(w => lower.includes(w))) {
    return res.status(422).json({ error: 'Message blocked by moderation (HTTP 422)' });
  }

  const matchChats = chatMessages.get(req.params.id) || [];
  const msg = {
    id: Date.now().toString(),
    userId: req.user.id,
    userName: req.user.email,
    text: text.trim(),
    timestamp: new Date().toISOString(),
  };
  matchChats.push(msg);
  if (matchChats.length > 500) matchChats.splice(0, matchChats.length - 500); // keep last 500
  chatMessages.set(req.params.id, matchChats);

  // Broadcast chat message via WebSocket
  const { broadcast } = require('../services/wsHub');
  broadcast(req.params.id, { type: 'chat', data: msg });

  res.json(msg);
});

// GET /api/matches/:id/chat
router.get('/:id/chat', (req, res) => {
  const matchChats = chatMessages.get(req.params.id) || [];
  res.json(matchChats.slice(-100));
});

// POST /api/matches/:id/ask — Ask the Match AI
router.post('/:id/ask', authMiddleware, async (req, res) => {
  const { question } = req.body;
  if (!question) return res.status(400).json({ error: 'question is required' });

  const match = matches.get(req.params.id);
  if (!match) return res.status(404).json({ error: 'Match not found' });

  const matchBalls = balls.get(req.params.id) || [];
  const recentBalls = matchBalls.slice(-5);

  // Build top scorers from ball data
  const scorerMap = new Map();
  for (const ball of matchBalls) {
    if (ball.batsman) {
      if (!scorerMap.has(ball.batsman)) scorerMap.set(ball.batsman, { name: ball.batsman, runs: 0 });
      scorerMap.get(ball.batsman).runs += ball.runs;
    }
  }
  const topScorers = Array.from(scorerMap.values()).sort((a, b) => b.runs - a.runs);

  const matchData = { match, recentBalls, topScorers };
  const answer = await askMatch(question, matchData, matchBalls);

  res.json({ answer });
});

// POST /api/matches/:id/simulate — admin only, manual trigger
router.post('/:id/simulate', adminMiddleware, (req, res) => {
  res.json({ message: 'Simulator is running automatically every 3 seconds. No manual trigger needed.' });
});

module.exports = router;
