// Ball-by-ball simulator: drives an always-live demo match
// Emits one ball every 3 seconds, loops forever

const { matches, balls, DEMO_MATCH_ID } = require('../models/store');
const { generateCommentary } = require('./ai');
const { broadcast } = require('./wsHub');

const BALL_TYPES = [
  { type: 'dot', runs: 0, weight: 20 },
  { type: 'single', runs: 1, weight: 25 },
  { type: 'two', runs: 2, weight: 15 },
  { type: 'three', runs: 3, weight: 5 },
  { type: 'four', runs: 4, weight: 15 },
  { type: 'six', runs: 6, weight: 8 },
  { type: 'wicket', runs: 0, weight: 7 },
  { type: 'wide', runs: 1, weight: 3, extra: true },
  { type: 'noball', runs: 1, weight: 2, extra: true },
];

function weightedRandom(items) {
  const total = items.reduce((s, i) => s + i.weight, 0);
  let r = Math.random() * total;
  for (const item of items) {
    r -= item.weight;
    if (r <= 0) return item;
  }
  return items[items.length - 1];
}

let seq = 0;

function resetMatch(matchId) {
  const match = matches.get(matchId);
  if (!match) return;
  match.score = { runs: 0, wickets: 0, overs: 0, balls: 0 };
  match.run_rate = 0;
  match.innings = match.innings === 1 ? 2 : 1;
  match.batting_team = match.innings === 1 ? 'India' : 'Australia';
  match.bowling_team = match.innings === 1 ? 'Australia' : 'India';
  balls.set(matchId, []);
}

async function simulateBall(matchId) {
  const match = matches.get(matchId);
  if (!match) return;

  const ballEvent = weightedRandom(BALL_TYPES);
  const matchBalls = balls.get(matchId) || [];
  seq++;

  // Update score
  const isLegal = !ballEvent.extra;
  if (ballEvent.type === 'wicket') {
    match.score.wickets++;
  }
  match.score.runs += ballEvent.runs;

  if (isLegal) {
    match.score.balls++;
    if (match.score.balls >= 6) {
      match.score.overs++;
      match.score.balls = 0;
    }
  }

  const totalBalls = match.score.overs * 6 + match.score.balls;
  match.run_rate = totalBalls > 0 ? parseFloat((match.score.runs / (totalBalls / 6)).toFixed(2)) : 0;

  // Check innings end (20 overs or 10 wickets)
  if (match.score.overs >= 20 || match.score.wickets >= 10) {
    // Build innings summary before resetting
    const inningsBalls = [...(balls.get(matchId) || [])];
    const inningsSummary = buildInningsSummary(match, inningsBalls);

    // Broadcast innings-summary event to all connected fans (G2)
    broadcast(matchId, {
      type: 'innings_summary',
      data: inningsSummary,
    });
    console.log(`[Simulator] Innings ${match.innings} ended. Summary broadcast.`);

    if (match.innings === 1) {
      // Start second innings
      const target = match.score.runs + 1;
      match.target = target;
      inningsSummary.target = target;
      resetMatch(matchId);
      match.innings = 2;
      return;
    } else {
      // Match over - loop back
      resetMatch(matchId);
      match.innings = 1;
      return;
    }
  }

  // Generate AI commentary
  const commentary = await generateCommentary(ballEvent, match);

  const ball = {
    seq,
    match_id: matchId,
    innings: match.innings,
    over: match.score.overs,
    ball_in_over: match.score.balls === 0 ? 6 : match.score.balls,
    type: ballEvent.type,
    runs: ballEvent.runs,
    extra: ballEvent.extra || false,
    batsman: getBatsman(match),
    bowler: getBowler(match),
    score_after: { ...match.score },
    commentary,
    timestamp: new Date().toISOString(),
  };

  matchBalls.push(ball);
  balls.set(matchId, matchBalls);

  // Broadcast to all WebSocket clients
  broadcast(matchId, { type: 'ball', seq, data: ball });
}

const BATSMEN = ['Rohit Sharma', 'Virat Kohli', 'KL Rahul', 'Suryakumar Yadav', 'Hardik Pandya'];
const BOWLERS = ['Pat Cummins', 'Mitchell Starc', 'Josh Hazlewood', 'Adam Zampa', 'Glenn Maxwell'];
let batsmanIdx = 0;
let bowlerIdx = 0;

function getBatsman(match) {
  if (match.innings === 2) {
    return ['David Warner', 'Steve Smith', 'Glenn Maxwell', 'Travis Head', 'Matthew Wade'][batsmanIdx % 5];
  }
  return BATSMEN[batsmanIdx % BATSMEN.length];
}

function getBowler(match) {
  if (match.innings === 2) {
    return BOWLERS[bowlerIdx % BOWLERS.length];
  }
  return BOWLERS[bowlerIdx % BOWLERS.length];
}

// Build a rich innings summary object for the G2 highlights modal
function buildInningsSummary(match, inningsBalls) {
  // Over-by-over stats
  const overMap = new Map();
  for (const b of inningsBalls) {
    if (b.extra) continue;
    if (!overMap.has(b.over)) overMap.set(b.over, { over: b.over, runs: 0, wickets: 0 });
    const o = overMap.get(b.over);
    o.runs += b.runs;
    if (b.type === 'wicket') o.wickets++;
  }
  const overStats = Array.from(overMap.values()).sort((a, b) => a.over - b.over);

  return {
    match: {
      innings: match.innings,
      batting_team: match.batting_team,
      bowling_team: match.bowling_team,
      score: { ...match.score },
      run_rate: match.run_rate,
      target: match.target,
    },
    balls: inningsBalls,
    overStats,
    timestamp: new Date().toISOString(),
  };
}

function startSimulator() {
  console.log('[Simulator] Starting ball-by-ball simulation for match:', DEMO_MATCH_ID);
  setInterval(async () => {
    try {
      await simulateBall(DEMO_MATCH_ID);
    } catch (err) {
      console.error('[Simulator] Error:', err.message);
    }
  }, 3000);
}

module.exports = { startSimulator };
