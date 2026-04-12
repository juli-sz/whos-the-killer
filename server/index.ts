import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import { registerSocketHandlers } from './socketHandlers.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isProd = process.env.NODE_ENV === 'production';
const clientDist = existsSync(path.resolve(__dirname, '../../client/dist'))
  ? path.resolve(__dirname, '../../client/dist')
  : path.resolve(__dirname, '../client/dist');

function resolveCorsOrigin(): boolean | string | (string | RegExp)[] {
  const raw = process.env.CLIENT_ORIGIN;
  if (raw) {
    return raw.split(',').map(s => s.trim());
  }
  if (isProd) {
    return true;
  }
  return ['http://localhost:5173', 'http://127.0.0.1:5173'];
}

const corsOrigin = resolveCorsOrigin();
const app = express();
app.use(cors({ origin: corsOrigin }));

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: corsOrigin,
    methods: ["GET", "POST"]
  }
});

app.get('/api/health', (_req, res) => {
  res.status(200).send('ok');
});

if (isProd) {
  app.use(express.static(clientDist));
  app.get('{*any}', (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

// Inicializar sockets
io.on("connection", (socket) => {
  registerSocketHandlers(io, socket);
});

const DEFAULT_PORT = isProd ? 3001 : 3002;
const PORT = Number(process.env.PORT) || DEFAULT_PORT;

httpServer.listen(PORT, () => {
  console.log(`Servidor corriendo en el puerto ${PORT}${isProd ? ' (sirviendo el front desde client/dist)' : ''}`);
});