#!/bin/sh

echo "[Start] Launching Yjs Hocuspocus server on port 1234..."
node src/collab-server.js &

echo "[Start] Launching Next.js server on port 3001..."
PORT=3001 HOSTNAME=127.0.0.1 npm run start &

echo "[Start] Launching reverse proxy on port 3000..."
node src/proxy-server.js
