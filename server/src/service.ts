/**
 * Связка движка с PostgreSQL: загружает данные пользователя и записывает изменения.
 */
import type { DB, Sql } from './db.js';
import { Game, GameError, memorySink, seed, type Data, type Sink, type Table, type Tables, type UserData } from './engine.js';

export interface UserRow {
  id: number; email: string; name: string; password_hash: string; tz: string;
  hero: string | null; equipped: string; heroes: string; story: number; created_at: number;
  role: 'user' | 'admin'; blocked: number; last_seen: number | null; friend_code: string | null;
}

export interface Ctx { db: DB; userId: number; today: string }

// ---------- пользователи ----------

export function findUserByEmail(db: Sql, email: string) {
  return db.get<UserRow>('SELECT * FROM users WHERE email = ?', email);
}

export function findUser(db: Sql, id: number) {
  return db.get<UserRow>('SELECT * FROM users WHERE id = ?', id);
}

/** Первый зарегистрированный пользователь становится администратором. */
export function createUser(db: DB, data: { email: string; name: string; passwordHash: string; tz: string; today: string; admin?: boolean }): Promise<UserRow> {
  return db.tx(async t => {
    // Блокировка, чтобы две одновременные первые регистрации не стали обе администраторами.
    await t.exec('LOCK TABLE users IN SHARE ROW EXCLUSIVE MODE');
    const first = !(await t.get('SELECT 1 FROM users LIMIT 1'));
    const now = Date.now();
    const r = await t.get<{ id: number }>('INSERT INTO users (email, name, password_hash, tz, created_at, last_seen, role) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id',
      data.email, data.name, data.passwordHash, data.tz, now, now, first || data.admin ? 'admin' : 'user');
    await runGame(t, r!.id, data.today, g => seed(g));
    return (await findUser(t, r!.id))!;
  });
}

export async function updateUser(db: Sql, id: number, data: { name?: string; tz?: string; hero?: string }) {
  if (data.name !== undefined) await db.run('UPDATE users SET name = ? WHERE id = ?', data.name, id);
  if (data.tz !== undefined) await db.run('UPDATE users SET tz = ? WHERE id = ?', data.tz, id);
  if (data.hero !== undefined) await db.run('UPDATE users SET hero = ? WHERE id = ?', data.hero, id);
}

export async function setPassword(db: Sql, id: number, passwordHash: string) {
  await db.run('UPDATE users SET password_hash = ? WHERE id = ?', passwordHash, id);
}

export async function setRole(db: Sql, id: number, role: 'user' | 'admin') {
  await db.run('UPDATE users SET role = ? WHERE id = ?', role, id);
}
export async function setBlocked(db: Sql, id: number, blocked: boolean) {
  await db.run('UPDATE users SET blocked = ? WHERE id = ?', blocked ? 1 : 0, id);
}
/** Отмечает визит не чаще раза в минуту, чтобы не писать в базу на каждый запрос. */
export async function touch(db: Sql, u: UserRow) {
  const now = Date.now();
  if (!u.last_seen || now - u.last_seen > 60_000) await db.run('UPDATE users SET last_seen = ? WHERE id = ?', now, u.id);
}

// ---------- настройки приложения ----------

export interface AppSettings { registration: boolean; announcement: string }
export async function getSettings(db: Sql): Promise<AppSettings> {
  const rows = await db.all<{ key: string; value: string }>("SELECT key, value FROM app_settings WHERE key IN ('registration', 'announcement')");
  const m = new Map(rows.map(r => [r.key, r.value]));
  return { registration: m.get('registration') !== 'closed', announcement: m.get('announcement') ?? '' };
}
export async function saveSettings(db: Sql, s: Partial<AppSettings>) {
  const put = (key: string, value: string) =>
    db.run('INSERT INTO app_settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value', key, value);
  if (s.registration !== undefined) await put('registration', s.registration ? 'open' : 'closed');
  if (s.announcement !== undefined) await put('announcement', s.announcement);
}

/** Удаляет пользователя; квесты, награды и история удаляются каскадом. */
export async function deleteUser(db: Sql, id: number) {
  await db.run('DELETE FROM users WHERE id = ?', id);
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
const TABLES = Object.keys(COLUMNS) as Table[];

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

// ---------- запись изменений ----------

/**
 * Движок синхронный и сразу ждёт id новой строки, а запросы к PostgreSQL асинхронные.
 * Поэтому id заранее берутся из последовательностей таблиц (по нескольку штук),
 * а изменения копятся и записываются после того, как действие отработало.
 * Если заготовленных id не хватило, действие повторяется с запасом побольше.
 */
type Op = (t: Sql) => Promise<unknown>;
class NeedIds extends Error { constructor(readonly table: Table) { super(`need ids for ${table}`); } }

function bufferedSink(userId: number, pool: Record<Table, number[]>, ops: Op[]): Sink {
  const setUser = (col: string, v: string | number | null) =>
    ops.push(t => t.run(`UPDATE users SET ${col} = ? WHERE id = ?`, v, userId));
  return {
    insert(table, row) {
      const id = pool[table].shift();
      if (id === undefined) throw new NeedIds(table);
      const cols = COLUMNS[table];
      const r = row as Record<string, unknown>;
      const values = cols.map(c => encode(c, r[c]));
      ops.push(t => t.run(`INSERT INTO ${table} (id, user_id, ${cols.map(snake).join(', ')}) VALUES (?, ?, ${cols.map(() => '?').join(', ')})`, id, userId, ...values));
      return id;
    },
    update(table, id, patch) {
      const keys = Object.keys(patch).filter(k => COLUMNS[table].includes(k));
      if (!keys.length) return;
      const p = patch as Record<string, unknown>;
      const values = keys.map(k => encode(k, p[k]));
      ops.push(t => t.run(`UPDATE ${table} SET ${keys.map(k => `${snake(k)} = ?`).join(', ')} WHERE id = ? AND user_id = ?`, ...values, id, userId));
    },
    remove(table, id) {
      ops.push(t => t.run(`DELETE FROM ${table} WHERE id = ? AND user_id = ?`, id, userId));
    },
    updateUser(patch) {
      if (patch.name !== undefined) setUser('name', patch.name);
      if (patch.hero !== undefined) setUser('hero', patch.hero);
      if (patch.story !== undefined) setUser('story', patch.story ? 1 : 0);
      if (patch.heroes !== undefined) setUser('heroes', JSON.stringify(patch.heroes));
      if (patch.equipped !== undefined) setUser('equipped', JSON.stringify(patch.equipped));
    },
    addSkill(id) {
      ops.push(t => t.run('INSERT INTO user_skills (user_id, skill) VALUES (?, ?) ON CONFLICT DO NOTHING', userId, id));
    },
  };
}

async function reserveIds(t: Sql, table: Table, n: number): Promise<number[]> {
  const rows = await t.all<{ id: number }>(`SELECT nextval(pg_get_serial_sequence('${table}', 'id'))::int AS id FROM generate_series(1, ?)`, n);
  return rows.map(r => r.id);
}

async function loadData(db: Sql, userId: number): Promise<Data> {
  const u = await findUser(db, userId);
  if (!u) throw new GameError(404, 'Пользователь не найден', 'not_found');
  const rows = async <T extends Table>(t: T) =>
    (await db.all(`SELECT * FROM ${t} WHERE user_id = ? ORDER BY id`, userId)).map(decode) as unknown as Tables[T][];
  let equipped: UserData['equipped'] = {};
  try { equipped = JSON.parse(u.equipped || '{}'); } catch { /* пусто */ }
  let heroes: string[] = [];
  try { heroes = JSON.parse(u.heroes || '[]'); } catch { /* пусто */ }
  const [skills, quests, goals, completions, rewards, purchases] = await Promise.all([
    db.all<{ skill: string }>('SELECT skill FROM user_skills WHERE user_id = ?', userId),
    rows('quests'), rows('goals'), rows('completions'), rows('rewards'), rows('purchases'),
  ]);
  return {
    user: { name: u.name, hero: u.hero, equipped, heroes, story: u.story !== 0 },
    skills: skills.map(r => r.skill),
    quests, goals, completions, rewards, purchases,
  };
}

/** Игра только для чтения (профиль, карточки друзей, напоминания): изменения никуда не пишутся. */
export async function loadGame(db: Sql, userId: number, today: string) {
  const data = await loadData(db, userId);
  return new Game(data, memorySink(data), today);
}

/**
 * Выполнить действие над игрой внутри транзакции `t` и записать изменения.
 * Строка пользователя блокируется, чтобы параллельные запросы одного игрока шли по очереди.
 */
async function runGame<T>(t: Sql, userId: number, today: string, action: (g: Game) => T): Promise<{ game: Game; result: T }> {
  await t.get('SELECT id FROM users WHERE id = ? FOR UPDATE', userId);
  const want = Object.fromEntries(TABLES.map(x => [x, 0])) as Record<Table, number>;
  const pool = Object.fromEntries(TABLES.map(x => [x, [] as number[]])) as Record<Table, number[]>;
  for (;;) {
    const data = await loadData(t, userId);
    const ops: Op[] = [];
    // Каждая попытка берёт id из копии запаса: неудачная попытка их не расходует.
    const ids = Object.fromEntries(TABLES.map(x => [x, [...pool[x]]])) as Record<Table, number[]>;
    const game = new Game(data, bufferedSink(userId, ids, ops), today);
    let result: T;
    try {
      result = action(game);
    } catch (e) {
      if (!(e instanceof NeedIds)) throw e;
      // Не хватило id: берём ещё (вдвое больше) и повторяем действие с чистого состояния.
      // Неиспользованные id остаются дырками в последовательности — это нормально.
      const table = e.table;
      want[table] = Math.max(4, want[table] * 2);
      pool[table].push(...await reserveIds(t, table, want[table] - pool[table].length));
      continue;
    }
    for (const op of ops) await op(t);
    return { game, result };
  }
}

/** Выполнить действие в транзакции и вернуть его результат вместе с полным состоянием игры. */
export function play<T extends object>(c: Ctx, action: (g: Game) => T) {
  return c.db.tx(async t => {
    let frozen = 0;
    const { game, result } = await runGame(t, c.userId, c.today, g => {
      frozen = g.settle();
      return action(g);
    });
    return { ...result, freezesUsed: frozen, state: game.state() };
  });
}
