import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { randomBytes, createHash, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { communities } from './catalog.mjs';

export const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Kolkata' });
export const token = () => randomBytes(32).toString('hex');
export const digest = (value) => createHash('sha256').update(value).digest('hex');
export const uid = randomUUID;
export function ensure(ok, message = 'You do not have permission for this action.', status = 403) {
  if (!ok) throw Object.assign(new Error(message), { status });
}
const derive = promisify(scrypt);
export async function hash(password, salt = token()) {
  const bytes = await derive(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 });
  return salt + ':' + bytes.toString('hex');
}
export async function verify(password, stored) {
  const actual = await hash(password, stored?.split(':')[0]);
  return !!stored && timingSafeEqual(Buffer.from(actual), Buffer.from(stored));
}
mkdirSync('.data', { recursive: true });
const db = new DatabaseSync(process.env.CAMPUS_DB || '.data/campus.sqlite');
db.exec(`
 PRAGMA journal_mode=WAL;
 PRAGMA foreign_keys=ON;
 PRAGMA busy_timeout=5000;
 CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,email TEXT UNIQUE,role TEXT,profile TEXT,password TEXT,suspended INTEGER DEFAULT 0,reset TEXT,expires INTEGER);
 CREATE TABLE IF NOT EXISTS sessions(key TEXT PRIMARY KEY,user TEXT REFERENCES users ON DELETE CASCADE,expires INTEGER);
 CREATE TABLE IF NOT EXISTS records(id TEXT PRIMARY KEY,kind TEXT,body TEXT);
 CREATE TABLE IF NOT EXISTS members(club TEXT REFERENCES records ON DELETE CASCADE,user TEXT REFERENCES users ON DELETE CASCADE,joined TEXT,PRIMARY KEY(club,user));
 CREATE TABLE IF NOT EXISTS saves(event TEXT,user TEXT REFERENCES users ON DELETE CASCADE,PRIMARY KEY(event,user));
 CREATE TABLE IF NOT EXISTS registrations(event TEXT REFERENCES records ON DELETE CASCADE,user TEXT REFERENCES users ON DELETE CASCADE,details TEXT,checked TEXT,PRIMARY KEY(event,user));
 CREATE TABLE IF NOT EXISTS hackathon_claims(
  id TEXT PRIMARY KEY, student TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event TEXT NOT NULL, title TEXT NOT NULL, proof TEXT NOT NULL, submitted TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
  credits INTEGER NOT NULL DEFAULT 0 CHECK(credits BETWEEN 0 AND 10),
  reviewed TEXT, reviewer TEXT, UNIQUE(student,event)
 );
 CREATE TABLE IF NOT EXISTS notes(id TEXT PRIMARY KEY,user TEXT REFERENCES users ON DELETE CASCADE,message TEXT,created TEXT,seen INTEGER DEFAULT 0);
 CREATE INDEX IF NOT EXISTS inbox ON notes(user,created);
`);
export const run = (sql, ...args) => db.prepare(sql).run(...args);
export const one = (sql, ...args) => db.prepare(sql).get(...args);
export const all = (sql, ...args) => db.prepare(sql).all(...args);
export function atomic(fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}
export const get = (id) => JSON.parse(one('SELECT body FROM records WHERE id=?', id)?.body ?? 'null');
export const list = (kind) =>
  all('SELECT body FROM records WHERE kind=? ORDER BY rowid DESC', kind).map((r) => JSON.parse(r.body));
export const save = (kind, data) =>
  run(
    'INSERT INTO records VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET body=excluded.body',
    data.id,
    kind,
    JSON.stringify(data),
  );
export const defaults = {
  id: 'settings',
  studentLogin: true,
  coordinatorLogin: true,
  studentRegistration: true,
  coordinatorRegistration: true,
  contact: '',
};
atomic(() => {
  if (!get('settings')) {
    for (const c of communities) save('club', c);
    save('settings', defaults);
  }
});
export function notify(user, message) {
  if (user === 'campus') {
    for (const a of all("SELECT id FROM users WHERE role='admin'")) notify(a.id, message);
    return;
  }
  run(
    'INSERT INTO notes(id,user,message,created) SELECT ?,id,?,? FROM users WHERE id=?',
    uid(),
    message,
    new Date().toISOString(),
    user,
  );
}
export const account = (row) =>
  row
    ? {
        ...JSON.parse(row.profile),
        id: row.id,
        role: row.role,
        email: row.email,
        suspended: !!row.suspended,
      }
    : null;
export function resetCode(id) {
  const code = randomBytes(12).toString('hex');
  run('UPDATE users SET reset=?,expires=? WHERE id=?', digest(code), Date.now() + 900000, id);
  return code;
}

