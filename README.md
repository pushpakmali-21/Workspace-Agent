# WorkspaceAgent — Backend API

A production-ready Node.js REST API built with Express and MongoDB.

---

## 📁 Folder Structure

```
workspace-agent/
├── config/
│   ├── db.js               # MongoDB connection via Mongoose
│   └── env.js              # Centralized env variable config
├── controllers/
│   ├── authController.js   # register / login / getMe
│   ├── sessionController.js # joinSession / updateSettings
│   └── userController.js   # Admin user CRUD
├── middleware/
│   ├── auth.js             # JWT protect + role authorize guards
│   └── errorHandler.js     # Global 404 & error middleware
├── models/
│   ├── Session.js          # Session state and hosts
│   └── User.js             # Mongoose schema w/ bcrypt + JWT methods
├── public/
│   └── test-client.html    # Signaling diagnostic tool
├── routes/
│   ├── index.js            # Aggregated API v1 router
│   ├── authRoutes.js       # /api/v1/auth
│   ├── sessionRoutes.js    # /api/v1/sessions
│   └── userRoutes.js       # /api/v1/users
├── socket/                 # Real-time signaling logic
│   ├── handlers/           # Event handlers (offer, answer, join)
│   ├── events.js           # Shared event constants
│   └── signaling.js        # Main Socket.io entry
├── src/
│   ├── app.js              # Express app (middleware + routes)
│   └── server.js           # DB connect + http server + Socket.io
├── tests/
│   └── signaling.test.js   # 13-point integration test suite
├── utils/
│   ├── asyncHandler.js     # Eliminates try/catch boilerplate
│   ├── logger.js           # Lightweight, swappable logger
│   └── sessionCleanup.js   # Background task for expired sessions
├── .env.example            # Environment variable template
├── .gitignore              # node_modules, .env, logs excluded
├── package.json            # Scripts + all dependencies defined
└── README.md
```

---

## 🗺 Project Implementation Roadmap

| Component | Status | Description |
| :--- | :--- | :--- |
| **Backend Auth API** | ✅ Done | User registration, login, and JWT-based security. |
| **Signaling (Socket.io)** | ✅ **Done** | Real-time WebRTC relay for P2P connection logic. |
| **Session Control** | ✅ **Done** | Handshake API for joining and setting permissions. |
| **Electron Agent** | ⚪ Not started | Desktop host app for screen capture & input. |
| **React Web Client** | ⚪ Not started | Premium viewer portal for remote access. |
| **Deployment** | ⚪ Not started | Cloud/Tunneling setup for public demo. |

---

## 🚀 Getting Started

### 1. Clone & Install
```bash
git clone <your-repo-url>
cd workspace-agent
npm install
```

### 2. Configure Environment
```bash
# Copy the template and fill in your values
cp .env.example .env
```

Key variables in `.env`:

| Variable     | Description                        | Default                                    |
|--------------|------------------------------------|--------------------------------------------|
| `PORT`       | Server port                        | `5000`                                     |
| `NODE_ENV`   | Environment mode                   | `development`                              |
| `MONGO_URI`  | MongoDB connection string          | `mongodb://localhost:27017/workspaceagent` |
| `JWT_SECRET` | Secret key for signing JWTs        | *(required — change this!)*               |
| `JWT_EXPIRE` | JWT expiry duration                | `7d`                                       |
| `CORS_ORIGIN`| Allowed frontend origin(s)         | `http://localhost:3000`                    |

### 3. Run the Server
```bash
# Development (with auto-reload via nodemon)
npm run dev

# Production
npm start
```

---

## 🔌 API Endpoints

| Method | Endpoint                   | Access       | Description           |
|--------|----------------------------|--------------|-----------------------|
| GET    | `/health`                  | Public       | Health check          |
| POST   | `/api/v1/auth/register`    | Public       | Register a new user   |
| POST   | `/api/v1/auth/login`       | Public       | Login & get JWT       |
| GET    | `/api/v1/auth/me`          | Private      | Get current user      |
| GET    | `/api/v1/sessions/:key/join`| Public      | Pre-flight key check  |
| PATCH  | `/api/v1/sessions/:key/settings`| Private  | Host-only permission settings |
| GET    | `/api/v1/users`            | Admin only   | List all users        |
| GET    | `/api/v1/users/:id`        | Admin only   | Get a single user     |
| PUT    | `/api/v1/users/:id`        | Admin only   | Update a user         |
| DELETE | `/api/v1/users/:id`        | Admin only   | Delete a user         |

**Authentication:** Pass the JWT as a Bearer token in the `Authorization` header:
```
Authorization: Bearer <your_token>
```

---

## 🧪 Testing
```bash
# Run all tests with coverage
npm test

# Watch mode
npm run test:watch
```

Tests live in `tests/` and use **Jest** + **Supertest**.

---

## 🔍 Linting
```bash
npm run lint        # Check for issues
npm run lint:fix    # Auto-fix issues
```

---

## 🛠️ Tech Stack

| Category   | Technology                          |
|------------|-------------------------------------|
| Runtime    | Node.js ≥ 18                        |
| Framework  | Express.js                          |
| Database   | MongoDB + Mongoose                  |
| Real-time  | Socket.io (v4)                      |
| Auth       | JSON Web Tokens + bcryptjs          |
| Security   | Helmet, CORS                        |
| Logging    | Morgan (HTTP) + custom logger       |
| Testing    | Jest + Supertest                    |
| Dev Tools  | Nodemon, ESLint                     |

---

## 🗓️ Pushing to GitHub

```bash
git remote add origin <YOUR_REPO_URL>
git commit -m "feat: initial backend scaffold"
git push -u origin main
```

---

## 📋 Setup Verification

- ✅ `npm install` — exit code **0**, all dependencies installed
- ✅ `git init` + `git add .` — repository initialized, all files staged
- ✅ `.env` and `node_modules/` excluded via `.gitignore`
