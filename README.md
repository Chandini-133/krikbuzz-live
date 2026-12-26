# 🏏 Krikbuzz Live

A real-time cricket match centre with AI commentary, WebSocket fan-out, predictions, leaderboard, fan chat, and "Ask the Match" AI.

## Architecture

```
krickbuzz-live1/
├── backend/          # Node.js + Express + WebSocket
│   └── src/
│       ├── index.js          # Entry point, HTTP + WS server
│       ├── models/store.js   # In-memory data store
│       ├── middleware/auth.js # JWT auth
│       ├── routes/
│       │   ├── auth.js       # POST /api/auth/signup|login
│       │   └── matches.js    # Match, balls, predictions, chat, ask
│       └── services/
│           ├── simulator.js  # Ball simulator (every 3s, loops forever)
│           ├── wsHub.js      # WebSocket hub with reconnect replay
│           └── ai.js         # Commentary + Ask the Match AI
└── frontend/         # React + Vite
    └── src/
        ├── App.jsx
        ├── context/AuthContext.jsx
        ├── hooks/useWebSocket.js
        ├── hooks/useNotifications.js
        └── components/
            ├── Navbar.jsx
            ├── Scoreboard.jsx
            ├── BallFeed.jsx
            ├── Predictions.jsx
            ├── Leaderboard.jsx
            ├── FanChat.jsx
            ├── AskMatch.jsx
            └── AuthModal.jsx
```

## Quick Start

### 1. Install dependencies

```powershell
# Backend
cd backend
npm install

# Frontend (new terminal)
cd frontend
npm install
```

### 2. Start the backend

```powershell
cd backend
npm run dev
```

Backend runs on **http://localhost:4000**

### 3. Start the frontend

```powershell
cd frontend
npm run dev
```

Frontend runs on **http://localhost:5173**

## API Contract

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/health` | — | `{ "status": "ok" }` |
| POST | `/api/auth/signup` | — | `{ email, password, name }` → `{ token, user }` |
| POST | `/api/auth/login` | — | `{ email, password }` → `{ token, user }` |
| GET | `/api/matches` | — | List all matches |
| GET | `/api/matches/:id` | — | Match detail |
| GET | `/api/matches/:id/balls?since=<seq>` | — | All balls after seq |
| GET | `/api/matches/:id/leaderboard` | — | Prediction leaderboard |
| POST | `/api/matches/:id/predictions` | Bearer | `{ innings, over, bucket }` |
| POST | `/api/matches/:id/chat` | Bearer | `{ text }` — rate limited 5/10s |
| GET | `/api/matches/:id/chat` | — | Last 100 messages |
| POST | `/api/matches/:id/ask` | Bearer | `{ question }` → `{ answer }` |
| POST | `/api/matches/:id/simulate` | Admin | Admin-only trigger |

### WebSocket

```
ws://localhost:4000/ws?matchId=<id>&since=<seq>&token=<jwt>
```

- Each ball arrives as `{ type: "ball", seq: N, data: { ... } }`
- Chat messages arrive as `{ type: "chat", data: { ... } }`
- Reconnecting client sends `since=<lastSeq>` to replay missed balls

## Features

### Mandatory (M1–M7)
- **M1 Auth** — JWT signup/login, fan & admin roles
- **M2 Live feed** — Every delivery stored with sequence number, scorecard with runs/wickets/overs/run-rate
- **M3 Realtime** — WebSocket fan-out within 1s; reconnecting client replays missed balls in order
- **M4 Predictions** — Predict runs bucket (0-5 / 6-10 / 11+) per over, locked when over starts, live leaderboard
- **M5 Fan chat** — Rate limited 5 messages / 10 seconds, AI keyword moderation (HTTP 422 on block)
- **M6 AI** — One-line commentary per ball from ball data only; grounded Q&A via "Ask the Match"
- **M7 Product quality** — Mobile-first responsive UI, loading states, error handling

### Bonus Feature Added: Push Notifications 🔔
Fans can enable browser push notifications for **wickets** and **sixes**. Click the 🔕 button in the navbar to allow notifications — the browser will prompt for permission. When a wicket falls or a six is hit, a notification fires even if the tab is backgrounded.

## Admin Account

Sign up with email `admin@krikbuzz.com` to get the admin role automatically.

## Tech Stack

- **Backend**: Node.js, Express, `ws` (WebSocket), `jsonwebtoken`, `bcryptjs`
- **Frontend**: React 18, Vite, vanilla CSS (no framework)
- **Storage**: In-memory (swap `src/models/store.js` for Postgres/MongoDB)
- **AI**: Rule-based commentary + grounded Q&A (swap `src/services/ai.js` for Gemini/OpenRouter)
