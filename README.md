# Real-Time Chat Application

## Live Demo

**[Open Pulse Chat](https://real-time-chat-client-two.vercel.app)**

Register two accounts (use a normal window and an incognito window) to try real-time messaging.

A MERN-based real-time messaging application inspired by the architecture and learning goals of [koolkishan/chat-app-react-nodejs](https://github.com/koolkishan/chat-app-react-nodejs). This is an independently written starter project, not a copy of that repository.

## Features
- Register and log in with password hashing and JWT authentication
- Browse registered users and start one-to-one conversations
- Send and receive messages instantly with Socket.IO
- Persist messages and users in MongoDB
- Conversation history, timestamps, online presence indicator
- Responsive chat interface
- REST API protected by JWT middleware

## Tech stack
React + Vite, Node.js, Express, MongoDB/Mongoose, Socket.IO, JWT, bcryptjs.

## Requirements
Node.js 18+ and MongoDB (local instance or MongoDB Atlas).

## Setup
1. Extract the ZIP and open the project folder.
2. Install dependencies:
   ```bash
   npm install
   npm run install:all
   ```
3. Copy `server/.env.example` to `server/.env` and configure `MONGO_URI` and `JWT_SECRET`.
4. Start MongoDB, then run:
   ```bash
   npm run dev
   ```
5. Open http://localhost:5173

The API runs on http://localhost:5000.

## Environment
`server/.env`
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/realtime_chat
JWT_SECRET=replace_with_a_long_random_secret
CLIENT_URL=http://localhost:5173
```

## Main API routes
- `POST /api/auth/register` — create account
- `POST /api/auth/login` — authenticate
- `GET /api/users` — list other users (JWT required)
- `GET /api/messages/:userId` — conversation history (JWT required)

Socket events:
- `user:online`, `user:offline`
- `message:send`, `message:new`

## Suggested improvements
Add group chats, image/file uploads, read receipts, typing indicators, message search, pagination, password reset, and deployment.

## Project structure
```text
realtime-chat-app/
├── client/       # React frontend
└── server/       # Express API + Socket.IO + MongoDB
```
