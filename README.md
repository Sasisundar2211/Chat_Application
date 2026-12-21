# GupShup — Real-time Chat Application

[![CI](https://github.com/Sasisundar2211/Chat_Application/actions/workflows/ci.yml/badge.svg)](https://github.com/Sasisundar2211/Chat_Application/actions/workflows/ci.yml)

A full-stack real-time chat app: friends, direct messages, profile pictures,
email verification — and AI reply suggestions on top.

```
┌────────────┐   REST + WebSocket (Pusher, private channels)   ┌────────────┐
│  React 18  │ ◄────────────────────────────────────────────► │  Express   │
│  Vite 5+   │                                                │  MongoDB   │
│  pusher-js │ ── auth: POST /pusher/auth (JWT) ─────────────► │  Mongoose  │
└────────────┘                                                └────────────┘
```

## Features

- **Accounts** — signup with email verification (SMTP), login, JWT sessions (7-day expiry), bcrypt password hashing (cost 12)
- **Friends** — full-text search, friend requests with accept/reject, realtime notifications
- **Chat** — 1:1 messaging with deterministic conversation ids, realtime delivery over **private** Pusher channels (server-authorized), polling fallback when websockets are not configured
- **Media** — profile picture upload (type + size validated, server-generated filenames, old picture cleanup)
- **AI** — ✨ *AI suggest* button that drafts a reply from the recent conversation via any OpenAI-compatible API (optional)
- **Hardening** — Helmet security headers, CORS allow-list, rate limiting (global + strict on auth), input validation everywhere, no secrets in source, JSON-only errors, password field `select: false`

## 🧠 On-device Edge AI

The app ships a real Edge-AI pipeline — inference runs **in the browser**,
no API key, no cloud call, no message ever leaves the device:

| Layer | Technology |
| --- | --- |
| Runtime | **Transformers.js v4** + **ONNX Runtime Web** (WASM SIMD, WebGPU detected) |
| Model | `Xenova/all-MiniLM-L6-v2` · int8 · 384-dim · ~23 MB, CDN-cached after first load |
| Indexing | Incremental per-message vector cache (only new messages are embedded, batched ×32) |
| Ranking | Cosine similarity over L2-normalized embeddings (`src/ai/ranking.js`) |
| State | `useSyncExternalStore` external store — live telemetry (download %, load ms, query ms) with zero effect wiring |

**Where you see it in the UI**

- **🧠 Edge AI panel** (left sidebar): status pill with live model
  telemetry, a *search-by-meaning* box over the open conversation with
  per-result similarity bars, and a download-progress bar on first use.
- **⚡ Edge button** (send bar): retrieval-based smart reply — embeds the
  other side's last message and ranks *your* past messages as candidate
  replies, entirely on-device. The **✨ AI** button is the cloud path
  (server-side LLM via `OPENAI_API_KEY`), so both paradigms sit side by side.

```bash
cd frontend
npm run demo:ai    # offline demo of the ranking engine (no model download needed)
```

The demo exercises the exact `ranking.js` module the app ships with, using a
deterministic hashed bag-of-words stand-in embedder (model weights are
fetched by the end user's browser at runtime, so CI cannot download them).

## Project structure

```
├── backend/            Express API
│   ├── app.js          express app (routes, middleware, error handler)
│   ├── index.js        entry point (env validation, DB, listen)
│   ├── controllers/    route handlers
│   ├── routes/         route definitions (+ asyncHandler wrapping)
│   ├── middlewares/    auth (JWT), multer uploads, rate limits
│   ├── modals/         Mongoose schemas
│   ├── services/       Pusher client (lazy, optional)
│   ├── utils/          ids, tokens, asyncHandler
│   └── test/           node:test suite (no database required)
├── frontend/           React + Vite SPA
│   ├── src/App.jsx     app state, API client, realtime wiring
│   ├── src/ai/         Edge-AI engine (embeddings, index, ranking)
│   ├── src/components/ UI components
│   ├── scripts/        offline ranking demo (npm run demo:ai)
│   └── eslint.config.js
├── docs/               static GitHub Pages project page
└── .github/workflows/  CI (tests, lint, build) + Pages deploy
```

## Quick start

Requires **Node.js ≥ 20.19** (Node 22 recommended) and a MongoDB instance.

### 1. Backend

```bash
cd backend
cp .env.example .env        # then edit it (at minimum: DATABASE_URL, JWT_SECRET)
npm install
npm run dev                 # node --watch index.js  →  http://localhost:8000
```

Generate a secret for `JWT_SECRET` with `openssl rand -hex 32`.

**Minimum `.env` for local development:**

```ini
DATABASE_URL=mongodb://127.0.0.1:27017/gupshup
JWT_SECRET=<long-random-string>
```

Without `EMAIL_*` the server runs in **dev mode**: new accounts are
auto-verified and no email is sent. Without `PUSHER_*` the realtime layer is
disabled (the frontend polls instead). Without `OPENAI_API_KEY` the AI
endpoint answers `501` and the UI shows a friendly error.

### 2. Frontend

```bash
cd frontend
cp .env.example .env        # defaults work for local dev
npm install
npm run dev                 # → http://localhost:5173
```

The dev server proxies API calls (`/auth`, `/messages`, `/friends`,
`/pusher`, `/uploads`) to `http://127.0.0.1:8000`, so no CORS setup is needed
during development. For a deployed frontend set `VITE_API_URL` at build time.

## Configuration reference

### Backend (`backend/.env`)

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | ✅ | MongoDB connection string |
| `JWT_SECRET` | ✅ | Token signing secret (`openssl rand -hex 32`) |
| `PORT` | – | API port (default `8000`) |
| `API_URL` | – | Absolute API URL used in verification emails |
| `CLIENT_URL` | – | Frontend origin(s) for CORS + verification redirect |
| `EMAIL_HOST/PORT/USER/PASS/FROM` | – | SMTP settings; empty = dev mode (auto-verify) |
| `PUSHER_APP_ID/KEY/SECRET/CLUSTER` | – | Realtime; empty = polling fallback |
| `OPENAI_API_KEY/API_URL/MODEL` | – | AI suggestions (any OpenAI-compatible endpoint) |

### Frontend (`frontend/.env`)

| Variable | Purpose |
| --- | --- |
| `VITE_API_URL` | API base URL; empty string = same-origin (dev proxy) |
| `VITE_PUSHER_KEY` / `VITE_PUSHER_CLUSTER` | Realtime credentials; empty = polling |

## API overview

All responses are JSON: `{ "success": boolean, ... }`. Auth endpoints and
everything under `/messages`, `/friends`, `/pusher` require
`Authorization: Bearer <token>`.

| Method | Route | Description |
| --- | --- | --- |
| GET | `/` | Health check |
| POST | `/auth/login` | Email + password → JWT (rate-limited) |
| POST | `/auth/signup` | Create account → sends verification email (rate-limited) |
| POST | `/auth/resend-activation` | Resend verification email, never leaks account existence |
| GET | `/auth/activate-account/:token` | Verify email, redirects to the frontend |
| POST | `/auth/upload/profile-pic` | multipart `profilepic` (png/jpeg/webp/gif ≤ 5 MB) |
| POST | `/messages/send-message` | `{ message, reciever }` — friends only, ≤ 2000 chars |
| GET | `/messages/get-message/:reciever` | Conversation history (participant only) |
| POST | `/messages/ai-suggest` | `{ reciever }` → `{ suggestion }` (501 if not configured) |
| POST | `/friends/search-friend` | `{ query }` → up to 20 users (passwords never returned) |
| POST | `/friends/add-friend/:friendid` | Send friend request |
| GET | `/friends/all-friends` · `/friends/all-pending` | List relationships |
| POST | `/friends/accept-request/:docid` · `/reject-request/:docid` | Pending-only transitions |
| POST | `/pusher/auth` | Private-channel authorization (`private-user-*`, `private-conversation-*`) |

## Testing

```bash
cd backend && npm test      # node:test — 42 tests, no MongoDB needed
cd frontend && npm run lint # ESLint 9 (flat config), zero warnings allowed
cd frontend && npm run build
```

CI (`.github/workflows/ci.yml`) runs all three on every push and PR to
`main`. The Pages deploy workflow publishes `docs/`.

## Security model (short version)

- Secrets live only in environment variables; nothing sensitive is committed.
- Passwords: bcrypt (cost 12), stored with `select: false`.
- Tokens: HS256, 7-day expiry, activation tokens are purpose-scoped and expire in 24 h.
- Realtime: every message/friend event goes to a **private** channel; the
  server authorizes each socket against the caller's identity on `/pusher/auth`.
- Uploads: image MIME allow-list + 5 MB cap + random server-side filenames
  (no client-controlled paths), served with `nosniff` via Helmet.
- Rate limits: 300 req/15 min global, 20/15 min on auth, 15/min on AI.
- Login answers identically for unknown email and wrong password.

## License

ISC — see [LICENSE](LICENSE).
