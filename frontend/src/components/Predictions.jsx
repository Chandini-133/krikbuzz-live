import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const API = import.meta.env.VITE_API_URL || 'http://localhost:4000';

export default function Predictions({ matchId, match }) {
  const { user, token } = useAuth();
  const [bucket, setBucket] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [submitted, setSubmitted] = useState(false);

  if (!match) return null;

  const currentOver = match.score.overs;
  const targetOver = currentOver; // predict current over before it's locked

  async function handleSubmit(e) {
    e.preventDefault();
    if (!bucket) return;
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch(`${API}/api/matches/${matchId}/predictions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ innings: match.innings, over: currentOver, bucket }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: 'error', text: data.error });
      } else {
        setMessage({ type: 'success', text: `✅ Prediction locked: ${bucket} runs in over ${currentOver + 1}!` });
        setSubmitted(true);
      }
    } catch {
      setMessage({ type: 'error', text: 'Network error. Try again.' });
    } finally {
      setLoading(false);
    }
  }

  const isOverInProgress = match.score.balls > 0;

  return (
    <div style={{
      background: 'var(--card)',
      borderRadius: 'var(--radius)',
      border: '1px solid var(--border)',
      overflow: 'hidden',
    }}>
      <style>{`
        .pred-header {
          padding: 14px 18px;
          background: rgba(0,0,0,0.2);
          border-bottom: 1px solid var(--border);
          font-weight: 700;
          font-size: 0.95rem;
        }
        .pred-body { padding: 18px; }
        .pred-over-label {
          font-size: 0.85rem;
          color: var(--muted);
          margin-bottom: 12px;
        }
        .pred-over-label strong { color: var(--accent); }
        .bucket-grid {
          display: grid;
          grid-template-columns: 1fr 1fr 1fr;
          gap: 10px;
          margin-bottom: 16px;
        }
        .bucket-btn {
          padding: 14px 8px;
          border-radius: 10px;
          background: rgba(0,0,0,0.3);
          border: 2px solid var(--border);
          color: var(--muted);
          font-size: 1rem;
          font-weight: 700;
          text-align: center;
          transition: all 0.2s;
        }
        .bucket-btn:hover:not(:disabled) {
          border-color: var(--accent);
          color: var(--accent);
          background: rgba(0,212,170,0.08);
        }
        .bucket-btn.selected {
          border-color: var(--accent);
          color: var(--accent);
          background: rgba(0,212,170,0.15);
          box-shadow: 0 0 12px rgba(0,212,170,0.2);
        }
        .bucket-label {
          font-size: 0.65rem;
          color: var(--muted);
          font-weight: 400;
          margin-top: 3px;
        }
        .pred-submit {
          width: 100%;
          padding: 12px;
          border-radius: 8px;
          background: linear-gradient(135deg, var(--accent), #00a884);
          color: #000;
          font-weight: 700;
          font-size: 0.95rem;
        }
        .pred-submit:hover:not(:disabled) {
          transform: translateY(-1px);
          box-shadow: 0 4px 16px rgba(0,212,170,0.3);
        }
        .pred-msg {
          margin-top: 10px;
          padding: 10px 12px;
          border-radius: 8px;
          font-size: 0.85rem;
        }
        .pred-msg.success { background: rgba(46,213,115,0.1); color: #2ed573; border: 1px solid rgba(46,213,115,0.3); }
        .pred-msg.error { background: rgba(255,71,87,0.1); color: #ff4757; border: 1px solid rgba(255,71,87,0.3); }
        .pred-locked {
          padding: 16px;
          text-align: center;
          color: var(--muted);
          font-size: 0.88rem;
        }
        .pred-login {
          padding: 16px;
          text-align: center;
          color: var(--muted);
          font-size: 0.88rem;
        }
        .scoring-info {
          font-size: 0.75rem;
          color: var(--muted);
          margin-top: 10px;
          padding: 8px;
          background: rgba(0,0,0,0.2);
          border-radius: 6px;
        }
      `}</style>

      <div className="pred-header">🎯 Predict This Over</div>
      <div className="pred-body">
        {!user ? (
          <div className="pred-login">Login to make predictions and win points!</div>
        ) : isOverInProgress && !submitted ? (
          <div className="pred-locked">⏰ Over {currentOver + 1} in progress. Predictions lock when the over starts.</div>
        ) : submitted ? (
          <div className="pred-msg success">{message?.text}</div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="pred-over-label">
              How many runs in <strong>Over {currentOver + 1}</strong>?
            </div>
            <div className="bucket-grid">
              {['0-5', '6-10', '11+'].map(b => (
                <button
                  key={b}
                  type="button"
                  className={`bucket-btn${bucket === b ? ' selected' : ''}`}
                  onClick={() => setBucket(b)}
                  disabled={submitted}
                >
                  {b}
                  <div className="bucket-label">runs</div>
                </button>
              ))}
            </div>

            <button
              type="submit"
              className="pred-submit"
              disabled={!bucket || loading}
            >
              {loading ? 'Locking...' : 'Lock Prediction'}
            </button>

            <div className="scoring-info">
              🏆 Correct prediction: 10 pts | Runner-up: 3 pts
            </div>
          </form>
        )}

        {message && !submitted && (
          <div className={`pred-msg ${message.type}`}>{message.text}</div>
        )}
      </div>
    </div>
  );
}
