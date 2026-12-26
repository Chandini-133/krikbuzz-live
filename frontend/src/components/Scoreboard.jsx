import React from 'react';

export default function Scoreboard({ match, connected, lastBall }) {
  if (!match) {
    return (
      <div className="scoreboard scoreboard--loading">
        <div className="loading-pulse">Loading match data...</div>
      </div>
    );
  }

  const { score, batting_team, bowling_team, run_rate, innings, target } = match;

  function getBallColor(type) {
    if (type === 'wicket') return '#ff4757';
    if (type === 'six') return '#ffd700';
    if (type === 'four') return '#00d4aa';
    if (type === 'wide' || type === 'noball') return '#ff6b35';
    if (type === 'dot') return '#555577';
    return '#8888aa';
  }

  return (
    <div className="scoreboard">
      <style>{`
        .scoreboard {
          background-image: url('/ind-aus-bg.svg');
          background-size: cover;
          background-position: center center;
          background-repeat: no-repeat;
          border: 1px solid rgba(255,215,0,0.35);
          border-radius: 16px;
          padding: 24px;
          position: relative;
          overflow: hidden;
          box-shadow: 0 8px 32px rgba(0,212,170,0.1);
          position: relative;
          overflow: hidden;
        }
        .scoreboard::before {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(
            135deg,
            rgba(5,10,40,0.72) 0%,
            rgba(5,15,30,0.68) 50%,
            rgba(5,20,10,0.72) 100%
          );
          border-radius: 16px;
          z-index: 0;
        }
        .scoreboard > * { position: relative; z-index: 1; }
        /* Gold top accent stripe */
        .scoreboard::after {
          content: '';
          position: absolute;
          top: 0; left: 0; right: 0;
          height: 3px;
          background: linear-gradient(90deg, #ff9933, #ffffff, #138808, #ffd700, #22cc44, #ffd700);
          border-radius: 16px 16px 0 0;
          z-index: 2;
        }
        .scoreboard {
          box-shadow: 0 0 32px rgba(255,215,0,0.18), 0 8px 32px rgba(0,0,0,0.5);
        }
        .sb-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
        }
        .sb-match-name {
          font-size: 0.85rem;
          color: #8888aa;
          text-transform: uppercase;
          letter-spacing: 1px;
        }
        .sb-live-badge {
          display: flex;
          align-items: center;
          gap: 6px;
          background: rgba(255,71,87,0.15);
          border: 1px solid #ff4757;
          border-radius: 20px;
          padding: 4px 12px;
          font-size: 0.75rem;
          font-weight: 700;
          color: #ff4757;
          text-transform: uppercase;
        }
        .sb-live-dot {
          width: 7px; height: 7px;
          background: #ff4757;
          border-radius: 50%;
          animation: pulse 1s infinite;
        }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.3} }
        .sb-score-row {
          display: flex;
          align-items: baseline;
          gap: 12px;
          margin: 12px 0;
        }
        .sb-score {
          font-size: 3.5rem;
          font-weight: 800;
          color: #fff;
          line-height: 1;
        }
        .sb-overs {
          font-size: 1.1rem;
          color: #8888aa;
        }
        .sb-teams {
          display: flex;
          justify-content: space-between;
          margin: 12px 0;
        }
        .sb-team {
          font-size: 0.95rem;
          color: #c0c0d0;
        }
        .sb-batting { color: #00d4aa; font-weight: 700; }
        .sb-stats {
          display: flex;
          gap: 24px;
          margin-top: 12px;
          flex-wrap: wrap;
        }
        .sb-stat {
          text-align: center;
        }
        .sb-stat-value {
          font-size: 1.3rem;
          font-weight: 700;
          color: #ffd700;
        }
        .sb-stat-label {
          font-size: 0.72rem;
          color: #8888aa;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        .sb-last-ball {
          margin-top: 16px;
          padding: 10px 14px;
          background: rgba(0,0,0,0.3);
          border-radius: 8px;
          font-size: 0.9rem;
          border-left: 3px solid;
        }
        .sb-innings-badge {
          font-size: 0.75rem;
          color: #8888aa;
          margin-bottom: 4px;
        }
        .sb-target {
          font-size: 0.85rem;
          color: #ff6b35;
          font-weight: 600;
          margin-top: 8px;
        }
        .ws-dot {
          width: 8px; height: 8px;
          border-radius: 50%;
          display: inline-block;
          margin-right: 6px;
        }
        .ws-connected { background: #2ed573; box-shadow: 0 0 6px #2ed573; }
        .ws-disconnected { background: #ff4757; }
        .ws-status { font-size: 0.72rem; color: #8888aa; display:flex; align-items:center; }
      `}</style>

      <div className="sb-header">
        <div>
          <div className="sb-match-name">{match.name}</div>
          <div className="ws-status" style={{marginTop:'4px'}}>
            <span className={`ws-dot ${connected ? 'ws-connected' : 'ws-disconnected'}`}></span>
            {connected ? 'Live' : 'Reconnecting...'}
          </div>
        </div>
        <div className="sb-live-badge">
          <div className="sb-live-dot"></div>
          LIVE
        </div>
      </div>

      <div className="sb-innings-badge">Innings {innings}</div>

      <div className="sb-score-row">
        <div className="sb-score">{score.runs}/{score.wickets}</div>
        <div className="sb-overs">({score.overs}.{score.balls} ov)</div>
      </div>

      <div className="sb-teams">
        <span className="sb-batting">🏏 {batting_team} (bat)</span>
        <span className="sb-team">⚾ {bowling_team} (bowl)</span>
      </div>

      {target && (
        <div className="sb-target">
          🎯 Target: {target} | Need {target - score.runs} off {(20 - score.overs) * 6 - score.balls} balls
        </div>
      )}

      <div className="sb-stats">
        <div className="sb-stat">
          <div className="sb-stat-value">{run_rate}</div>
          <div className="sb-stat-label">Run Rate</div>
        </div>
        <div className="sb-stat">
          <div className="sb-stat-value">{20 - score.overs}</div>
          <div className="sb-stat-label">Overs Left</div>
        </div>
        <div className="sb-stat">
          <div className="sb-stat-value">{10 - score.wickets}</div>
          <div className="sb-stat-label">Wickets Left</div>
        </div>
      </div>

      {lastBall && (
        <div
          className="sb-last-ball"
          style={{ borderColor: getBallColor(lastBall.type), color: getBallColor(lastBall.type) }}
        >
          <strong>Last ball:</strong> {lastBall.commentary}
        </div>
      )}
    </div>
  );
}
