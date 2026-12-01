# ConnectMeet — Video Conferencing Platform

ConnectMeet is a modern, production-oriented video conferencing web application inspired by Google Meet. It features real-time peer-to-peer WebRTC video and audio calling, application/screen sharing, persistent in-meeting chat, scheduled meetings, meeting history, and JWT authentication.

---

## Key Features

- **Authentication**:
  - Secure registration & login with password hashing via `bcryptjs`.
  - Stateless JSON Web Token (JWT) handling with 7-day expiration.
  - Protected API routes, automatic token injection via Axios interceptors, and 401 token cleanup.

- **Real-Time WebRTC Video Conferencing**:
  - Mesh peer-to-peer audio & video communication with graceful audio-only and receive-only fallbacks.
  - Dynamic participant grid adapting across simultaneous video streams.
  - Individual microphone mute/unmute and camera toggles.
  - STUN and TURN server traversal for strict NAT and firewall environments.
  - ICE candidate queue buffering to prevent race conditions during SDP offer/answer exchanges.

- **Screen Sharing**:
  - Share entire screen, application window, or browser tab via `navigator.mediaDevices.getDisplayMedia`.
  - Zero-renegotiation track hot-swapping using `RTCRtpSender.replaceTrack`.
  - Spotlight hero presentation view with remote presenter detection and filmstrip layout.

- **Real-Time In-Meeting Chat**:
  - Instant group chat inside meetings powered by Socket.io.
  - Persistent message storage in MongoDB with compound indexing on `{ meetingId, timestamp }`.
  - Unread message counter badge on meeting controls when the drawer is closed.
  - Message history hydration when joining late.

- **Meeting Scheduling & History**:
  - Create instant meetings with unique `xxx-yyyy-zzz` meeting codes.
  - Schedule upcoming meetings with custom dates, times, durations, and permissions.
  - Meeting history archive with duration calculation, attendee counts, and status filtering (`completed`, `cancelled`, `active`).
  - Host privilege controls (only host can end meeting for everyone or cancel scheduled sessions).

- **Security & Hardening**:
  - Sliding-window rate limiting for authentication and room creation endpoints.
  - Security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `X-XSS-Protection`).
  - Express `x-powered-by` header disabled.
  - Global React `ErrorBoundary` for runtime UI resilience.
  - Parameter regex validation for meeting IDs.

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite 6, Tailwind CSS 3, Lucide React, React Router DOM 6, Axios, Socket.io-client |
| **Backend** | Node.js (ES Modules), Express 4, Socket.io 4, Mongoose 8, JSON Web Tokens, bcryptjs |
| **Database** | MongoDB / MongoDB Atlas |
| **Real-Time RTC** | WebRTC Mesh P2P, Google STUN, Coturn / Metered TURN compatible |

---

## Repository Structure

```text
ConnectMeet/
├── README.md
├── client/                     # Vite + React Frontend
│   ├── .env.example            # Frontend environment variable template
│   └── src/
│       ├── components/         # VideoGrid, VideoTile, ChatPanel, ControlsBar, ErrorBoundary, etc.
│       ├── context/            # AuthContext, ThemeContext, SocketContext
│       ├── hooks/              # useWebRTC, useChat
│       ├── pages/              # Landing, Login, Register, Dashboard, MeetingRoom, Schedule, History, Profile
│       └── services/           # api, authService, meetingService, messageService, webrtcConfig
└── server/                     # Express & Socket.io Backend
    ├── .env.example            # Backend environment template
    └── src/
        ├── config/             # Database (Mongoose) & Socket.io setup
        ├── controllers/        # authController, meetingController, messageController
        ├── middleware/         # auth (JWT protect), errorMiddleware, security (headers & rateLimit)
        ├── models/             # User, Meeting, Message schemas
        ├── routes/             # authRoutes, meetingRoutes, messageRoutes, healthRoutes
        ├── socket/             # signalingHandler, chatHandler
        └── utils/              # token generator, meetingId generator
```

---

## Quick Start (Local Development)

### Prerequisites
- Node.js (v18+ recommended)
- MongoDB running locally on port 27017 or a MongoDB Atlas connection string

### 1. Backend Setup
```bash
cd server
npm install
cp .env.example .env
npm run dev
```
The server starts on `http://localhost:5000` with WebSocket signaling enabled.

### 2. Frontend Setup
In a separate terminal:
```bash
cd client
npm install
npm run dev
```
The client starts on `http://localhost:5173`.

---

## Environment Variables Reference

### Backend (`server/.env`)
```ini
PORT=5000
NODE_ENV=production
CLIENT_URL=http://localhost:5173
MONGODB_URI=mongodb://localhost:27017/connectmeet
JWT_SECRET=your_super_strong_jwt_secret_key_minimum_32_characters
JWT_EXPIRE=7d
```

### Frontend (`client/.env`)
```ini
# Optional in development (Vite proxies /api and /socket.io to port 5000 automatically)
# In production, set these to your deployed backend URL:
VITE_API_URL=https://your-backend.onrender.com/api
VITE_SOCKET_URL=https://your-backend.onrender.com

# Optional TURN server settings for production NAT traversal:
VITE_TURN_SERVER_URL=turn:turn.yourdomain.com:3478
VITE_TURN_USERNAME=your_turn_username
VITE_TURN_CREDENTIAL=your_turn_password
```

---

## WebRTC NAT Traversal (STUN & TURN)

In local networks, WebRTC establishes direct peer connections using STUN. Across mobile 4G/5G networks, corporate firewalls, and symmetric NAT routers, direct connections may require a **TURN** relay server.

### Configuring a TURN Server in ConnectMeet
ConnectMeet includes built-in Google STUN servers and dynamically attaches TURN credentials configured in your environment:

1. Obtain credentials from a TURN provider (e.g., Metered.ca, Twilio, or self-hosted Coturn).
2. Add your TURN credentials to `client/.env` (or your hosting provider's environment variables):
   ```ini
   VITE_TURN_SERVER_URL=turn:standard.relay.metered.ca:80
   VITE_TURN_USERNAME=your_username
   VITE_TURN_CREDENTIAL=your_credential
   ```
3. Rebuild the frontend (`npm run build`). ConnectMeet will automatically include the TURN server in the ICE servers list.

---

## Production Deployment (Render + MongoDB Atlas)

### 1. Database — MongoDB Atlas
1. Create a free cluster on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Create a database user and allow network access (`0.0.0.0/0`).
3. Copy the connection string: `mongodb+srv://<user>:<password>@cluster.mongodb.net/connectmeet?retryWrites=true&w=majority`.

### 2. Backend — Render Web Service
- **Root Directory**: `server`
- **Build Command**: `npm install`
- **Start Command**: `npm start`
- **Health Check Path**: `/api/health`
- **Environment Variables**: `NODE_ENV=production`, `PORT=5000`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRE=7d`, `CLIENT_URL` (no trailing slash).

### 3. Frontend — Render Static Site
- **Root Directory**: `client`
- **Build Command**: `npm install && npm run build`
- **Publish Directory**: `dist`
- **Environment Variables**: `VITE_API_URL=https://your-backend.onrender.com/api`, `VITE_SOCKET_URL=https://your-backend.onrender.com`
- **Redirects/Rewrites**: Add `/*` ➔ `/index.html` (`Rewrite`) for React Router SPA navigation.

---

## Socket.io Event Protocol

| Event | Direction | Payload | Description |
| :--- | :--- | :--- | :--- |
| `join-meeting` | Client ➔ Server | `{ roomId, user, isMuted, isVideoOff }` | Joins a room and broadcasts peer presence |
| `all-users` | Server ➔ Client | `[ { socketId, user, isMuted, isVideoOff } ]` | Sends existing peers in room to joining participant |
| `user-joined` | Server ➔ Client | `{ socketId, user, isMuted, isVideoOff }` | Alerts peers that a new user entered the room |
| `offer` | Bidirectional | `{ target, sdp, callerUser }` | Relays WebRTC SDP Offer to peer |
| `answer` | Bidirectional | `{ target, sdp }` | Relays WebRTC SDP Answer back to caller |
| `ice-candidate` | Bidirectional | `{ target, candidate }` | Relays ICE candidates between peers |
| `toggle-audio` | Client ➔ Server | `{ roomId, isMuted }` | Notifies room peers of mic mute/unmute |
| `toggle-video` | Client ➔ Server | `{ roomId, isVideoOff }` | Notifies room peers of camera on/off |
| `screen-share-started` | Client ➔ Server | `{ roomId, presenterName }` | Informs room of active screen presentation |
| `screen-share-stopped` | Client ➔ Server | `{ roomId }` | Informs room that presentation has ended |
| `send-message` | Client ➔ Server | `{ roomId, message, senderName, senderId }` | Validates, stores in MongoDB, and broadcasts message |
| `receive-message` | Server ➔ Client | `{ _id, meetingId, sender, senderName, message, timestamp }` | Dispatches chat message to all room members |
| `leave-meeting` | Client ➔ Server | `{ roomId }` | Cleans up peer connection and notifies room |
| `user-left` | Server ➔ Client | `{ socketId, userId }` | Notifies peers to close RTCPeerConnection for departed user |

---

## License
MIT License.
