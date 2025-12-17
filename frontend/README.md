# BaatCheet Frontend (React)

## Local run (same machine / LAN)
1. Backend (port 5001):
	```powershell
	cd "d:\DS project\Chatify-main\Chatify-main\Chatify\server"
	npm start
	```
2. Frontend (port 3000 by default):
	```powershell
	cd "d:\DS project\Chatify-main\Chatify-main\Chatify\frontend"
	$env:REACT_APP_SOCKET_URL="http://localhost:5001"
	npm start
	```
	- If 3000 is busy, set a port: `$env:PORT="3002"` before `npm start` and open `http://localhost:3002`.

Open http://localhost:3000 (or your chosen port) in two tabs to chat. Backend stays on http://localhost:5001.

## Quick tunnels (share over the internet)
You need `cloudflared.exe` (installed under `C:\Program Files\cloudFlare\cloudflared.exe`). Use one tunnel for backend and one for frontend. Each session gets new URLs.

1) Backend tunnel (keep window open):
```powershell
cd "d:\DS project\Chatify-main\Chatify-main\Chatify\server"
npm start
& "C:\Program Files\cloudFlare\cloudflared.exe" tunnel --url http://localhost:5001
```
Copy the printed https URL (call it BACKEND_URL).

2) Frontend + tunnel (new window):
```powershell
cd "d:\DS project\Chatify-main\Chatify-main\Chatify\frontend"
$env:REACT_APP_SOCKET_URL="https://<BACKEND_URL>"
npm start
& "C:\Program Files\cloudFlare\cloudflared.exe" tunnel --url http://localhost:3000
```
If 3000 is busy, set `$env:PORT="3002"` before `npm start` and tunnel that port instead: `... --url http://localhost:3002`.

3) Share with friends: send the frontend tunnel URL. The frontend will call the backend via `REACT_APP_SOCKET_URL`.

Notes:
- Keep both cloudflared windows open; Ctrl+C stops the tunnels.
- Quick tunnels change URL each run. For stable URLs, create a named tunnel with a Cloudflare account.
- Warnings about cert/origin are expected for quick tunnels and fine for testing.
