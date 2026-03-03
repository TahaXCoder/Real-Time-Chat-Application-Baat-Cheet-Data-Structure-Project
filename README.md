# BaatCheet - Real-time Chat Application

A full-stack real-time chat app with a React frontend and an Express/Socket.IO backend. Supports live messaging with username-based login, image sharing, and voice notes. A PowerShell launcher can spin up both services and Cloudflare tunnels for easy sharing.

## Features
- Real-time messaging via Socket.IO
- Username login (no password)
- Voice notes (record and play back)
- Image sharing with size validation
- Online user list with presence count
- Rate limiting to prevent spam
- Responsive UI built with Tailwind CSS

## Tech Stack
- Frontend: React, Socket.IO Client, Tailwind CSS
- Backend: Node.js, Express, Socket.IO
- Optional: MongoDB (dependencies present; not wired up yet)

## Prerequisites
- Node.js 16+ and npm
- (Optional) Cloudflare Tunnel if you want public URLs via the launcher

## Setup
### 1) Install dependencies
```bash
# From repo root
cd frontend && npm install
cd ../server && npm install
```

### 2) Environment configuration
- Frontend: `.env` is generated automatically by `RunChatifyAuto.ps1`.
- Backend: Runs without a .env by default. If you add Mongo or custom ports, create `server/.env` (example):
  ```
  PORT=5001
  MONGODB_URI=your_mongodb_connection_string
  ```

## Running
### Option A: Manual
```bash
# Terminal 1
cd server
npm start   # or npm run dev for nodemon

# Terminal 2
cd frontend
npm start
```
- Backend listens on http://localhost:5001
- Frontend on http://localhost:3000 (or the PORT you set)

### Option B: PowerShell launcher (Windows)
From repo root:
```powershell
./RunChatifyAuto.ps1
```
The script:
- Chooses free ports
- Starts backend and frontend
- Launches Cloudflare tunnels for both
- Prompts you to paste the generated public URLs
- Writes `frontend/.env` with `REACT_APP_SOCKET_URL`

## Project Structure
```
.
├─ frontend/
│  ├─ src/
│  └─ package.json
├─ server/
│  ├─ app.js
│  └─ package.json
├─ RunChatifyAuto.ps1
├─ PROGRESS_REPORT.md
├─ LICENSE
└─ README.md
```

## Scripts
- Frontend: `npm start`, `npm run build`, `npm test`
- Backend: `npm start` (prod), `npm run dev` (nodemon)

## Security Notes
- Do not commit any `.env` files.
- No secrets are currently checked in (verified via searches for common tokens).
- If you add Mongo/JWT, keep credentials in environment variables.

## Screenshots
| Login Screen | Chat Running Screen |
| --- | --- |
| ![Login Screen](./frontend/Screenshots/login%20screen.png) | ![Chat Running Screen](./frontend/Screenshots/running%20screen.jpeg) |

| App Preview |
| --- |
| ![App Preview](./frontend/Screenshots/image.png) |

## License
MIT License. See LICENSE for details.

## Author
Muhammad Taha
- GitHub: https://github.com/TahaXCoder
