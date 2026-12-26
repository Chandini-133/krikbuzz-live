import React, { useState, useEffect } from 'react';

// Generate 3 AI highlights from innings ball data — grounded, no hallucination
function generateHighlights(summary) {
  const { balls, match, overStats } = summary;
  if (!balls || balls.length === 0) return [];

  const highlights = [];

  // ── Highlight 1: Top scorer ──────────────────────────────────────────────
  const scorerMap = new Map();
  for (const b of balls) {
    if (!b.batsman || b.extra) continue;
    if (!scorerMap.has(b.batsman)) scorerMap.set(b.batsman, { runs: 0, fours: 0, sixes: 0, balls: 0 });
    const s = scorerMap.get(b.batsman);
    s.runs += b.runs;
    s.balls++;
    if (b.type === 'four') s.fours++;
    if (b.type === 'six') s.sixes++;
  }
  const topScorer = Array.from(scorerMap.entries())
    .sort(([, a], [, b]) => b.runs - a.runs)[0];

  if (topScorer) {
    const [name, stats] = topScorer;
    const sr = stats.balls > 0 ? Math.round((stats.runs / stats.balls) * 100) : 0;
    highlights.push({
      emoji: '🏏',
      type: 'TOP SCORER',
      color: '#ffd700',
      title: `${name} top-scored with ${stats.runs} runs`,
      detail: `${stats.balls} balls · ${stats.fours} fours · ${stats.sixes} sixes · SR ${sr}`,
      stat: stats.runs,
      statLabel: 'runs',
    });
  }

  // ── Highlight 2: Most expensive or most economical over ─────────────────
  if (overStats && overStats.length > 0) {
    const hotOver = overStats.reduce((a, b) => b.runs > a.runs ? b : a);
    const quietOver = overStats.reduce((a, b) => b.runs < a.runs ? b : a);

    if (hotOver.runs >= 12) {
      highlights.push({
        emoji: '💥',
        type: 'BIG OVER',
        color: '#ff6b35',
        title: `Over ${hotOver.over + 1} was the powerhouse — ${hotOver.runs} runs`,
        detail: hotOver.wickets > 0
          ? `Including ${hotOver.wickets} wicket${hotOver.wickets > 1 ? 's' : ''} in that over`
          : `No wickets — a free-scoring over for the batting side`,
        stat: hotOver.runs,
        statLabel: 'runs',
      });
    } else {
      highlights.push({
        emoji: '🎯',
        type: 'BEST OVER',
        color: '#00d4aa',
        title: `Over ${quietOver.over + 1} was the tightest — only ${quietOver.runs} runs`,
        detail: quietOver.wickets > 0
          ? `Bowler also took ${quietOver.wickets} wicket${quietOver.wickets > 1 ? 's' : ''}`
          : `Dot-ball pressure from the bowling side`,
        stat: quietOver.runs,
        statLabel: 'runs',
      });
    }
  }

  // ── Highlight 3: Boundaries or wickets summary ───────────────────────────
  const totalSixes = balls.filter(b => b.type === 'six').length;
  const totalFours = balls.filter(b => b.type === 'four').length;
  const totalWickets = balls.filter(b => b.type === 'wicket').length;
  const totalBoundaryRuns = totalSixes * 6 + totalFours * 4;
  const totalRuns = match?.score?.runs || balls.reduce((s, b) => s + b.runs, 0);
  const boundaryPct = totalRuns > 0 ? Math.round((totalBoundaryRuns / totalRuns) * 100) : 0;

  if (totalSixes >= 3 || totalFours >= 8) {
    highlights.push({
      emoji: '🚀',
      type: 'BOUNDARIES',
      color: '#00d4aa',
      title: `${totalSixes} sixes and ${totalFours} fours lit up the innings`,
      detail: `${boundaryPct}% of runs came from boundaries · ${totalBoundaryRuns} boundary runs total`,
      stat: totalSixes + totalFours,
      statLabel: 'boundaries',
    });
  } else if (totalWickets >= 5) {
    // Bowling was dominant
    const topBowlerMap = new Map();
    for (const b of balls) {
      if (b.type !== 'wicket' || !b.bowler) continue;
      topBowlerMap.set(b.bowler, (topBowlerMap.get(b.bowler) || 0) + 1);
    }
    const topBowler = Array.from(topBowlerMap.entries()).sort(([, a], [, b]) => b - a)[0];
    highlights.push({
      emoji: '🎳',
      type: 'BOWLING SPELL',
      color: '#ff4757',
      title: topBowler
        ? `${topBowler[0]} led the bowling with ${topBowler[1]} wickets`
        : `${totalWickets} wickets fell — a dominant bowling display`,
      detail: `Total ${totalWickets} wickets · batting side were bowled out`,
      stat: totalWickets,
      statLabel: 'wickets',
    });
  } else {
    highlights.push({
      emoji: '📊',
      type: 'INNINGS WRAP',
      color: '#667eea',
      title: `Innings closed: ${totalRuns}/${totalWickets} off ${match?.score?.overs || '?'} overs`,
      detail: `Run rate: ${match?.run_rate || '?'} · ${totalFours} fours · ${totalSixes} sixes`,
      stat: match?.run_rate || 0,
      statLabel: 'RR',
    });
  }

  return highlights.slice(0, 3);
}

// Animated counter
function Counter({ value, suffix = '' }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    let start = 0;
    const end = Number(value) || 0;
    if (end === 0) { setDisplay(0); return; }
    const step = Math.ceil(end / 20);
    const timer = setInterval(() => {
      start = Math.min(start + step, end);
      setDisplay(start);
      if (start >= end) clearInterval(timer);
    }, 40);
    return () => clearInterval(timer);
  }, [value]);
  return <>{display}{suffix}</>;
}

export default function InningsHighlights({ summary, onClose }) {
  const [visible, setVisible] = useState(false);
  const highlights = summary ? generateHighlights(summary) : [];

  useEffect(() => {
    // Stagger entrance
    const t = setTimeout(() => setVisible(true), 50);
    return () => clearTimeout(t);
  }, []);

  if (!summary) return null;

  const innings = summary.match?.innings ?? 1;
  const battingTeam = summary.match?.batting_team || 'Team';
  const totalRuns = summary.match?.score?.runs ?? 0;
  const totalWickets = summary.match?.score?.wickets ?? 0;
  const totalOvers = summary.match?.score?.overs ?? 0;

  function handleClose() {
    setVisible(false);
    setTimeout(onClose, 300);
  }

  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 2000,
        background: 'rgba(0,0,0,0.82)',
        backdropFilter: 'blur(8px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '16px',
        opacity: visible ? 1 : 0,
        transition: 'opacity 0.3s ease',
      }}
      onClick={handleClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: 'linear-gradient(145deg, #1a1a3e, #0d2244)',
          borderRadius: 20,
          border: '1px solid rgba(0,212,170,0.3)',
          padding: '0',
          width: '100%',
          maxWidth: 520,
          boxShadow: '0 24px 80px rgba(0,212,170,0.15), 0 0 0 1px rgba(255,255,255,0.05)',
          transform: visible ? 'translateY(0) scale(1)' : 'translateY(24px) scale(0.97)',
          transition: 'transform 0.35s cubic-bezier(0.34,1.56,0.64,1)',
          overflow: 'hidden',
        }}
      >
        <style>{`
          .ih-top-bar {
            background: linear-gradient(135deg, #00d4aa22, #667eea22);
            border-bottom: 1px solid rgba(0,212,170,0.2);
            padding: 20px 24px 16px;
            position: relative;
          }
          .ih-innings-badge {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            font-size: 0.7rem;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 1px;
            color: #00d4aa;
            background: rgba(0,212,170,0.12);
            border: 1px solid rgba(0,212,170,0.3);
            padding: 3px 10px;
            border-radius: 20px;
            margin-bottom: 10px;
          }
          .ih-title {
            font-size: 1.3rem;
            font-weight: 800;
            color: #fff;
            margin-bottom: 4px;
          }
          .ih-score-row {
            display: flex;
            align-items: baseline;
            gap: 8px;
            margin-top: 8px;
          }
          .ih-score-big {
            font-size: 2.2rem;
            font-weight: 900;
            color: #fff;
            line-height: 1;
          }
          .ih-score-overs {
            font-size: 1rem;
            color: #8888aa;
          }
          .ih-close {
            position: absolute;
            top: 16px; right: 18px;
            background: rgba(255,255,255,0.08);
            border: 1px solid rgba(255,255,255,0.1);
            color: #8888aa;
            width: 28px; height: 28px;
            border-radius: 50%;
            font-size: 1rem;
            line-height: 1;
            display: flex; align-items: center; justify-content: center;
            cursor: pointer;
            transition: all 0.2s;
          }
          .ih-close:hover { background: rgba(255,71,87,0.2); color: #ff4757; border-color: #ff4757; }
          .ih-highlights-label {
            font-size: 0.72rem;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 1px;
            color: #8888aa;
            padding: 16px 24px 8px;
          }
          .ih-cards {
            padding: 0 16px 16px;
            display: flex;
            flex-direction: column;
            gap: 10px;
          }
          .ih-card {
            background: rgba(0,0,0,0.3);
            border-radius: 12px;
            border: 1px solid rgba(255,255,255,0.06);
            padding: 14px 16px;
            display: flex;
            align-items: center;
            gap: 14px;
            transition: transform 0.2s;
            animation: slideCard 0.4s ease both;
          }
          .ih-card:nth-child(2) { animation-delay: 0.1s; }
          .ih-card:nth-child(3) { animation-delay: 0.2s; }
          @keyframes slideCard {
            from { opacity:0; transform:translateX(-16px); }
            to { opacity:1; transform:translateX(0); }
          }
          .ih-card:hover { transform: translateX(4px); }
          .ih-card-emoji {
            font-size: 1.8rem;
            flex-shrink: 0;
            filter: drop-shadow(0 2px 6px rgba(0,0,0,0.5));
          }
          .ih-card-body { flex: 1; min-width: 0; }
          .ih-card-type {
            font-size: 0.6rem;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 1px;
            margin-bottom: 3px;
          }
          .ih-card-title {
            font-size: 0.9rem;
            font-weight: 700;
            color: #fff;
            line-height: 1.3;
            margin-bottom: 3px;
          }
          .ih-card-detail {
            font-size: 0.75rem;
            color: #8888aa;
            line-height: 1.4;
          }
          .ih-card-stat {
            text-align: right;
            flex-shrink: 0;
          }
          .ih-stat-num {
            font-size: 1.6rem;
            font-weight: 900;
            line-height: 1;
          }
          .ih-stat-label {
            font-size: 0.6rem;
            color: #8888aa;
            text-transform: uppercase;
            letter-spacing: 0.5px;
          }
          .ih-footer {
            padding: 12px 24px;
            border-top: 1px solid rgba(255,255,255,0.06);
            display: flex;
            justify-content: space-between;
            align-items: center;
          }
          .ih-footer-note {
            font-size: 0.72rem;
            color: #8888aa;
          }
          .ih-footer-btn {
            background: linear-gradient(135deg, #00d4aa, #00a884);
            color: #000;
            font-weight: 700;
            font-size: 0.85rem;
            padding: 9px 20px;
            border-radius: 8px;
            border: none;
            cursor: pointer;
            transition: all 0.2s;
          }
          .ih-footer-btn:hover { transform: translateY(-1px); box-shadow: 0 4px 14px rgba(0,212,170,0.3); }
        `}</style>

        {/* Top bar */}
        <div className="ih-top-bar">
          <button className="ih-close" onClick={handleClose}>×</button>
          <div className="ih-innings-badge">
            ✨ Innings {innings} Complete
          </div>
          <div className="ih-title">
            {battingTeam} Innings Summary
          </div>
          <div className="ih-score-row">
            <div className="ih-score-big">
              {totalRuns}/{totalWickets}
            </div>
            <div className="ih-score-overs">
              in {totalOvers} overs
              {summary.match?.run_rate > 0 && ` · RR ${summary.match.run_rate}`}
            </div>
          </div>
          {innings === 1 && summary.match?.target && (
            <div style={{
              marginTop: 8, fontSize: '0.8rem',
              color: '#ff6b35', fontWeight: 600,
            }}>
              🎯 Target set: {summary.match.target} runs
            </div>
          )}
        </div>

        {/* Highlights */}
        <div className="ih-highlights-label">🤖 AI Highlights</div>
        <div className="ih-cards">
          {highlights.map((h, i) => (
            <div className="ih-card" key={i} style={{
              borderLeft: `3px solid ${h.color}`,
            }}>
              <div className="ih-card-emoji">{h.emoji}</div>
              <div className="ih-card-body">
                <div className="ih-card-type" style={{ color: h.color }}>{h.type}</div>
                <div className="ih-card-title">{h.title}</div>
                <div className="ih-card-detail">{h.detail}</div>
              </div>
              <div className="ih-card-stat">
                <div className="ih-stat-num" style={{ color: h.color }}>
                  <Counter value={h.stat} />
                </div>
                <div className="ih-stat-label">{h.statLabel}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="ih-footer">
          <div className="ih-footer-note">
            🤖 Generated from live match data only
          </div>
          <button className="ih-footer-btn" onClick={handleClose}>
            Back to Live →
          </button>
        </div>
      </div>
    </div>
  );
}
