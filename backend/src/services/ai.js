// AI Service: commentary generation and Ask the Match Q&A
// Uses rule-based commentary (no external API key needed for demo)
// Swap generateCommentary/askMatch with Gemini/OpenRouter calls in production

const COMMENTARY_TEMPLATES = {
  dot: [
    "Tight line and length, {batsman} defends solidly. No run.",
    "{bowler} beats {batsman} outside off, well played by the keeper. Dot ball.",
    "Good delivery from {bowler}, {batsman} unable to score. Dot.",
    "{batsman} plays it safe. Dot ball.",
  ],
  single: [
    "{batsman} nudges it to mid-on and sets off for a quick single.",
    "Pushed to cover by {batsman}, easy single taken.",
    "Fine leg rotation by {batsman} off {bowler}. 1 run.",
    "{batsman} clips it off the pads, one run.",
  ],
  two: [
    "{batsman} drives through covers, they come back for two!",
    "Punched to mid-off and {batsman} runs hard — 2 runs.",
    "Good running between the wickets, 2 added.",
  ],
  three: [
    "Excellent placement by {batsman}! Three runs and the fielder struggles.",
    "{batsman} finds the gap at deep midwicket — 3 runs.",
  ],
  four: [
    "FOUR! {batsman} flicks it through mid-wicket, beautiful timing!",
    "BOUNDARY! {batsman} cracks {bowler} through the covers — that's four!",
    "FOUR! {batsman} pulls hard, the ball races to the fence.",
    "Elegant drive from {batsman}! Four runs, nothing the fielder can do.",
  ],
  six: [
    "SIX! {batsman} launches {bowler} into the stands! Massive!",
    "MAXIMUM! {batsman} picks the length early and muscles it over long-on!",
    "What a hit! {batsman} deposits {bowler} into the second tier! SIX!",
    "SIX! Over the rope at mid-wicket, the crowd is on its feet!",
  ],
  wicket: [
    "WICKET! {bowler} strikes, {batsman} is out! What a delivery!",
    "OUT! {batsman} edges it to the keeper off {bowler}. Big wicket!",
    "GONE! {batsman} holes out at long-on. {bowler} picks up the wicket!",
    "WICKET! Brilliant bowling by {bowler}, {batsman} has to walk back.",
  ],
  wide: [
    "Wide down leg from {bowler}. 1 extra.",
    "{bowler} loses his line, wide called. Extra run.",
  ],
  noball: [
    "No ball! {bowler} overstepped. Free hit coming up.",
    "No ball called, {bowler} had his foot over the crease.",
  ],
};

async function generateCommentary(ballEvent, match) {
  const templates = COMMENTARY_TEMPLATES[ballEvent.type] || COMMENTARY_TEMPLATES.dot;
  const template = templates[Math.floor(Math.random() * templates.length)];
  const batsmen = ['Rohit Sharma', 'Virat Kohli', 'KL Rahul', 'Suryakumar Yadav', 'Hardik Pandya'];
  const bowlers = ['Pat Cummins', 'Mitchell Starc', 'Josh Hazlewood', 'Adam Zampa', 'Glenn Maxwell'];
  const batsman = match.innings === 2
    ? ['David Warner', 'Steve Smith', 'Glenn Maxwell', 'Travis Head', 'Matthew Wade'][Math.floor(Math.random() * 5)]
    : batsmen[Math.floor(Math.random() * batsmen.length)];
  const bowler = bowlers[Math.floor(Math.random() * bowlers.length)];
  return template.replace(/{batsman}/g, batsman).replace(/{bowler}/g, bowler);
}

async function askMatch(question, matchData, ballHistory) {
  // Grounded answers only from actual match data
  const q = question.toLowerCase();
  const { match, recentBalls, topScorers, wicketCount } = matchData;

  if (q.includes('score') || q.includes('run')) {
    return `Current score: ${match.score.runs}/${match.score.wickets} in ${match.score.overs}.${match.score.balls} overs. Run rate: ${match.run_rate}.`;
  }
  if (q.includes('wicket')) {
    return `${match.score.wickets} wickets have fallen so far in this innings.`;
  }
  if (q.includes('over')) {
    return `The match is in over ${match.score.overs + 1}, ball ${match.score.balls}. ${20 - match.score.overs} overs remain.`;
  }
  if (q.includes('run rate') || q.includes('runrate')) {
    return `Current run rate is ${match.run_rate} runs per over.`;
  }
  if (q.includes('top scorer') || q.includes('highest scorer') || q.includes('most run')) {
    if (topScorers && topScorers.length > 0) {
      return `Top scorer this match: ${topScorers[0].name} with ${topScorers[0].runs} runs.`;
    }
    return `Top scorer data is being calculated from live deliveries.`;
  }
  if (q.includes('last ball') || q.includes('recent')) {
    if (recentBalls && recentBalls.length > 0) {
      const last = recentBalls[recentBalls.length - 1];
      return `Last ball: ${last.commentary}`;
    }
    return `No balls bowled yet.`;
  }
  if (q.includes('six') || q.includes('boundary')) {
    const sixes = ballHistory.filter(b => b.type === 'six').length;
    const fours = ballHistory.filter(b => b.type === 'four').length;
    return `${sixes} sixes and ${fours} fours have been hit in this match so far.`;
  }
  if (q.includes('target')) {
    if (match.target) {
      return `The target is ${match.target} runs. ${match.score.runs} scored, ${match.target - match.score.runs} needed.`;
    }
    return `No target set yet — first innings is in progress.`;
  }
  if (q.includes('innings')) {
    return `Currently in innings ${match.innings}. ${match.batting_team} are batting, ${match.bowling_team} are bowling.`;
  }
  if (q.includes('predict') || q.includes('will')) {
    return `I can only answer questions based on actual match data, not predictions about the future.`;
  }

  return `I can answer questions about the current score, wickets, run rate, boundaries, overs, and recent deliveries. Try asking "What is the current score?" or "How many sixes have been hit?"`;
}

module.exports = { generateCommentary, askMatch };
