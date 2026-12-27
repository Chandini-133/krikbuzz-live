import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';

const API = import.meta.env.VITE_API_URL || 'http://localhost:4000';

const MEDALS = ['🥇', '🥈', '🥉'];

export default function Leaderboard({ matchId }) {
  const { user } = useAuth();
  const [board, setBoard] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchLeaderboard = useCallback(async () => {
    try {
      const res = await fetch(`${API}/api/matches/${matchId}/leaderboard`);
      const data = await res.json();
      setBoard(Array.isArray(data) ? data : []);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, [matchId]);

  useEffect(() => {
    fetchLeaderboard();
    const interval = setInterval(fetchLeaderboard, 30000);
    return () => clearInterval(interval);
  }, [fetchLeaderboard]);

  return (
    <div style={{
      background: 'var(--card)',
      borderRadius: 'var(--radius)',
      border: '1px solid var(--border)',
      overflow: 'hidden',
    }}>
      <style>{`
        .lb-header {
          padding: 14px 18px;
          background: rgba(0,0,0,0.2);
          border-bottom: 1px solid var(--border);
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .lb-title { font-weight: 700; font-size: 0.95rem; }
        .lb-refresh {
          font-size: 0.72rem;
          color: var(--muted);
          background: none;
          border: 1px solid var(--border);
          border-radius: 6px;
          padding: 3px 8px;
          color: var(--muted);
        }
        .lb-refresh:hover { border-color: var(--accent); color: var(--accent); }
        .lb-list { max-height: 320px; overflow-y: auto; }
        .lb-row {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 10px 18px;
          border-bottom: 1px solid rgba(42,42,90,0.4);
          transition: background 0.15s;
        }
        .lb-row:hover { background: rgba(255,255,255,0.03); }
        .lb-row.me { background: rgba(0,212,170,0.07); }
        .lb-row:last-child { border-bottom: none; }
        .lb-rank {
          width: 28px;
          text-align: center;
          font-weight: 700;
          font-size: 0.95rem;
          color: var(--muted);
          flex-shrink: 0;
        }
        .lb-name {
          flex: 1;
          font-size: 0.88rem;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .lb-me-tag {
          font-size: 0.65rem;
          background: rgba(0,212,170,0.2);
          color: var(--accent);
          padding: 1px 5px;
          border-radius: 4px;
          margin-left: 4px;
        }
        .lb-stats {
          text-align: right;
          flex-shrink: 0;
        }
        .lb-points {
          font-size: 1rem;
          font-weight: 700;
          color: var(--accent3);
        }
        .lb-correct {
          font-size: 0.7rem;
          color: var(--muted);
        }
        .lb-empty {
          padding: 32px;
          text-align: center;
          color: var(--muted);
          font-size: 0.88rem;
        }
      `}</style>

      <div className="lb-header">
        <span className="lb-title">🏆 Prediction Leaderboard</span>
        <button className="lb-refresh" onClick={fetchLeaderboard}>↻ Refresh</button>
      </div>

      <div className="lb-list">
        {loading ? (
          <div className="lb-empty">Loading...</div>
        ) : board.length === 0 ? (
          <div className="lb-empty">No predictions yet. Be the first!</div>
        ) : (
          board.map((entry, i) => (
            <div
              key={entry.userId}
              className={`lb-row${user && entry.userId === user.id ? ' me' : ''}`}
            >
              <div className="lb-rank">{MEDALS[i] || `#${i + 1}`}</div>
              <div className="lb-name">
                {entry.userName.split('@')[0]}
                {user && entry.userId === user.id && <span className="lb-me-tag">you</span>}
              </div>
              <div className="lb-stats">
                <div className="lb-points">{entry.points} pts</div>
                <div className="lb-correct">{entry.correct}/{entry.total} correct</div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
