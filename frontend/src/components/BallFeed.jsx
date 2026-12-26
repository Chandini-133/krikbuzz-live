import React, { useRef, useEffect } from 'react';

const BALL_COLORS = {
  dot: { bg: '#2a2a4a', text: '#8888aa', label: '•' },
  single: { bg: '#1a3a2a', text: '#2ed573', label: '1' },
  two: { bg: '#1a3a2a', text: '#2ed573', label: '2' },
  three: { bg: '#1a3a2a', text: '#2ed573', label: '3' },
  four: { bg: '#1a3344', text: '#00d4aa', label: '4' },
  six: { bg: '#3a3a0a', text: '#ffd700', label: '6' },
  wicket: { bg: '#3a1a1a', text: '#ff4757', label: 'W' },
  wide: { bg: '#3a2a1a', text: '#ff6b35', label: 'Wd' },
  noball: { bg: '#3a2a1a', text: '#ff6b35', label: 'Nb' },
};

function BallDot({ ball }) {
  const style = BALL_COLORS[ball.type] || BALL_COLORS.dot;
  return (
    <div style={{
      width: 36, height: 36, borderRadius: '50%',
      background: style.bg,
      color: style.text,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontWeight: 800, fontSize: ball.type === 'wide' || ball.type === 'noball' ? '0.6rem' : '0.9rem',
      border: `2px solid ${style.text}`,
      flexShrink: 0,
    }}>{style.label}</div>
  );
}

export default function BallFeed({ balls }) {
  const feedRef = useRef(null);

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [balls]);

  return (
    <div style={{
      background: 'var(--card)',
      borderRadius: 'var(--radius)',
      border: '1px solid var(--border)',
      overflow: 'hidden',
    }}>
      <style>{`
        .feed-header {
          padding: 14px 18px;
          background: rgba(0,0,0,0.2);
          border-bottom: 1px solid var(--border);
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .feed-title { font-weight: 700; font-size: 0.95rem; }
        .feed-count {
          font-size: 0.75rem;
          color: var(--muted);
          background: rgba(0,0,0,0.3);
          padding: 2px 8px;
          border-radius: 10px;
        }
        .feed-scroll {
          max-height: 420px;
          overflow-y: auto;
          padding: 8px 0;
        }
        .feed-item {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 10px 18px;
          border-bottom: 1px solid rgba(42,42,90,0.4);
          animation: slideIn 0.3s ease;
          transition: background 0.2s;
        }
        .feed-item:hover { background: rgba(255,255,255,0.03); }
        @keyframes slideIn {
          from { opacity:0; transform: translateY(-8px); }
          to { opacity:1; transform: translateY(0); }
        }
        .feed-item:last-child { border-bottom: none; }
        .feed-meta {
          display: flex;
          flex-direction: column;
          flex: 1;
          min-width: 0;
        }
        .feed-commentary {
          font-size: 0.88rem;
          color: var(--text);
          line-height: 1.4;
        }
        .feed-info {
          font-size: 0.72rem;
          color: var(--muted);
          margin-top: 3px;
          display: flex;
          gap: 8px;
        }
        .feed-score-after {
          font-size: 0.72rem;
          color: var(--accent);
          font-weight: 600;
        }
        .feed-empty {
          padding: 40px;
          text-align: center;
          color: var(--muted);
          font-size: 0.9rem;
        }
      `}</style>

      <div className="feed-header">
        <span className="feed-title">🏏 Ball-by-Ball Feed</span>
        <span className="feed-count">{balls.length} deliveries</span>
      </div>

      <div className="feed-scroll" ref={feedRef}>
        {balls.length === 0 ? (
          <div className="feed-empty">Waiting for the first ball...</div>
        ) : (
          [...balls].reverse().map((ball, i) => (
            <div className="feed-item" key={ball.seq || i}>
              <BallDot ball={ball} />
              <div className="feed-meta">
                <div className="feed-commentary">{ball.commentary}</div>
                <div className="feed-info">
                  <span>Over {ball.over}.{ball.ball_in_over}</span>
                  <span>{ball.batsman}</span>
                  <span>vs</span>
                  <span>{ball.bowler}</span>
                  {ball.score_after && (
                    <span className="feed-score-after">
                      {ball.score_after.runs}/{ball.score_after.wickets}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
