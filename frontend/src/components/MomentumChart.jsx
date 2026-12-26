import React, { useMemo } from 'react';

// Compute over-by-over run totals and wickets from ball array
function computeOverStats(balls) {
  const overMap = new Map();
  for (const ball of balls) {
    if (ball.extra) continue; // skip wides/noballs for over grouping
    const key = ball.over;
    if (!overMap.has(key)) overMap.set(key, { over: key, runs: 0, wickets: 0 });
    const o = overMap.get(key);
    o.runs += ball.runs;
    if (ball.type === 'wicket') o.wickets++;
  }
  return Array.from(overMap.values()).sort((a, b) => a.over - b.over);
}

// Simple win probability model based on run rate vs required rate
function computeWinProb(overStats, match) {
  if (!match) return [];
  const probs = [];
  let cumRuns = 0;
  let cumWickets = 0;

  for (let i = 0; i < overStats.length; i++) {
    const o = overStats[i];
    cumRuns += o.runs;
    cumWickets += o.wickets;
    const oversPlayed = i + 1;
    const oversLeft = 20 - oversPlayed;
    const currentRR = cumRuns / oversPlayed;

    let prob = 0.5;

    if (match.innings === 1) {
      // First innings: projected score vs average T20 score ~160
      const projected = currentRR * 20;
      const target = 160;
      const runsAhead = projected - target;
      prob = 0.5 + Math.tanh(runsAhead / 40) * 0.45;
    } else if (match.target) {
      // Second innings: required rate vs current rate
      const runsNeeded = match.target - cumRuns;
      const reqRate = oversLeft > 0 ? runsNeeded / oversLeft : 999;
      const diff = currentRR - reqRate;
      const wicketPenalty = cumWickets * 0.04;
      prob = 0.5 + Math.tanh(diff / 3) * 0.45 - wicketPenalty;
    }

    prob = Math.max(0.03, Math.min(0.97, prob));
    probs.push({ over: o.over, prob });
  }
  return probs;
}

// SVG dimensions
const W = 100; // viewBox width (percentage-based)
const H = 100;
const PAD = { top: 10, right: 6, bottom: 18, left: 14 };
const CHART_W = W - PAD.left - PAD.right;
const CHART_H = H - PAD.top - PAD.bottom;

export default function MomentumChart({ balls, match }) {
  const overStats = useMemo(() => computeOverStats(balls || []), [balls]);
  const winProbs = useMemo(() => computeWinProb(overStats, match), [overStats, match]);

  const maxRuns = useMemo(() => {
    const m = Math.max(...overStats.map(o => o.runs), 1);
    return Math.ceil(m / 5) * 5;
  }, [overStats]);

  const totalOvers = 20;
  const barW = CHART_W / totalOvers;

  // Convert probability to Y coordinate
  function probToY(prob) {
    return PAD.top + CHART_H * (1 - prob);
  }

  // Build win-probability polyline points
  const probPoints = winProbs.map(p => {
    const x = PAD.left + (p.over + 0.5) * barW;
    const y = probToY(p.prob);
    return `${x},${y}`;
  }).join(' ');

  // Smooth bezier path for probability line
  function buildPath(points) {
    if (points.length < 2) return '';
    let d = `M ${points[0].x},${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1];
      const curr = points[i];
      const cpx = (prev.x + curr.x) / 2;
      d += ` C ${cpx},${prev.y} ${cpx},${curr.y} ${curr.x},${curr.y}`;
    }
    return d;
  }

  const probPathPoints = winProbs.map(p => ({
    x: PAD.left + (p.over + 0.5) * barW,
    y: probToY(p.prob),
  }));

  const smoothPath = buildPath(probPathPoints);

  // Last probability value for the live badge
  const latestProb = winProbs.length > 0 ? winProbs[winProbs.length - 1].prob : null;
  const battingTeam = match?.batting_team || 'Team';
  const winPct = latestProb !== null ? Math.round(latestProb * 100) : null;

  // Color for a bar based on runs scored
  function barColor(runs) {
    if (runs >= 15) return '#ffd700';
    if (runs >= 10) return '#00d4aa';
    if (runs >= 6) return '#3742fa';
    return '#2a3f6f';
  }

  // Y-axis run labels
  const yLabels = [0, Math.round(maxRuns / 2), maxRuns];

  return (
    <div style={{
      background: 'var(--card)',
      borderRadius: 'var(--radius)',
      border: '1px solid var(--border)',
      overflow: 'hidden',
    }}>
      <style>{`
        .mc-header {
          padding: 13px 18px 10px;
          background: rgba(0,0,0,0.25);
          border-bottom: 1px solid var(--border);
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 8px;
        }
        .mc-title {
          font-weight: 700;
          font-size: 0.95rem;
          display: flex;
          align-items: center;
          gap: 7px;
        }
        .mc-badge {
          font-size: 0.65rem;
          padding: 2px 7px;
          border-radius: 10px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        .mc-win-row {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }
        .mc-win-team {
          font-size: 0.8rem;
          color: var(--muted);
        }
        .mc-win-pct {
          font-size: 1.3rem;
          font-weight: 800;
          line-height: 1;
        }
        .mc-win-label {
          font-size: 0.65rem;
          color: var(--muted);
          text-transform: uppercase;
          letter-spacing: 0.5px;
          margin-top: 1px;
        }
        .mc-legend {
          display: flex;
          gap: 14px;
          padding: 6px 18px 0;
          flex-wrap: wrap;
        }
        .mc-leg-item {
          display: flex;
          align-items: center;
          gap: 5px;
          font-size: 0.72rem;
          color: var(--muted);
        }
        .mc-leg-swatch {
          width: 12px; height: 10px;
          border-radius: 2px;
        }
        .mc-leg-line {
          width: 18px; height: 2px;
          border-radius: 1px;
        }
        .mc-svg-wrap {
          padding: 4px 12px 12px;
        }
        .mc-empty {
          padding: 32px;
          text-align: center;
          color: var(--muted);
          font-size: 0.85rem;
        }
        .mc-over-label {
          font-size: 2.8px;
          fill: #666688;
        }
        .mc-y-label {
          font-size: 3px;
          fill: #666688;
        }
        .mc-axis-label {
          font-size: 3.5px;
          fill: #8888aa;
        }
        .mc-bar { transition: opacity 0.2s; cursor: pointer; }
        .mc-bar:hover { opacity: 0.85; }
        .mc-wicket-dot { animation: wicketPulse 0.6s ease; }
        @keyframes wicketPulse {
          0% { r: 1; opacity:0; }
          50% { r: 2; opacity:1; }
          100% { r: 1.2; opacity:1; }
        }
      `}</style>

      <div className="mc-header">
        <div className="mc-title">
          📊 Win Probability &amp; Momentum
          <span className="mc-badge" style={{
            background: 'rgba(0,212,170,0.15)',
            color: 'var(--accent)',
            border: '1px solid rgba(0,212,170,0.3)',
          }}>Live</span>
        </div>

        {winPct !== null && (
          <div className="mc-win-row">
            <div style={{ textAlign: 'right' }}>
              <div className="mc-win-team">{battingTeam} win prob</div>
              <div className="mc-win-pct" style={{
                color: winPct >= 60 ? '#2ed573' : winPct <= 40 ? '#ff4757' : '#ffd700'
              }}>
                {winPct}%
              </div>
            </div>
            {/* Mini probability bar */}
            <div style={{
              width: 80, height: 8,
              background: 'rgba(0,0,0,0.4)',
              borderRadius: 4,
              overflow: 'hidden',
              border: '1px solid var(--border)',
            }}>
              <div style={{
                width: `${winPct}%`,
                height: '100%',
                background: winPct >= 60 ? '#2ed573' : winPct <= 40 ? '#ff4757' : '#ffd700',
                borderRadius: 4,
                transition: 'width 0.5s ease',
              }} />
            </div>
            <div style={{ textAlign: 'left' }}>
              <div className="mc-win-team">{match?.bowling_team}</div>
              <div className="mc-win-pct" style={{
                color: (100 - winPct) >= 60 ? '#2ed573' : (100 - winPct) <= 40 ? '#ff4757' : '#ffd700'
              }}>
                {100 - winPct}%
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="mc-legend">
        <div className="mc-leg-item">
          <div className="mc-leg-swatch" style={{ background: '#00d4aa' }} />
          <span>Runs per over (bars)</span>
        </div>
        <div className="mc-leg-item">
          <div className="mc-leg-line" style={{ background: '#ffd700' }} />
          <span>Win probability (line)</span>
        </div>
        <div className="mc-leg-item">
          <div style={{ width: 7, height: 7, borderRadius: '50%', background: '#ff4757' }} />
          <span>Wicket</span>
        </div>
      </div>

      <div className="mc-svg-wrap">
        {overStats.length === 0 ? (
          <div className="mc-empty">Chart will appear as overs complete...</div>
        ) : (
          <svg
            viewBox={`0 0 ${W} ${H}`}
            style={{ width: '100%', display: 'block', maxHeight: 220 }}
            preserveAspectRatio="xMidYMid meet"
          >
            <defs>
              <linearGradient id="barGrad1" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#00d4aa" stopOpacity="0.9"/>
                <stop offset="100%" stopColor="#00a884" stopOpacity="0.5"/>
              </linearGradient>
              <linearGradient id="barGradHot" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ffd700" stopOpacity="0.95"/>
                <stop offset="100%" stopColor="#ff9500" stopOpacity="0.6"/>
              </linearGradient>
              <linearGradient id="barGradGood" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3742fa" stopOpacity="0.9"/>
                <stop offset="100%" stopColor="#2030cc" stopOpacity="0.5"/>
              </linearGradient>
              <linearGradient id="probGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ffd700" stopOpacity="0.3"/>
                <stop offset="100%" stopColor="#ffd700" stopOpacity="0"/>
              </linearGradient>
              <filter id="glow">
                <feGaussianBlur stdDeviation="0.5" result="blur"/>
                <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
              </filter>
            </defs>

            {/* Background grid */}
            {[0, 25, 50, 75, 100].map(pct => {
              const y = PAD.top + CHART_H * (1 - pct / 100);
              return (
                <line
                  key={pct}
                  x1={PAD.left} y1={y}
                  x2={PAD.left + CHART_W} y2={y}
                  stroke="rgba(255,255,255,0.05)"
                  strokeWidth="0.3"
                  strokeDasharray={pct === 50 ? '1,1' : undefined}
                />
              );
            })}

            {/* 50% probability reference line */}
            <line
              x1={PAD.left} y1={PAD.top + CHART_H * 0.5}
              x2={PAD.left + CHART_W} y2={PAD.top + CHART_H * 0.5}
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="0.4"
              strokeDasharray="2,1"
            />
            <text
              x={PAD.left + CHART_W - 1}
              y={PAD.top + CHART_H * 0.5 - 1}
              textAnchor="end"
              className="mc-over-label"
              fill="rgba(255,255,255,0.3)"
            >50%</text>

            {/* Y-axis (runs) labels */}
            {yLabels.map(v => {
              const y = PAD.top + CHART_H * (1 - v / maxRuns);
              return (
                <text key={v} x={PAD.left - 1} y={y + 1}
                  textAnchor="end" className="mc-y-label">{v}</text>
              );
            })}

            {/* X axis */}
            <line
              x1={PAD.left} y1={PAD.top + CHART_H}
              x2={PAD.left + CHART_W} y2={PAD.top + CHART_H}
              stroke="rgba(255,255,255,0.15)" strokeWidth="0.4"
            />
            {/* Y axis */}
            <line
              x1={PAD.left} y1={PAD.top}
              x2={PAD.left} y2={PAD.top + CHART_H}
              stroke="rgba(255,255,255,0.15)" strokeWidth="0.4"
            />

            {/* Y axis label */}
            <text
              x={PAD.left - 7}
              y={PAD.top + CHART_H / 2}
              textAnchor="middle"
              className="mc-axis-label"
              transform={`rotate(-90, ${PAD.left - 7}, ${PAD.top + CHART_H / 2})`}
            >Runs</text>

            {/* Manhattan bars */}
            {overStats.map((o, i) => {
              const barH = (o.runs / maxRuns) * CHART_H;
              const x = PAD.left + o.over * barW + 0.5;
              const y = PAD.top + CHART_H - barH;
              const grad = o.runs >= 15 ? 'url(#barGradHot)' : o.runs >= 7 ? 'url(#barGrad1)' : 'url(#barGradGood)';
              return (
                <g key={o.over}>
                  <rect
                    className="mc-bar"
                    x={x} y={y}
                    width={barW - 1} height={barH}
                    fill={grad}
                    rx="0.5"
                  >
                    <title>Over {o.over + 1}: {o.runs} runs{o.wickets > 0 ? `, ${o.wickets}W` : ''}</title>
                  </rect>
                  {/* Run label on bar if tall enough */}
                  {barH > 8 && (
                    <text
                      x={x + (barW - 1) / 2}
                      y={y + 5}
                      textAnchor="middle"
                      fontSize="2.8"
                      fill="rgba(255,255,255,0.8)"
                      fontWeight="bold"
                    >{o.runs}</text>
                  )}
                </g>
              );
            })}

            {/* Win probability area fill */}
            {probPathPoints.length > 1 && (
              <path
                d={`${smoothPath} L ${probPathPoints[probPathPoints.length - 1].x},${PAD.top + CHART_H} L ${probPathPoints[0].x},${PAD.top + CHART_H} Z`}
                fill="url(#probGrad)"
                strokeWidth="0"
              />
            )}

            {/* Win probability line */}
            {probPathPoints.length > 1 && (
              <path
                d={smoothPath}
                fill="none"
                stroke="#ffd700"
                strokeWidth="0.8"
                strokeLinejoin="round"
                strokeLinecap="round"
                filter="url(#glow)"
              />
            )}

            {/* Probability dots at each over */}
            {probPathPoints.map((p, i) => (
              <circle
                key={i} cx={p.x} cy={p.y} r="0.9"
                fill="#ffd700"
                stroke="rgba(0,0,0,0.5)"
                strokeWidth="0.3"
              >
                <title>Over {winProbs[i]?.over + 1}: {Math.round((winProbs[i]?.prob || 0) * 100)}% win prob</title>
              </circle>
            ))}

            {/* Wicket markers at base of bars */}
            {overStats.filter(o => o.wickets > 0).map(o => {
              const x = PAD.left + o.over * barW + (barW / 2);
              const y = PAD.top + CHART_H + 2;
              return (
                <g key={`w-${o.over}`}>
                  <circle className="mc-wicket-dot" cx={x} cy={y} r="1.2" fill="#ff4757"/>
                  <text x={x} y={y + 4} textAnchor="middle" fontSize="2.5" fill="#ff4757">
                    {o.wickets > 1 ? `${o.wickets}W` : 'W'}
                  </text>
                </g>
              );
            })}

            {/* X-axis over labels (every 5th) */}
            {Array.from({ length: 20 }, (_, i) => i).filter(i => i % 5 === 4 || i === 0).map(i => (
              <text
                key={i}
                x={PAD.left + i * barW + barW / 2}
                y={PAD.top + CHART_H + 7}
                textAnchor="middle"
                className="mc-over-label"
              >
                {i + 1}
              </text>
            ))}
            <text
              x={PAD.left + CHART_W / 2}
              y={H - 1}
              textAnchor="middle"
              className="mc-axis-label"
            >Over</text>

            {/* Current over highlight */}
            {match && (
              <rect
                x={PAD.left + match.score.overs * barW}
                y={PAD.top}
                width={barW}
                height={CHART_H}
                fill="rgba(255,255,255,0.03)"
                stroke="rgba(0,212,170,0.4)"
                strokeWidth="0.3"
                strokeDasharray="1,1"
              />
            )}
          </svg>
        )}
      </div>
    </div>
  );
}
