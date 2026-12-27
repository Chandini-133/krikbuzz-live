import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';

const API = import.meta.env.VITE_API_URL || 'http://localhost:4000';

export default function FanChat({ matchId, wsMessages }) {
  const { user, token } = useAuth();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  // Load historical messages
  useEffect(() => {
    fetch(`${API}/api/matches/${matchId}/chat`)
      .then(r => r.json())
      .then(data => { if (Array.isArray(data)) setMessages(data); })
      .catch(() => {});
  }, [matchId]);

  // Add real-time WS chat messages
  useEffect(() => {
    if (wsMessages && wsMessages.length > 0) {
      const last = wsMessages[wsMessages.length - 1];
      setMessages(prev => {
        if (prev.some(m => m.id === last.id)) return prev;
        const updated = [...prev, last];
        return updated.slice(-200);
      });
    }
  }, [wsMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function sendMessage(e) {
    e.preventDefault();
    if (!text.trim() || !token) return;
    setSending(true);
    setError(null);
    try {
      const res = await fetch(`${API}/api/matches/${matchId}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ text: text.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to send');
        if (res.status === 429) setError('⏳ Slow down! Max 5 messages per 10 seconds.');
      } else {
        setText('');
        // Message will come back via WebSocket broadcast
      }
    } catch {
      setError('Network error');
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  }

  function getInitials(name) {
    return name.split('@')[0].slice(0, 2).toUpperCase();
  }

  function getAvatarColor(name) {
    const colors = ['#00d4aa', '#ff6b35', '#3742fa', '#ffd700', '#ff4757', '#2ed573'];
    let hash = 0;
    for (const c of name) hash = c.charCodeAt(0) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
  }

  const isMe = (msg) => user && msg.userId === user.id;

  return (
    <div style={{
      backgroundImage: 'url(/fan-chat-bg.jpg)',
      backgroundSize: 'cover',
      backgroundPosition: 'center center',
      backgroundRepeat: 'no-repeat',
      borderRadius: 'var(--radius)',
      border: '1px solid rgba(0,204,255,0.3)',
      boxShadow: '0 0 24px rgba(0,180,255,0.15), 0 8px 32px rgba(0,0,0,0.5)',
      display: 'flex',
      flexDirection: 'column',
      height: '460px',
      overflow: 'hidden',
    }}>
      <style>{`
        .chat-header {
          padding: 14px 18px;
          background: rgba(0,0,0,0.55);
          backdrop-filter: blur(6px);
          border-bottom: 1px solid rgba(0,204,255,0.25);
          display: flex;
          align-items: center;
          gap: 8px;
          font-weight: 700;
          font-size: 0.95rem;
          flex-shrink: 0;
          border-radius: var(--radius) var(--radius) 0 0;
        }
        .chat-online {
          font-size: 0.72rem;
          color: #2ed573;
          font-weight: 400;
          margin-left: auto;
        }
        .chat-messages {
          flex: 1;
          overflow-y: auto;
          padding: 12px;
          display: flex;
          flex-direction: column;
          gap: 8px;
          background: rgba(0,0,0,0.25);
        }
        .chat-msg {
          display: flex;
          gap: 8px;
          align-items: flex-start;
          animation: fadeIn 0.2s ease;
        }
        @keyframes fadeIn { from{opacity:0;transform:translateY(4px)} to{opacity:1;transform:translateY(0)} }
        .chat-msg.mine { flex-direction: row-reverse; }
        .chat-avatar {
          width: 30px; height: 30px;
          border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          font-size: 0.65rem;
          font-weight: 700;
          color: #000;
          flex-shrink: 0;
        }
        .chat-bubble {
          max-width: 75%;
          padding: 8px 12px;
          border-radius: 12px;
          font-size: 0.85rem;
          line-height: 1.4;
        }
        .chat-msg:not(.mine) .chat-bubble {
          background: rgba(0,0,0,0.3);
          border-radius: 4px 12px 12px 12px;
          color: var(--text);
        }
        .chat-msg.mine .chat-bubble {
          background: rgba(0,212,170,0.15);
          border: 1px solid rgba(0,212,170,0.3);
          border-radius: 12px 4px 12px 12px;
          color: var(--text);
        }
        .chat-name {
          font-size: 0.65rem;
          color: var(--muted);
          margin-bottom: 2px;
          font-weight: 600;
        }
        .chat-time {
          font-size: 0.6rem;
          color: var(--muted);
          margin-top: 2px;
        }
        .chat-input-row {
          padding: 12px;
          border-top: 1px solid rgba(0,204,255,0.2);
          display: flex;
          gap: 8px;
          flex-shrink: 0;
          background: rgba(0,0,0,0.55);
          backdrop-filter: blur(6px);
          border-radius: 0 0 var(--radius) var(--radius);
        }
        .chat-input {
          flex: 1;
          background: rgba(0,0,0,0.3);
          border: 1px solid var(--border);
          border-radius: 8px;
          padding: 10px 14px;
          color: var(--text);
          font-size: 0.88rem;
          transition: border-color 0.2s;
        }
        .chat-input:focus { border-color: var(--accent); }
        .chat-send {
          background: var(--accent);
          color: #000;
          font-weight: 700;
          border-radius: 8px;
          padding: 10px 18px;
          font-size: 0.88rem;
        }
        .chat-send:hover:not(:disabled) {
          background: #00b894;
          transform: translateY(-1px);
        }
        .chat-error {
          font-size: 0.75rem;
          color: var(--red);
          padding: 4px 12px;
          text-align: center;
        }
        .chat-login-cta {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--muted);
          font-size: 0.85rem;
          padding: 12px;
          text-align: center;
        }
        .chat-empty {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--muted);
          font-size: 0.85rem;
        }
      `}</style>

      <div className="chat-header">
        💬 Fan Chat
        <span className="chat-online">● Live</span>
      </div>

      <div className="chat-messages">
        {messages.length === 0 ? (
          <div className="chat-empty">Be the first to cheer! 🏏</div>
        ) : (
          messages.map((msg, i) => (
            <div key={msg.id || i} className={`chat-msg${isMe(msg) ? ' mine' : ''}`}>
              <div
                className="chat-avatar"
                style={{ background: getAvatarColor(msg.userName) }}
              >
                {getInitials(msg.userName)}
              </div>
              <div>
                {!isMe(msg) && <div className="chat-name">{msg.userName.split('@')[0]}</div>}
                <div className="chat-bubble">{msg.text}</div>
                <div className="chat-time">
                  {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {error && <div className="chat-error">{error}</div>}

      {user ? (
        <form className="chat-input-row" onSubmit={sendMessage}>
          <input
            ref={inputRef}
            className="chat-input"
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder="Cheer for your team..."
            maxLength={500}
            disabled={sending}
          />
          <button className="chat-send" type="submit" disabled={!text.trim() || sending}>
            {sending ? '...' : 'Send'}
          </button>
        </form>
      ) : (
        <div className="chat-login-cta">
          Login to join the fan chat! 🎉
        </div>
      )}
    </div>
  );
}
