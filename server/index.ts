import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import express, { type ErrorRequestHandler } from 'express';
import { createServer } from 'http';
import { Server, type DefaultEventsMap } from 'socket.io';
import cors from 'cors';
import { registerSocketHandlers } from './socketHandlers.js';
import { authRouter, uploadsDir } from './routes/authRoutes.js';
import { verifyToken } from './auth.js';
import { getUserById } from './db.js';
import type { SocketData } from './types.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isProd = process.env.NODE_ENV === 'production';
// El front compilado vive en web/dist (antes client/dist). Se prueban las dos
// rutas porque en dev corre desde server/ y en prod desde server/dist/.
const clientDist = existsSync(path.resolve(__dirname, '../../web/dist'))
  ? path.resolve(__dirname, '../../web/dist')
  : path.resolve(__dirname, '../web/dist');

function resolveCorsOrigin(): boolean | string | (string | RegExp)[] {
  const raw = process.env.CLIENT_ORIGIN;
  if (raw) {
    return raw.split(',').map(s => s.trim());
  }
  if (isProd) {
    return true;
  }
  // Origenes de desarrollo:
  //   5173 → Vite (web)
  //   8081 → Expo dev server (mobile en target web / Expo Go)
  //   github.io → probar el front publicado contra este backend local
  // Las apps nativas no aplican CORS, pero Expo en web si.
  return [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:8081',
    'http://127.0.0.1:8081',
    'https://juli-sz.github.io'
  ];
}

const corsOrigin = resolveCorsOrigin();
const app = express();
app.use(cors({ origin: corsOrigin }));
app.use(express.json());

const httpServer = createServer(app);
const io = new Server<DefaultEventsMap, DefaultEventsMap, DefaultEventsMap, SocketData>(httpServer, {
  cors: {
    origin: corsOrigin,
    methods: ["GET", "POST"]
  }
});

app.get('/api/health', (_req, res) => {
  res.status(200).send('ok');
});

app.use('/uploads', express.static(uploadsDir));
app.use('/api/auth', authRouter);

// Traduce errores de multer (ej. archivo demasiado grande) a JSON en vez de HTML
const authErrorHandler: ErrorRequestHandler = (err, _req, res, next) => {
  if (res.headersSent) return next(err);
  res.status(400).json({ error: err instanceof Error ? err.message : 'Solicitud inválida' });
};
app.use('/api/auth', authErrorHandler);

if (isProd) {
  app.use(express.static(clientDist));
  app.get('{*any}', (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

// Autenticación de sockets: exige un JWT válido antes de aceptar la conexión
io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  const payload = typeof token === 'string' ? verifyToken(token) : null;
  const user = payload ? getUserById(payload.userId) : undefined;
  if (!user) {
    next(new Error('unauthorized'));
    return;
  }
  socket.data.user = { id: user.id, username: user.username, displayName: user.displayName, avatarUrl: user.avatarUrl };
  next();
});

// Inicializar sockets
io.on("connection", (socket) => {
  registerSocketHandlers(io, socket);
});

const DEFAULT_PORT = isProd ? 3001 : 3002;
const PORT = Number(process.env.PORT) || DEFAULT_PORT;

httpServer.listen(PORT, () => {
  console.log(`Servidor corriendo en el puerto ${PORT}${isProd ? ' (sirviendo el front desde web/dist)' : ''}`);
});