<div align="center">

# 💬 ChatsApp

### A Real-Time Messaging App with JWT Auth and WebSockets

*handshake, talk, remember — friends, live messages, and full history*

![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169e1?logo=postgresql&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)

</div>

---

## Overview

**ChatsApp** is a full-stack one-to-one chat application. A **FastAPI** backend handles authentication, the friend graph, and message persistence, while a **WebSocket** channel carries messages in real time. A **Next.js** frontend stores the user's session, renders conversations, and streams new messages as they arrive.

The design separates two concerns cleanly: **stateless REST** for everything that can be a request/response (register, login, search, friend requests, history), and a **stateful WebSocket** for the one thing that must be live — message delivery. A JWT issued at login authenticates both: it travels in the `Authorization` header for REST calls and as a query parameter when opening the socket.

---

## Features

- **JWT authentication** — register and log in; tokens are signed server-side and verified on every protected route and socket connection.
- **Friend system** — search users, send requests, and accept or reject incoming ones. Search automatically hides existing friends and pending requests.
- **Real-time messaging** — messages are pushed instantly to the recipient over WebSocket and echoed back to the sender, with no polling.
- **Persistent history** — every message is written to the database, so past conversations load on demand.

---

## How It Works

The token issued at login is the thread that ties the REST and WebSocket halves together.

```text
     Browser (Next.js)                         FastAPI server
           │                                          │
         login ──────── POST /users/login/ ────────▶ │  verify password
           │◀───────── access_token (JWT) ────────── │  sign + return token
           │           store in localStorage          │
           │                                          │
       open chat ─────── WS /ws/?token=JWT ────────▶ │  decode token
           │                                          │  active_connections[user_id] = socket
           │                                          │
        send msg ──────── { to, content } ────────▶  │  persist message to DB
           │                                          │  ├─ deliver → receiver's socket
           │◀────────── echo back to sender ──────── │  └─ echo    → sender's socket
           │                                          │
```

On the server, every live client is held in an in-memory map, `active_connections: Dict[user_id, WebSocket]`. When a message arrives, the backend saves it, then looks up the receiver's socket to deliver it and echoes the same payload back to the sender so both sides render the message from a single source of truth.

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Backend | FastAPI, WebSockets, SQLAlchemy |
| Database | PostgreSQL |
| Auth | JWT (`python-jose`), password hashing (`passlib` + bcrypt) |
| Frontend | Next.js 15 (App Router), React 19, TypeScript |
| Networking / UX | axios, react-hot-toast |

---

## Repository Structure

```text
chatsapp/
├── back-end/                   # Backend
│   ├── main.py                 # App + all REST/WebSocket endpoints
│   ├── database.py             # SQLAlchemy engine, session, get_db
│   ├── models.py               # Users, Messages, Requests tables
│   ├── schemas.py              # Pydantic request/response models
│   ├── utils.py                # Auth helpers, JWT, live connection registry
│   ├── requirements.txt
│   ├── .env.example
│   └── .gitignore
│
└── front-end/                  # Frontend
    ├── app/
    │   ├── layout.tsx          # Root layout + toast provider
    │   ├── page.tsx            # Chat screen (WebSocket client)
    │   ├── login/page.tsx
    │   ├── register/page.tsx
    │   └── add-friend/page.tsx
    ├── public/
    ├── package.json
    └── ...
```

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/users/register/` | Create a new account |
| `POST` | `/users/login/` | Authenticate, returns a JWT |
| `GET`  | `/users/search/?query=` | Search users (excludes friends & pending requests) |
| `POST` | `/friends-request/{to_id}` | Send a friend request |
| `GET`  | `/friends-requests/incoming/` | List incoming requests |
| `POST` | `/friends-requests/accept/{request_id}` | Accept a request |
| `POST` | `/friends-requests/reject/{request_id}` | Reject a request |
| `GET`  | `/get-friends/` | List the current user's friends |
| `GET`  | `/messages/?friend_id=` | Load conversation history |
| `WS`   | `/ws/?token=` | Real-time message channel |

All REST routes except register and login require a `Bearer` token; the WebSocket validates the token from its query string.

---

## Data Model

| Table | Columns |
|-------|---------|
| `users` | `id`, `name`, `username` (unique), `password` (hashed), `friends` (`int[]`) |
| `messages` | `id`, `sender_id`, `receiver_id`, `content`, `timestamp` |
| `requests` | `id`, `from_id`, `to_id` |

The `friends` column uses a PostgreSQL integer array, so a PostgreSQL database is required.

---

## Getting Started

### Prerequisites

- Python 3.10+
- Node.js 18+
- A running PostgreSQL instance

### 1. Backend

```bash
cd back-end
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt

cp .env.example .env
uvicorn main:app --reload
```

Set these in `.env`:

```
DATABASE_URL=postgresql://user:password@localhost:5432/chatsapp
SECRET_KEY=your-long-random-secret
```

The API runs at `http://localhost:8000`, with interactive docs at `http://localhost:8000/docs`. Tables are created automatically on first run.

### 2. Frontend

```bash
cd front-end
npm install
npm run dev
```

The app runs at `http://localhost:3000` and expects the backend on port `8000`.
