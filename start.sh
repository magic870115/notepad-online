#!/bin/sh

echo "[Start] Launching Yjs Hocuspocus server on port 1234..."
node src/collab-server.js &

echo "[Start] Launching Next.js server on port 3000..."
npm run start
