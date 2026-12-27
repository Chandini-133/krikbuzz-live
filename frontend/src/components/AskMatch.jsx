import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

const API = import.meta.env.VITE_API_URL || 'http://localhost:4000';

const QUICK_QUESTIONS = [
  'What is the current score?',
  'How many wickets have fallen?',
  'What is the run rate?',
  'How many sixes have been hit?',
  'What over are we in?',
];

export default function AskMatch({ matchId }) {
  const { token } = useAuth();
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [conversation, setConversation] = useState([]);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversation]);

  async function ask(q) {
    if (!q.trim() || !token) return;
    const userMsg = { role: 'user', text: q, ts: Date.now() };
    setConversation(prev => [...prev, userMsg]);
    setQuestion('');
    setLoading(true);

    try {
      const res = await fetch(`${API}/api/matches/${matchId}/ask`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ question: q }),
      });
      const data = await res.json();
      setConversation(prev => [...prev, { role: 'ai', text: data.answer || 'No answer available.', ts: Date.now() }]);
    } catch {
      setConversation(prev => [...prev, { role: 'ai', text: 'Could not connect to AI. Try again.', ts: Date.now() }]);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    ask(question);
  }

  return (
    <div style={{
      background: 'var(--card)',
      borderRadius: 'var(--radius)',
      border: '1px solid var(--border)',
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column',
      height: '420px',
    }}>
      <style>{`
        .ask-header {
          padding: 14px 18px;
          background: rgba(0,0,0,0.2);
          border-bottom: 1px solid var(--border);
          font-weight: 700;
          font-size: 0.95rem;
          display: flex;
          align-items: center;
          gap: 8px;
          flex-shrink: 0;
        }
        .ask-ai-badge {
          font-size: 0.65rem;
          background: rgba(0,212,170,0.15);
          color: var(--accent);
          border: 1px solid rgba(0,212,170,0.3);
          padding: 2px 7px;
          border-radius: 10px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        .ask-history {
          flex: 1;
          overflow-y: auto;
          padding: 12px;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .ask-bubble {
          padding: 10px 14px;
          border-radius: 10px;
          font-size: 0.88rem;
          line-height: 1.5;
          max-width: 90%;
          animation: fadeIn 0.25s ease;
        }
        @keyframes fadeIn { from{opacity:0;transform:translateY(4px)} to{opacity:1;transform:translateY(0)} }
        .ask-bubble.user {
          background: rgba(0,212,170,0.1);
          border: 1px solid rgba(0,212,170,0.25);
          align-self: flex-end;
          color: var(--text);
        }
        .ask-bubble.ai {
          background: rgba(0,0,0,0.3);
          border: 1px solid rgba(42,42,90,0.6);
          align-self: flex-start;
          color: var(--text);
        }
        .ask-bubble.ai::before {
          content: '🤖 ';
        }
        .ask-thinking {
          align-self: flex-start;
          display: flex;
          gap: 4px;
          align-items: center;
          padding: 10px 14px;
          background: rgba(0,0,0,0.3);
          border-radius: 10px;
          border: 1px solid var(--border);
        }
        .ask-dot {
          width: 7px; height: 7px;
          background: var(--accent);
          border-radius: 50%;
          animation: bounce 1.4s infinite;
        }
        .ask-dot:nth-child(2) { animation-delay: 0.2s; }
        .ask-dot:nth-child(3) { animation-delay: 0.4s; }
        @keyframes bounce { 0%,80%,100%{transform:translateY(0)} 40%{transform:translateY(-6px)} }
        .ask-quick {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          padding: 0 12px 12px;
          flex-shrink: 0;
        }
        .ask-quick-btn {
          font-size: 0.72rem;
          padding: 5px 10px;
          border-radius: 20px;
          background: rgba(0,0,0,0.3);
          border: 1px solid var(--border);
          color: var(--muted);
          transition: all 0.2s;
        }
        .ask-quick-btn:hover:not(:disabled) {
          border-color: var(--accent);
          color: var(--accent);
        }
        .ask-input-row {
          padding: 12px;
          border-top: 1px solid var(--border);
          display: flex;
          gap: 8px;
          flex-shrink: 0;
        }
        .ask-input {
          flex: 1;
          background: rgba(0,0,0,0.3);
          border: 1px solid var(--border);
          border-radius: 8px;
          padding: 10px 14px;
          color: var(--text);
          font-size: 0.88rem;
        }
        .ask-input:focus { border-color: var(--accent); }
        .ask-btn {
          background: linear-gradient(135deg, #667eea, #764ba2);
          color: #fff;
          font-weight: 700;
          border-radius: 8px;
          padding: 10px 16px;
          font-size: 0.88rem;
        }
        .ask-btn:hover:not(:disabled) { opacity: 0.9; transform: translateY(-1px); }
        .ask-login {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--muted);
          font-size: 0.85rem;
        }
        .ask-welcome {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          color: var(--muted);
          font-size: 0.85rem;
          gap: 8px;
          text-align: center;
          padding: 20px;
        }
        .ask-welcome-icon { font-size: 2rem; }
      `}</style>

      <div className="ask-header">
        🤖 Ask the Match
        <span className="ask-ai-badge">AI</span>
      </div>

      {!token ? (
        <div className="ask-login">Login to ask AI questions about the match!</div>
      ) : (
        <>
          <div className="ask-history">
            {conversation.length === 0 ? (
              <div className="ask-welcome">
                <div className="ask-welcome-icon">🏏</div>
                <div>Ask anything about the live match!</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>
                  Answers are grounded in real match data only.
                </div>
              </div>
            ) : (
              conversation.map((msg, i) => (
                <div key={i} className={`ask-bubble ${msg.role}`}>{msg.text}</div>
              ))
            )}
            {loading && (
              <div className="ask-thinking">
                <div className="ask-dot" />
                <div className="ask-dot" />
                <div className="ask-dot" />
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="ask-quick">
            {QUICK_QUESTIONS.map(q => (
              <button
                key={q}
                className="ask-quick-btn"
                onClick={() => ask(q)}
                disabled={loading}
              >
                {q}
              </button>
            ))}
          </div>

          <form className="ask-input-row" onSubmit={handleSubmit}>
            <input
              className="ask-input"
              value={question}
              onChange={e => setQuestion(e.target.value)}
              placeholder="e.g. How many sixes have been hit?"
              disabled={loading}
            />
            <button className="ask-btn" type="submit" disabled={!question.trim() || loading}>
              Ask
            </button>
          </form>
        </>
      )}
    </div>
  );
}
