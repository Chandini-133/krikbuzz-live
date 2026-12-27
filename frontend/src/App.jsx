import React, { useState, useEffect, useCallback } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { useWebSocket } from './hooks/useWebSocket';
import { useNotifications } from './hooks/useNotifications';
import Navbar from './components/Navbar';
import Scoreboard from './components/Scoreboard';
import BallFeed from './components/BallFeed';
import Predictions from './components/Predictions';
import Leaderboard from './components/Leaderboard';
import FanChat from './components/FanChat';
import AskMatch from './components/AskMatch';
import AuthModal from './components/AuthModal';
import MomentumChart from './components/MomentumChart';
import InningsHighlights from './components/InningsHighlights';

const API = import.meta.env.VITE_API_URL || 'http://localhost:4000';
const MATCH_ID = 'demo-match-001';

const BALL_STYLES = {
  dot:    { bg: '#2a2a4a', fg: '#8888aa', label: '•' },
  single: { bg: '#1a3a2a', fg: '#2ed573', label: '1' },
  two:    { bg: '#1a3a2a', fg: '#2ed573', label: '2' },
  three:  { bg: '#1a3a2a', fg: '#2ed573', label: '3' },
  four:   { bg: '#1a3344', fg: '#00d4aa', label: '4' },
  six:    { bg: '#3a3a0a', fg: '#ffd700', label: '6' },
  wicket: { bg: '#3a1a1a', fg: '#ff4757', label: 'W' },
  wide:   { bg: '#3a2a1a', fg: '#ff6b35', label: 'Wd' },
  noball: { bg: '#3a2a1a', fg: '#ff6b35', label: 'Nb' },
};

function MatchApp() {
  const { token } = useAuth();
  const [match, setMatch]                     = useState(null);
  const [balls, setBalls]                     = useState([]);
  const [lastBall, setLastBall]               = useState(null);
  const [chatMessages, setChatMessages]       = useState([]);
  const [showAuth, setShowAuth]               = useState(false);
  const [activeTab, setActiveTab]             = useState('feed');
  const [notifEnabled, setNotifEnabled]       = useState(false);
  const [inningsSummary, setInningsSummary]   = useState(null); // G2 modal payload
  const [showHighlights, setShowHighlights]   = useState(false);
  const { requestPermission, notifyWicket, notifySix } = useNotifications();

  // ── Fetch initial match ───────────────────────────────────────────────────
  useEffect(() => {
    async function fetchMatch() {
      try {
        const res = await fetch(`${API}/api/matches/${MATCH_ID}`);
        setMatch(await res.json());
      } catch { /* silent */ }
    }
    fetchMatch();
    const t = setInterval(fetchMatch, 5000);
    return () => clearInterval(t);
  }, []);

  // ── Fetch initial balls ───────────────────────────────────────────────────
  useEffect(() => {
    async function fetchBalls() {
      try {
        const res = await fetch(`${API}/api/matches/${MATCH_ID}/balls`);
        const data = await res.json();
        if (data.balls) setBalls(data.balls);
      } catch { /* silent */ }
    }
    fetchBalls();
  }, []);

  // ── WebSocket handlers ────────────────────────────────────────────────────
  const onBall = useCallback((ball) => {
    setBalls(prev => prev.some(b => b.seq === ball.seq) ? prev : [...prev, ball].slice(-200));
    setLastBall(ball);
    if (ball.type === 'wicket') notifyWicket(ball);
    if (ball.type === 'six')    notifySix(ball);
  }, [notifyWicket, notifySix]);

  const onChat = useCallback((msg) => {
    setChatMessages(prev => [...prev, msg]);
  }, []);

  const onInningsSummary = useCallback((summary) => {
    setInningsSummary(summary);
    setShowHighlights(true);
  }, []);

  const { connected } = useWebSocket(MATCH_ID, token, onBall, onChat, onInningsSummary);

  async function toggleNotifications() {
    if (!notifEnabled) {
      const perm = await requestPermission();
      setNotifEnabled(perm === 'granted');
    } else {
      setNotifEnabled(false);
    }
  }

  const TABS = [
    { id: 'feed',        label: '🏏 Feed' },
    { id: 'chart',       label: '📊 Chart' },
    { id: 'predict',     label: '🎯 Predict' },
    { id: 'leaderboard', label: '🏆 Board' },
    { id: 'chat',        label: '💬 Chat' },
    { id: 'ask',         label: '🤖 Ask AI' },
  ];

  return (
    <>
      {/* ── Global styles + stadium background ─────────────────────────── */}
      <style>{`
        body {
          background: var(--bg);
        }

        /* Stadium hero behind the navbar + hero area */
        .stadium-hero {
          position: relative;
          min-height: 100vh;
          background-image: url('/stadium-bg.jpg');
          background-size: cover;
          background-position: center center;
          background-attachment: fixed;
        }
        /* Dark overlay so the UI stays readable but photo shows through */
        .stadium-hero::before {
          content: '';
          position: fixed;
          inset: 0;
          background: linear-gradient(
            to bottom,
            rgba(5,10,25,0.55) 0%,
            rgba(5,10,25,0.65) 50%,
            rgba(5,10,25,0.80) 100%
          );
          pointer-events: none;
          z-index: 0;
        }

        /* Everything inside sits on top of the overlay */
        .stadium-hero > * { position: relative; z-index: 1; }

        .main-layout {
          max-width: 1200px;
          margin: 0 auto;
          padding: 20px 16px 40px;
        }

        .scoreboard-wrap { margin-bottom: 20px; }

        /* ── Ball ticker ───────────────────────────────────────────── */
        .ball-ticker {
          display: flex;
          gap: 6px;
          overflow-x: auto;
          padding-bottom: 4px;
          scrollbar-width: none;
          margin-bottom: 16px;
        }
        .ball-ticker::-webkit-scrollbar { display: none; }
        .ticker-ball {
          width: 34px; height: 34px;
          border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          font-weight: 800; font-size: 0.85rem;
          flex-shrink: 0;
          transition: transform 0.15s;
          cursor: default;
        }
        .ticker-ball:last-child {
          transform: scale(1.18);
          box-shadow: 0 0 12px rgba(0,212,170,0.5);
        }

        /* ── Status banner ─────────────────────────────────────────── */
        .status-banner {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px 14px;
          background: rgba(46,213,115,0.08);
          border: 1px solid rgba(46,213,115,0.2);
          border-radius: 8px;
          margin-bottom: 16px;
          font-size: 0.8rem;
          color: #2ed573;
        }
        .status-banner.disconnected {
          background: rgba(255,71,87,0.08);
          border-color: rgba(255,71,87,0.2);
          color: var(--red);
        }
        .status-dot {
          width: 7px; height: 7px;
          border-radius: 50%;
          background: currentColor;
          animation: blink 1s infinite;
        }
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0.25} }

        /* ── Desktop 2-col grid ────────────────────────────────────── */
        .desktop-layout {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
        }
        .desktop-layout .left-col > * + * { margin-top: 16px; }
        .desktop-layout .right-col > * + * { margin-top: 16px; }

        /* ── Mobile tabs ───────────────────────────────────────────── */
        .mobile-tabs { display: none; }
        .tabs {
          display: flex; gap: 4px;
          margin-bottom: 20px;
          background: var(--card);
          border: 1px solid var(--border);
          border-radius: 10px;
          padding: 4px;
          overflow-x: auto;
        }
        .tab {
          flex: 1;
          padding: 9px 4px;
          border-radius: 7px;
          background: none;
          color: var(--muted);
          font-size: 0.75rem;
          font-weight: 600;
          transition: all 0.2s;
          white-space: nowrap;
          min-width: 54px;
        }
        .tab.active {
          background: var(--accent);
          color: #000;
          box-shadow: 0 2px 8px rgba(0,212,170,0.3);
        }
        .tab:hover:not(.active) { color: var(--text); }

        @media (max-width: 768px) {
          .desktop-layout { display: none !important; }
          .mobile-tabs { display: block !important; }
        }
        @media (min-width: 769px) {
          .mobile-tabs { display: none !important; }
          .desktop-layout { display: grid !important; }
        }

        /* ── Innings-end floating button ───────────────────────────── */
        .ih-replay-btn {
          position: fixed;
          bottom: 24px;
          right: 24px;
          z-index: 500;
          background: linear-gradient(135deg, #667eea, #764ba2);
          color: #fff;
          font-weight: 700;
          font-size: 0.85rem;
          padding: 11px 18px;
          border-radius: 24px;
          border: none;
          cursor: pointer;
          box-shadow: 0 6px 20px rgba(102,126,234,0.4);
          display: flex;
          align-items: center;
          gap: 7px;
          animation: floatIn 0.4s cubic-bezier(0.34,1.56,0.64,1) both;
          transition: transform 0.2s, box-shadow 0.2s;
        }
        .ih-replay-btn:hover {
          transform: translateY(-2px);
          box-shadow: 0 10px 28px rgba(102,126,234,0.5);
        }
        @keyframes floatIn {
          from { opacity:0; transform: translateY(16px) scale(0.9); }
          to   { opacity:1; transform: translateY(0) scale(1); }
        }
      `}</style>

      <div className="stadium-hero">
        <Navbar
          onLoginClick={() => setShowAuth(true)}
          notifEnabled={notifEnabled}
          onNotifToggle={toggleNotifications}
        />

        <div className="main-layout">
          {/* Status banner */}
          <div className={`status-banner${connected ? '' : ' disconnected'}`}>
            <div className="status-dot" />
            {connected
              ? 'Live WebSocket connection — every ball in real time'
              : 'Reconnecting to live feed...'}
          </div>

          {/* Scoreboard */}
          <div className="scoreboard-wrap">
            <Scoreboard match={match} connected={connected} lastBall={lastBall} />
          </div>

          {/* Ball ticker */}
          {balls.length > 0 && (
            <div className="ball-ticker">
              {balls.slice(-14).map((ball, i) => {
                const s = BALL_STYLES[ball.type] || BALL_STYLES.dot;
                return (
                  <div
                    key={ball.seq || i}
                    className="ticker-ball"
                    title={ball.commentary}
                    style={{ background: s.bg, color: s.fg, border: `2px solid ${s.fg}` }}
                  >
                    {s.label}
                  </div>
                );
              })}
            </div>
          )}

          {/* ── Desktop layout ─────────────────────────────────────── */}
          <div className="desktop-layout">
            <div className="left-col">
              {/* Manhattan / Win-probability chart spans full left col */}
              <MomentumChart balls={balls} match={match} />
              <BallFeed balls={balls} />
              <Predictions matchId={MATCH_ID} match={match} />
            </div>
            <div className="right-col">
              <FanChat matchId={MATCH_ID} wsMessages={chatMessages} />
              <AskMatch matchId={MATCH_ID} />
              <Leaderboard matchId={MATCH_ID} />
            </div>
          </div>

          {/* ── Mobile tab layout ──────────────────────────────────── */}
          <div className="mobile-tabs">
            <div className="tabs">
              {TABS.map(t => (
                <button
                  key={t.id}
                  className={`tab${activeTab === t.id ? ' active' : ''}`}
                  onClick={() => setActiveTab(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {activeTab === 'feed'        && <BallFeed balls={balls} />}
            {activeTab === 'chart'       && <MomentumChart balls={balls} match={match} />}
            {activeTab === 'predict'     && <Predictions matchId={MATCH_ID} match={match} />}
            {activeTab === 'leaderboard' && <Leaderboard matchId={MATCH_ID} />}
            {activeTab === 'chat'        && <FanChat matchId={MATCH_ID} wsMessages={chatMessages} />}
            {activeTab === 'ask'         && <AskMatch matchId={MATCH_ID} />}
          </div>
        </div>
      </div>

      {/* ── Modals ──────────────────────────────────────────────────────── */}
      {showAuth && <AuthModal onClose={() => setShowAuth(false)} />}

      {/* Innings Highlights modal — fires automatically on innings_summary WS event */}
      {showHighlights && inningsSummary && (
        <InningsHighlights
          summary={inningsSummary}
          onClose={() => setShowHighlights(false)}
        />
      )}

      {/* Floating replay button — lets fans re-open the highlights after dismissal */}
      {inningsSummary && !showHighlights && (
        <button
          className="ih-replay-btn"
          onClick={() => setShowHighlights(true)}
        >
          ✨ Innings Highlights
        </button>
      )}
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MatchApp />
    </AuthProvider>
  );
}
