import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

export type DB = DatabaseSync;

/** Миграции применяются по порядку; номер версии хранится в PRAGMA user_version. */
const MIGRATIONS: string[] = [
  `
  CREATE TABLE users (
    id            INTEGER PRIMARY KEY,
    email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
    name          TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    tz            TEXT NOT NULL DEFAULT 'UTC',
    created_at    INTEGER NOT NULL
  );

  CREATE TABLE quests (
    id         INTEGER PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title      TEXT NOT NULL,
    difficulty INTEGER NOT NULL CHECK (difficulty BETWEEN 0 AND 3),
    stat       TEXT NOT NULL CHECK (stat IN ('body','mind','spirit','skill')),
    daily      INTEGER NOT NULL DEFAULT 0 CHECK (daily IN (0,1)),
    created_at INTEGER NOT NULL
  );
  CREATE INDEX quests_user ON quests(user_id);

  -- Выполнения — единственный источник правды для опыта, монет и серий.
  -- Снимок названия и сложности сохраняется, чтобы история не менялась при правке квеста.
  CREATE TABLE completions (
    id         INTEGER PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    quest_id   INTEGER REFERENCES quests(id) ON DELETE SET NULL,
    title      TEXT NOT NULL,
    difficulty INTEGER NOT NULL,
    stat       TEXT NOT NULL,
    xp         INTEGER NOT NULL,
    gold       INTEGER NOT NULL,
    day        TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX completions_user_day ON completions(user_id, day);
  CREATE INDEX completions_quest ON completions(quest_id, day);

  CREATE TABLE rewards (
    id         INTEGER PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title      TEXT NOT NULL,
    cost       INTEGER NOT NULL CHECK (cost > 0),
    created_at INTEGER NOT NULL
  );
  CREATE INDEX rewards_user ON rewards(user_id);

  CREATE TABLE purchases (
    id         INTEGER PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reward_id  INTEGER REFERENCES rewards(id) ON DELETE SET NULL,
    title      TEXT NOT NULL,
    cost       INTEGER NOT NULL,
    day        TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX purchases_user ON purchases(user_id);
  `,
  // v2: бонусы. kind = 'quest' — обычное выполнение, 'bonus' — бонус дня.
  `
  ALTER TABLE completions ADD COLUMN kind TEXT NOT NULL DEFAULT 'quest' CHECK (kind IN ('quest','bonus'));
  CREATE INDEX completions_user_kind_day ON completions(user_id, kind, day);
  `,
  // v3: выбранный герой (NULL — ещё не выбран, фронтенд предложит выбрать).
  `ALTER TABLE users ADD COLUMN hero TEXT;`,
];

export function openDb(file: string): DB {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
  if (file !== ':memory:') db.exec('PRAGMA journal_mode = WAL;');
  migrate(db);
  return db;
}

function migrate(db: DB) {
  const { user_version } = db.prepare('PRAGMA user_version').get() as { user_version: number };
  for (let v = user_version; v < MIGRATIONS.length; v++) {
    tx(db, () => {
      db.exec(MIGRATIONS[v]);
      db.exec(`PRAGMA user_version = ${v + 1}`);
    });
  }
}

/** Выполнить функцию в транзакции. */
export function tx<T>(db: DB, fn: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}
