/**
 * Связка движка с SQLite: загружает данные пользователя и записывает изменения.
 */
import type { DB } from './db.js';
import { tx } from './db.js';
import { Game, GameError, seed, type Data, type Sink, type Table, type Tables, type UserData } from './engine.js';

export interface UserRow {
  id: number; email: string; name: string; password_hash: string; tz: string;
  hero: string | null; equipped: string; heroes: string; story: number; created_at: number;
  role: 'user' | 'admin'; blocked: number; last_seen: number | null; friend_code: string | null;
}

export interface Ctx { db: DB; userId: number; today: string }

// ---------- пользователи ----------

export function findUserByEmail(db: DB, email: string) {
  return db.prepare('SELECT * FROM users WHERE email = ?').get(email) as UserRow | undefined;
}

export function findUser(db: DB, id: number) {
  return db.prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow | undefined;
}

/** Первый зарегистрированный пользователь становится администратором. */
export function createUser(db: DB, data: { email: string; name: string; passwordHash: string; tz: string; today: string; admin?: boolean }): UserRow {
  return tx(db, () => {
    const first = !(db.prepare('SELECT 1 FROM users LIMIT 1').get());
    const now = Date.now();
    const r = db.prepare('INSERT INTO users (email, name, password_hash, tz, created_at, last_seen, role) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(data.email, data.name, data.passwordHash, data.tz, now, now, first || data.admin ? 'admin' : 'user');
    const userId = Number(r.lastInsertRowid);
    seed(loadGame(db, userId, data.today));
    return findUser(db, userId)!;
  });
}

export function updateUser(db: DB, id: number, data: { name?: string; tz?: string; hero?: string }) {
  if (data.name !== undefined) db.prepare('UPDATE users SET name = ? WHERE id = ?').run(data.name, id);
  if (data.tz !== undefined) db.prepare('UPDATE users SET tz = ? WHERE id = ?').run(data.tz, id);
  if (data.hero !== undefined) db.prepare('UPDATE users SET hero = ? WHERE id = ?').run(data.hero, id);
}

export function setPassword(db: DB, id: number, passwordHash: string) {
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(passwordHash, id);
}

export function setRole(db: DB, id: number, role: 'user' | 'admin') {
  db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, id);
}
export function setBlocked(db: DB, id: number, blocked: boolean) {
  db.prepare('UPDATE users SET blocked = ? WHERE id = ?').run(blocked ? 1 : 0, id);
}
/** Отмечает визит не чаще раза в минуту, чтобы не писать в базу на каждый запрос. */
export function touch(db: DB, u: UserRow) {
  const now = Date.now();
  if (!u.last_seen || now - u.last_seen > 60_000) db.prepare('UPDATE users SET last_seen = ? WHERE id = ?').run(now, u.id);
}

// ---------- настройки приложения ----------

export interface AppSettings { registration: boolean; announcement: string }
export function getSettings(db: DB): AppSettings {
  const rows = db.prepare("SELECT key, value FROM app_settings WHERE key IN ('registration', 'announcement')").all() as { key: string; value: string }[];
  const m = new Map(rows.map(r => [r.key, r.value]));
  return { registration: m.get('registration') !== 'closed', announcement: m.get('announcement') ?? '' };
}
export function saveSettings(db: DB, s: Partial<AppSettings>) {
  const put = db.prepare('INSERT INTO app_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');
  if (s.registration !== undefined) put.run('registration', s.registration ? 'open' : 'closed');
  if (s.announcement !== undefined) put.run('announcement', s.announcement);
}

/** Удаляет пользователя; квесты, награды и история удаляются каскадом. */
export function deleteUser(db: DB, id: number) {
  db.prepare('DELETE FROM users WHERE id = ?').run(id);
}

// ---------- преобразование строк ----------

const snake = (s: string) => s.replace(/[A-Z]/g, c => '_' + c.toLowerCase());
const camel = (s: string) => s.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());

const BOOL = new Set(['daily']);
const JSON_COLS = new Set(['checklist']);
const COLUMNS: Record<Table, string[]> = {
  quests: ['title', 'difficulty', 'stat', 'daily', 'days', 'due', 'remindAt', 'goalId', 'checklist', 'sort', 'createdAt'],
  goals: ['title', 'createdAt'],
  completions: ['questId', 'title', 'difficulty', 'stat', 'xp', 'gold', 'day', 'kind', 'ref', 'createdAt', 'hero'],
  rewards: ['title', 'cost', 'createdAt'],
  purchases: ['kind', 'rewardId', 'item', 'title', 'cost', 'day', 'usedDay', 'createdAt'],
};

function encode(key: string, v: unknown): string | number | null {
  if (v === undefined || v === null) return null;
  if (BOOL.has(key)) return v ? 1 : 0;
  if (JSON_COLS.has(key)) return JSON.stringify(v);
  return v as string | number;
}

function decode(row: Record<string, unknown>) {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    if (k === 'user_id') continue;
    const key = camel(k);
    out[key] = BOOL.has(key) ? !!v : JSON_COLS.has(key) && typeof v === 'string' ? JSON.parse(v) : v;
  }
  return out;
}

function sqlSink(db: DB, userId: number): Sink {
  return {
    insert(table, row) {
      const cols = COLUMNS[table];
      const r = row as Record<string, unknown>;
      const res = db.prepare(`INSERT INTO ${table} (user_id, ${cols.map(snake).join(', ')}) VALUES (?, ${cols.map(() => '?').join(', ')})`)
        .run(userId, ...cols.map(c => encode(c, r[c])));
      return Number(res.lastInsertRowid);
    },
    update(table, id, patch) {
      const keys = Object.keys(patch).filter(k => COLUMNS[table].includes(k));
      if (!keys.length) return;
      const p = patch as Record<string, unknown>;
      db.prepare(`UPDATE ${table} SET ${keys.map(k => `${snake(k)} = ?`).join(', ')} WHERE id = ? AND user_id = ?`)
        .run(...keys.map(k => encode(k, p[k])), id, userId);
    },
    remove(table, id) {
      db.prepare(`DELETE FROM ${table} WHERE id = ? AND user_id = ?`).run(id, userId);
    },
    updateUser(patch) {
      if (patch.name !== undefined) db.prepare('UPDATE users SET name = ? WHERE id = ?').run(patch.name, userId);
      if (patch.hero !== undefined) db.prepare('UPDATE users SET hero = ? WHERE id = ?').run(patch.hero, userId);
      if (patch.story !== undefined) db.prepare('UPDATE users SET story = ? WHERE id = ?').run(patch.story ? 1 : 0, userId);
      if (patch.heroes !== undefined) db.prepare('UPDATE users SET heroes = ? WHERE id = ?').run(JSON.stringify(patch.heroes), userId);
      if (patch.equipped !== undefined) db.prepare('UPDATE users SET equipped = ? WHERE id = ?').run(JSON.stringify(patch.equipped), userId);
    },
    addSkill(id) {
      db.prepare('INSERT OR IGNORE INTO user_skills (user_id, skill) VALUES (?, ?)').run(userId, id);
    },
  };
}

function loadData(db: DB, userId: number): Data {
  const u = findUser(db, userId);
  if (!u) throw new GameError(404, 'Пользователь не найден', 'not_found');
  const rows = <T extends Table>(t: T) =>
    (db.prepare(`SELECT * FROM ${t} WHERE user_id = ? ORDER BY id`).all(userId) as Record<string, unknown>[]).map(decode) as unknown as Tables[T][];
  let equipped: UserData['equipped'] = {};
  try { equipped = JSON.parse(u.equipped || '{}'); } catch { /* пусто */ }
  let heroes: string[] = [];
  try { heroes = JSON.parse(u.heroes || '[]'); } catch { /* пусто */ }
  return {
    user: { name: u.name, hero: u.hero, equipped, heroes, story: u.story !== 0 },
    skills: (db.prepare('SELECT skill FROM user_skills WHERE user_id = ?').all(userId) as { skill: string }[]).map(r => r.skill),
    quests: rows('quests'),
    goals: rows('goals'),
    completions: rows('completions'),
    rewards: rows('rewards'),
    purchases: rows('purchases'),
  };
}

export function loadGame(db: DB, userId: number, today: string) {
  return new Game(loadData(db, userId), sqlSink(db, userId), today);
}

/** Выполнить действие в транзакции и вернуть его результат вместе с полным состоянием игры. */
export function play<T extends object>(c: Ctx, action: (g: Game) => T) {
  return tx(c.db, () => {
    const g = loadGame(c.db, c.userId, c.today);
    const frozen = g.settle();
    const result = action(g);
    return { ...result, freezesUsed: frozen, state: g.state() };
  });
}
