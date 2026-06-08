const http = require('http');
const net = require('net');

const TARGET_WEB_PORT = 3001; // Next.js internally
const TARGET_COLLAB_PORT = 1234; // Yjs collab internally

const server = http.createServer((req, res) => {
  // Inject standard reverse proxy headers for Next.js & Clerk auth verification
  const headers = { ...req.headers };
  if (req.headers.host) {
    headers['x-forwarded-host'] = req.headers.host;
    const parts = req.headers.host.split(':');
    if (parts[1]) {
      headers['x-forwarded-port'] = parts[1];
    }
  }
  const isHttps = req.connection.encrypted || req.headers['x-forwarded-proto'] === 'https';
  headers['x-forwarded-proto'] = isHttps ? 'https' : 'http';

  // Forward HTTP requests to Next.js
  const connector = http.request({
    host: '127.0.0.1',
    port: TARGET_WEB_PORT,
    path: req.url,
    method: req.method,
    headers: headers
  }, (targetRes) => {
    res.writeHead(targetRes.statusCode, targetRes.headers);
    targetRes.pipe(res);
  });
  
  req.pipe(connector);
  
  connector.on('error', (err) => {
    console.error('[Proxy HTTP Error]', err.message);
    res.writeHead(502);
    res.end('Bad Gateway');
  });
});

// Forward WebSocket / upgrade connections
server.on('upgrade', (req, socket, head) => {
  const isCollab = req.url.startsWith('/collab');
  const targetPort = isCollab ? TARGET_COLLAB_PORT : TARGET_WEB_PORT;
  
  // If Yjs collab, rewrite /collab/doc-id to /doc-id before forwarding
  let targetUrl = req.url;
  if (isCollab) {
    targetUrl = req.url.replace(/^\/collab/, '');
    if (targetUrl === '') targetUrl = '/';
  }

  const targetSocket = net.connect(targetPort, '127.0.0.1', () => {
    // Construct the raw HTTP upgrade request
    let rawRequest = `${req.method} ${targetUrl} HTTP/${req.httpVersion}\r\n`;
    for (const [key, value] of Object.entries(req.headers)) {
      rawRequest += `${key}: ${value}\r\n`;
    }
    rawRequest += '\r\n';
    
    targetSocket.write(rawRequest);
    if (head && head.length > 0) {
      targetSocket.write(head);
    }
    
    socket.pipe(targetSocket);
    targetSocket.pipe(socket);
  });
  
  targetSocket.on('error', (err) => {
    console.error('[Proxy WS Target Error]', err.message);
    socket.end();
  });
  
  socket.on('error', (err) => {
    console.error('[Proxy WS Client Error]', err.message);
    targetSocket.end();
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`[Proxy] Reverse proxy server listening on port ${PORT}`);
  console.log(`[Proxy] Routing HTTP and WS to Next.js on port ${TARGET_WEB_PORT}`);
  console.log(`[Proxy] Routing WS /collab to Yjs on port ${TARGET_COLLAB_PORT}`);
});
