import React from 'react';
import { useAuth } from '../context/AuthContext';

export default function Navbar({ onLoginClick, notifEnabled, onNotifToggle }) {
  const { user, logout } = useAuth();

  return (
    <nav style={{
      position: 'sticky',
      top: 0,
      zIndex: 100,
      background: 'rgba(13,13,26,0.95)',
      backdropFilter: 'blur(12px)',
      borderBottom: '1px solid var(--border)',
      padding: '0 20px',
      height: '56px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
    }}>
      <style>{`
        .nav-brand {
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 1.2rem;
          font-weight: 800;
          color: var(--text);
        }
        .nav-logo {
          font-size: 1.5rem;
        }
        .nav-brand span {
          background: linear-gradient(135deg, var(--accent), #667eea);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        .nav-brand .live-badge {
          font-size: 0.6rem;
          background: var(--red);
          color: #fff;
          padding: 2px 6px;
          border-radius: 10px;
          font-weight: 700;
          letter-spacing: 1px;
          -webkit-text-fill-color: #fff;
          animation: pulse 1.5s infinite;
        }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.6} }
        .nav-actions {
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .nav-btn {
          padding: 7px 16px;
          border-radius: 8px;
          font-size: 0.85rem;
          font-weight: 600;
          transition: all 0.2s;
        }
        .nav-btn-outline {
          background: none;
          border: 1px solid var(--border);
          color: var(--muted);
        }
        .nav-btn-outline:hover { border-color: var(--accent); color: var(--accent); }
        .nav-btn-primary {
          background: var(--accent);
          color: #000;
          border: none;
        }
        .nav-btn-primary:hover { background: #00b894; transform: translateY(-1px); }
        .nav-user {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .nav-avatar {
          width: 32px; height: 32px;
          border-radius: 50%;
          background: linear-gradient(135deg, var(--accent), #667eea);
          display: flex; align-items: center; justify-content: center;
          font-size: 0.75rem;
          font-weight: 700;
          color: #000;
        }
        .nav-username {
          font-size: 0.85rem;
          color: var(--text);
          max-width: 120px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .nav-role-badge {
          font-size: 0.6rem;
          background: rgba(255,215,0,0.15);
          color: var(--accent3);
          border: 1px solid rgba(255,215,0,0.3);
          padding: 1px 5px;
          border-radius: 4px;
          font-weight: 700;
        }
        .nav-notif {
          background: none;
          border: 1px solid var(--border);
          color: var(--muted);
          border-radius: 8px;
          padding: 7px 10px;
          font-size: 0.9rem;
          transition: all 0.2s;
        }
        .nav-notif.on { border-color: var(--accent3); color: var(--accent3); }
        .nav-notif:hover { border-color: var(--accent); color: var(--accent); }
        @media (max-width: 480px) {
          .nav-username { display: none; }
          .nav-brand .live-badge { display: none; }
        }
      `}</style>

      <div className="nav-brand">
        <span className="nav-logo">🏏</span>
        <span>Krikbuzz</span>
        <span className="live-badge">LIVE</span>
      </div>

      <div className="nav-actions">
        <button
          className={`nav-notif${notifEnabled ? ' on' : ''}`}
          onClick={onNotifToggle}
          title={notifEnabled ? 'Notifications ON' : 'Enable notifications'}
        >
          {notifEnabled ? '🔔' : '🔕'}
        </button>

        {user ? (
          <div className="nav-user">
            <div className="nav-avatar">{user.name?.slice(0, 2).toUpperCase() || user.email.slice(0, 2).toUpperCase()}</div>
            <div className="nav-username">{user.name || user.email.split('@')[0]}</div>
            {user.role === 'admin' && <span className="nav-role-badge">ADMIN</span>}
            <button className="nav-btn nav-btn-outline" onClick={logout}>Logout</button>
          </div>
        ) : (
          <button className="nav-btn nav-btn-primary" onClick={onLoginClick}>
            Login
          </button>
        )}
      </div>
    </nav>
  );
}
