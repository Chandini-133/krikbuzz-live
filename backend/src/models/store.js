// In-memory store (replace with Postgres/MongoDB in production)

const users = new Map(); // id -> user
const usersByEmail = new Map(); // email -> user

const matches = new Map(); // id -> match
const balls = new Map(); // matchId -> [ball, ...]
const predictions = new Map(); // matchId -> Map(userId_over -> prediction)
const chatMessages = new Map(); // matchId -> [message, ...]

// Default demo match
const DEMO_MATCH_ID = 'demo-match-001';

function initDemoMatch() {
  if (!matches.has(DEMO_MATCH_ID)) {
    matches.set(DEMO_MATCH_ID, {
      id: DEMO_MATCH_ID,
      name: 'India vs Australia - T20 Live',
      status: 'live',
      innings: 1,
      batting_team: 'India',
      bowling_team: 'Australia',
      score: { runs: 0, wickets: 0, overs: 0, balls: 0 },
      run_rate: 0,
      created_at: new Date().toISOString(),
    });
    balls.set(DEMO_MATCH_ID, []);
    predictions.set(DEMO_MATCH_ID, new Map());
    chatMessages.set(DEMO_MATCH_ID, []);
  }
}

initDemoMatch();

module.exports = {
  users,
  usersByEmail,
  matches,
  balls,
  predictions,
  chatMessages,
  DEMO_MATCH_ID,
};
