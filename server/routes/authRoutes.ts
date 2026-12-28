import { Router } from 'express';
import multer from 'multer';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync, mkdirSync } from 'node:fs';
import crypto from 'node:crypto';
import { createUser, getUserByUsername, getUserById, updateUserAvatar, type UserRecord } from '../db.js';
import { hashPassword, verifyPassword, signToken, requireAuth, type AuthenticatedRequest } from '../auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const uploadsDir = path.resolve(__dirname, '../uploads');
if (!existsSync(uploadsDir)) mkdirSync(uploadsDir, { recursive: true });

const ALLOWED_MIME = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadsDir),
    filename: (req, file, cb) => {
      const userId = (req as AuthenticatedRequest).auth?.userId ?? 'anon';
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, `${userId}-${crypto.randomUUID()}${ext}`);
    }
  }),
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME.has(file.mimetype)) {
      cb(new Error('Formato de imagen no soportado'));
      return;
    }
    cb(null, true);
  }
});

function toPublicUser(u: Pick<UserRecord, 'id' | 'username' | 'displayName' | 'avatarUrl'>) {
  return { id: u.id, username: u.username, displayName: u.displayName, avatarUrl: u.avatarUrl };
}

export const authRouter = Router();

authRouter.post('/register', async (req, res) => {
  const { username, password, displayName } = req.body ?? {};
  if (typeof username !== 'string' || typeof password !== 'string' || typeof displayName !== 'string') {
    res.status(400).json({ error: 'Faltan campos requeridos' });
    return;
  }

  const cleanUsername = username.trim().toLowerCase();
  const cleanDisplayName = displayName.trim().slice(0, 20);

  if (cleanUsername.length < 3 || cleanUsername.length > 20 || !/^[a-z0-9_]+$/.test(cleanUsername)) {
    res.status(400).json({ error: 'El usuario debe tener 3-20 caracteres (letras, números, _)' });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres' });
    return;
  }
  if (!cleanDisplayName) {
    res.status(400).json({ error: 'El nombre de detective no puede estar vacío' });
    return;
  }
  if (getUserByUsername(cleanUsername)) {
    res.status(409).json({ error: 'Ese usuario ya existe' });
    return;
  }

  try {
    const user: UserRecord = {
      id: crypto.randomUUID(),
      username: cleanUsername,
      passwordHash: await hashPassword(password),
      displayName: cleanDisplayName,
      avatarUrl: null,
      createdAt: Date.now()
    };
    // Dos registros con el mismo usuario al mismo tiempo pasan el chequeo de
    // arriba; el UNIQUE de SQLite es el que decide. Lo traducimos a 409.
    try {
      createUser(user);
    } catch (err) {
      if (err instanceof Error && /UNIQUE/.test(err.message)) {
        res.status(409).json({ error: 'Ese usuario ya existe' });
        return;
      }
      throw err;
    }

    const token = signToken({ userId: user.id, username: user.username });
    res.status(201).json({ token, user: toPublicUser(user) });
  } catch (err) {
    // Sin esto Express responde HTML y el cliente muestra un error genérico.
    console.error('[auth] registro fallido:', err);
    res.status(500).json({ error: 'No se pudo crear la cuenta. Probá de nuevo.' });
  }
});

authRouter.post('/login', async (req, res) => {
  const { username, password } = req.body ?? {};
  if (typeof username !== 'string' || typeof password !== 'string') {
    res.status(400).json({ error: 'Faltan campos requeridos' });
    return;
  }

  const user = getUserByUsername(username.trim().toLowerCase());
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    res.status(401).json({ error: 'Usuario o contraseña incorrectos' });
    return;
  }

  const token = signToken({ userId: user.id, username: user.username });
  res.json({ token, user: toPublicUser(user) });
});

authRouter.get('/me', requireAuth, (req, res) => {
  const user = getUserById((req as AuthenticatedRequest).auth!.userId);
  if (!user) {
    res.status(404).json({ error: 'Usuario no encontrado' });
    return;
  }
  res.json({ user: toPublicUser(user) });
});

authRouter.post('/avatar', requireAuth, upload.single('avatar'), (req, res) => {
  const authReq = req as AuthenticatedRequest;
  if (!req.file) {
    res.status(400).json({ error: 'No se recibió ninguna imagen' });
    return;
  }
  const avatarUrl = `/uploads/${req.file.filename}`;
  updateUserAvatar(authReq.auth!.userId, avatarUrl);
  res.json({ avatarUrl });
});
