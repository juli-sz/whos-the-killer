import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync, mkdirSync } from 'node:fs';
import Database from 'better-sqlite3';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(__dirname, 'data');
if (!existsSync(dataDir)) mkdirSync(dataDir, { recursive: true });

const db = new Database(path.join(dataDir, 'app.db'));
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    passwordHash TEXT NOT NULL,
    displayName TEXT NOT NULL,
    avatarUrl TEXT,
    createdAt INTEGER NOT NULL
  )
`);

export interface UserRecord {
  id: string;
  username: string;
  passwordHash: string;
  displayName: string;
  avatarUrl: string | null;
  createdAt: number;
}

const insertUserStmt = db.prepare(
  `INSERT INTO users (id, username, passwordHash, displayName, avatarUrl, createdAt)
   VALUES (@id, @username, @passwordHash, @displayName, @avatarUrl, @createdAt)`
);
const getByUsernameStmt = db.prepare('SELECT * FROM users WHERE username = ?');
const getByIdStmt = db.prepare('SELECT * FROM users WHERE id = ?');
const updateAvatarStmt = db.prepare('UPDATE users SET avatarUrl = ? WHERE id = ?');

export function createUser(user: UserRecord): void {
  insertUserStmt.run(user);
}

export function getUserByUsername(username: string): UserRecord | undefined {
  return getByUsernameStmt.get(username) as UserRecord | undefined;
}

export function getUserById(id: string): UserRecord | undefined {
  return getByIdStmt.get(id) as UserRecord | undefined;
}

export function updateUserAvatar(id: string, avatarUrl: string): void {
  updateAvatarStmt.run(avatarUrl, id);
}
