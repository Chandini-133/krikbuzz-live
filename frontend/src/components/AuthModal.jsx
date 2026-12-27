import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const API = import.meta.env.VITE_API_URL || 'http://localhost:4000';

export default function AuthModal({ onClose }) {
  const { login } = useAuth();
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/signup';
      const body = mode === 'login'
        ? { email: form.email, password: form.password }
        : { email: form.email, password: form.password, name: form.name };

      const res = await fetch(`${API}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Something went wrong');
        return;
      }
      login(data.token, data.user);
      onClose();
    } catch {
      setError('Network error. Is the backend running?');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 1000,
      background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(4px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '16px',
    }} onClick={onClose}>
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: 'var(--card)',
          borderRadius: 16,
          border: '1px solid var(--border)',
          padding: '32px',
          width: '100%',
          maxWidth: '400px',
          boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
        }}
      >
        <style>{`
          .auth-title {
            font-size: 1.5rem;
            font-weight: 800;
            margin-bottom: 6px;
            background: linear-gradient(135deg, var(--accent), #667eea);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
          }
          .auth-sub { font-size: 0.85rem; color: var(--muted); margin-bottom: 24px; }
          .auth-tabs {
            display: flex;
            gap: 0;
            margin-bottom: 24px;
            background: rgba(0,0,0,0.3);
            border-radius: 8px;
            padding: 4px;
          }
          .auth-tab {
            flex: 1;
            padding: 8px;
            border-radius: 6px;
            background: none;
            color: var(--muted);
            font-size: 0.88rem;
            font-weight: 600;
            transition: all 0.2s;
          }
          .auth-tab.active {
            background: var(--accent);
            color: #000;
          }
          .auth-field {
            margin-bottom: 14px;
          }
          .auth-label {
            font-size: 0.78rem;
            color: var(--muted);
            margin-bottom: 6px;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.5px;
          }
          .auth-input {
            width: 100%;
            background: rgba(0,0,0,0.3);
            border: 1px solid var(--border);
            border-radius: 8px;
            padding: 11px 14px;
            color: var(--text);
            font-size: 0.95rem;
            transition: border-color 0.2s;
          }
          .auth-input:focus { border-color: var(--accent); }
          .auth-submit {
            width: 100%;
            padding: 13px;
            border-radius: 8px;
            background: linear-gradient(135deg, var(--accent), #00a884);
            color: #000;
            font-weight: 700;
            font-size: 1rem;
            margin-top: 8px;
          }
          .auth-submit:hover:not(:disabled) {
            transform: translateY(-1px);
            box-shadow: 0 4px 16px rgba(0,212,170,0.3);
          }
          .auth-error {
            padding: 10px 12px;
            background: rgba(255,71,87,0.1);
            border: 1px solid rgba(255,71,87,0.3);
            border-radius: 8px;
            color: var(--red);
            font-size: 0.85rem;
            margin-bottom: 14px;
          }
          .auth-hint {
            font-size: 0.72rem;
            color: var(--muted);
            text-align: center;
            margin-top: 14px;
          }
          .auth-close {
            position: absolute;
            top: 16px; right: 20px;
            background: none;
            color: var(--muted);
            font-size: 1.3rem;
            line-height: 1;
          }
          .auth-close:hover { color: var(--text); }
        `}</style>

        <div style={{ position: 'relative' }}>
          <button className="auth-close" onClick={onClose} style={{
            position: 'absolute', right: 0, top: 0,
            background: 'none', border: 'none', color: 'var(--muted)', fontSize: '1.5rem', cursor: 'pointer'
          }}>×</button>
          <div className="auth-title">🏏 Krikbuzz Live</div>
          <div className="auth-sub">Join millions watching cricket live</div>

          <div className="auth-tabs">
            <button className={`auth-tab${mode === 'login' ? ' active' : ''}`} onClick={() => setMode('login')}>
              Login
            </button>
            <button className={`auth-tab${mode === 'signup' ? ' active' : ''}`} onClick={() => setMode('signup')}>
              Sign Up
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            {mode === 'signup' && (
              <div className="auth-field">
                <div className="auth-label">Name</div>
                <input
                  className="auth-input"
                  type="text"
                  placeholder="Your name"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  required
                />
              </div>
            )}
            <div className="auth-field">
              <div className="auth-label">Email</div>
              <input
                className="auth-input"
                type="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                required
              />
            </div>
            <div className="auth-field">
              <div className="auth-label">Password</div>
              <input
                className="auth-input"
                type="password"
                placeholder="••••••••"
                value={form.password}
                onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                required
                minLength={6}
              />
            </div>

            {error && <div className="auth-error">{error}</div>}

            <button className="auth-submit" type="submit" disabled={loading}>
              {loading ? 'Please wait...' : mode === 'login' ? 'Login' : 'Create Account'}
            </button>
          </form>

          <div className="auth-hint">
            Admin account: admin@krikbuzz.com / any password
          </div>
        </div>
      </div>
    </div>
  );
}
