const { Server } = require('@hocuspocus/server');
const Y = require('yjs');
const { PrismaClient } = require('@prisma/client');
const { PrismaMariaDb } = require('@prisma/adapter-mariadb');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

// Simple .env parser to get DATABASE_URL in CommonJS standalone node environment
function loadEnv() {
  try {
    const envPath = path.resolve(__dirname, '../.env');
    if (fs.existsSync(envPath)) {
      const content = fs.readFileSync(envPath, 'utf8');
      content.split('\n').forEach(line => {
        const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
        if (match) {
          const key = match[1];
          let value = match[2] || '';
          value = value.trim();
          if (value.startsWith('"') && value.endsWith('"')) {
            value = value.substring(1, value.length - 1);
          } else if (value.startsWith("'") && value.endsWith("'")) {
            value = value.substring(1, value.length - 1);
          }
          process.env[key] = value;
        }
      });
    }
  } catch (err) {
    console.error('[Collab] Failed to load .env file', err);
  }
}

loadEnv();

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error('DATABASE_URL is not set');
}

// Parse database URL
const parsedUrl = new URL(databaseUrl);
const host = parsedUrl.hostname;
const port = parsedUrl.port ? parseInt(parsedUrl.port) : 3306;
const user = parsedUrl.username;
const password = decodeURIComponent(parsedUrl.password);
const database = parsedUrl.pathname.substring(1);

const sslaccept = parsedUrl.searchParams.get('sslaccept');
const sslmode = parsedUrl.searchParams.get('sslmode');
const useSsl = host.includes('tidbcloud.com') ||
                sslaccept !== null ||
                sslmode !== null ||
                parsedUrl.searchParams.get('ssl') === 'true' ||
                process.env.DB_SSL === 'true';

const sslConfig = useSsl
  ? {
      rejectUnauthorized: sslaccept !== 'accept_invalid_certs',
    }
  : undefined;

const adapter = new PrismaMariaDb({
  host,
  port,
  user,
  password,
  database,
  connectionLimit: 5,
  charset: 'utf8mb4',
  ...(sslConfig ? { ssl: sslConfig } : {}),
});

const prisma = new PrismaClient({ adapter });

// Create Hocuspocus Server instance
const server = new Server({
  port: 1234,
  
  // Authentication hook (optional/simplified for development)
  async onConnect(data) {
    console.log(`[Collab] User connected to document: ${data.documentName}`);
  },

  // Load document from MySQL database
  async onLoadDocument(data) {
    const docId = data.documentName;
    console.log(`[Collab] Loading document: ${docId}`);

    try {
      const doc = await prisma.document.findUnique({
        where: { id: docId }
      });

      if (!doc) {
        console.warn(`[Collab] Document ${docId} not found in database.`);
        return data.document;
      }

      // If we have a saved binary Yjs state, apply it
      if (doc.yDocUpdate) {
        console.log(`[Collab] Found binary Yjs update for document ${docId}. Applying...`);
        Y.applyUpdate(data.document, doc.yDocUpdate);
      } else {
        console.log(`[Collab] No Yjs state for document ${docId}. Initializing from contentJson...`);
        // If there is only contentJson, initialize the Yjs doc depending on the type
        const rawContent = doc.contentJson;
        if (rawContent) {
          if (doc.fileType === 'text' || doc.fileType === 'markdown') {
            const ytext = data.document.getText('default');
            ytext.insert(0, rawContent);
          }
          // Note: For tiptap (word) and excel, the clients will initialize Yjs state 
          // automatically on their first connection if the document is empty.
        }
      }
    } catch (err) {
      console.error(`[Collab] Error loading document ${docId}:`, err);
    }

    return data.document;
  },

  // Save document back to MySQL database
  async onStoreDocument(data) {
    const docId = data.documentName;
    console.log(`[Collab] Storing document: ${docId}`);

    try {
      // Encode Yjs state as binary update
      const update = Y.encodeStateAsUpdate(data.document);
      const updateData = {
        yDocUpdate: Buffer.from(update),
        updatedAt: new Date()
      };

      // Extract raw text for plain text or markdown to keep contentJson in sync
      const doc = await prisma.document.findUnique({
        where: { id: docId },
        select: { fileType: true }
      });

      if (doc) {
        if (doc.fileType === 'text' || doc.fileType === 'markdown') {
          const ytext = data.document.getText('default');
          updateData.contentJson = ytext.toString();
        }
      }

      await prisma.document.update({
        where: { id: docId },
        data: updateData
      });

      console.log(`[Collab] Document ${docId} successfully saved to MySQL.`);
    } catch (err) {
      console.error(`[Collab] Error storing document ${docId}:`, err);
    }
  }
});

// Start the server
server.listen().then(() => {
  console.log(`[Collab] Hocuspocus Yjs Collaboration server running on port 1234`);
});
