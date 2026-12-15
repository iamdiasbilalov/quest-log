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
  // v4: цели, расписание и напоминания, чек-листы, порядок, магазин, навыки, неделя, пуш-уведомления.
  `
  CREATE TABLE goals (
    id         INTEGER PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title      TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX goals_user ON goals(user_id);

  ALTER TABLE quests ADD COLUMN days INTEGER NOT NULL DEFAULT 127;
  ALTER TABLE quests ADD COLUMN due TEXT;
  ALTER TABLE quests ADD COLUMN remind_at TEXT;
  ALTER TABLE quests ADD COLUMN goal_id INTEGER REFERENCES goals(id) ON DELETE SET NULL;
  ALTER TABLE quests ADD COLUMN checklist TEXT;
  ALTER TABLE quests ADD COLUMN sort INTEGER NOT NULL DEFAULT 0;

  -- Новые виды наград требуют снять старое ограничение kind: пересоздаём таблицу.
  CREATE TABLE completions_new (
    id         INTEGER PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    quest_id   INTEGER REFERENCES quests(id) ON DELETE SET NULL,
    title      TEXT NOT NULL,
    difficulty INTEGER NOT NULL,
    stat       TEXT NOT NULL,
    xp         INTEGER NOT NULL,
    gold       INTEGER NOT NULL,
    day        TEXT NOT NULL,
    kind       TEXT NOT NULL DEFAULT 'quest' CHECK (kind IN ('quest','bonus','chest','challenge','boss','goal')),
    ref        TEXT,
    created_at INTEGER NOT NULL
  );
  INSERT INTO completions_new (id, user_id, quest_id, title, difficulty, stat, xp, gold, day, kind, ref, created_at)
    SELECT id, user_id, quest_id, title, difficulty, stat, xp, gold, day, kind,
           CASE WHEN kind = 'bonus' THEN 'bonus:' || day END, created_at
    FROM completions;
  DROP TABLE completions;
  ALTER TABLE completions_new RENAME TO completions;
  CREATE INDEX completions_user_day ON completions(user_id, day);
  CREATE INDEX completions_quest ON completions(quest_id, day);
  CREATE UNIQUE INDEX completions_ref ON completions(user_id, ref) WHERE ref IS NOT NULL;

  ALTER TABLE purchases ADD COLUMN kind TEXT NOT NULL DEFAULT 'reward';
  ALTER TABLE purchases ADD COLUMN item TEXT;
  ALTER TABLE purchases ADD COLUMN used_day TEXT;

  ALTER TABLE users ADD COLUMN equipped TEXT NOT NULL DEFAULT '{}';

  CREATE TABLE user_skills (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    skill   TEXT NOT NULL,
    PRIMARY KEY (user_id, skill)
  );

  CREATE TABLE push_subscriptions (
    id         INTEGER PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    endpoint   TEXT NOT NULL UNIQUE,
    p256dh     TEXT NOT NULL,
    auth       TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE reminder_log (
    quest_id INTEGER NOT NULL REFERENCES quests(id) ON DELETE CASCADE,
    day      TEXT NOT NULL,
    PRIMARY KEY (quest_id, day)
  );

  CREATE TABLE app_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
  `,
  // v5: сюжет — награда за главу хранится как выполнение вида 'story'.
  `
  CREATE TABLE completions_new (
    id         INTEGER PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    quest_id   INTEGER REFERENCES quests(id) ON DELETE SET NULL,
    title      TEXT NOT NULL,
    difficulty INTEGER NOT NULL,
    stat       TEXT NOT NULL,
    xp         INTEGER NOT NULL,
    gold       INTEGER NOT NULL,
    day        TEXT NOT NULL,
    kind       TEXT NOT NULL DEFAULT 'quest' CHECK (kind IN ('quest','bonus','chest','challenge','boss','goal','story')),
    ref        TEXT,
    created_at INTEGER NOT NULL
  );
  INSERT INTO completions_new SELECT id, user_id, quest_id, title, difficulty, stat, xp, gold, day, kind, ref, created_at FROM completions;
  DROP TABLE completions;
  ALTER TABLE completions_new RENAME TO completions;
  CREATE INDEX completions_user_day ON completions(user_id, day);
  CREATE INDEX completions_quest ON completions(quest_id, day);
  CREATE UNIQUE INDEX completions_ref ON completions(user_id, ref) WHERE ref IS NOT NULL;
  `,
  // v6: отряд героев. У каждого выполнения — герой, за которого играли; выбранный раньше герой остаётся открытым.
  `
  ALTER TABLE completions ADD COLUMN hero TEXT;
  ALTER TABLE users ADD COLUMN heroes TEXT NOT NULL DEFAULT '[]';
  UPDATE users SET heroes = json_array(hero) WHERE hero IS NOT NULL AND hero <> 'knight';
  `,
  // v7: сюжет можно выключить.
  `ALTER TABLE users ADD COLUMN story INTEGER NOT NULL DEFAULT 1;`,
  // v8: роли и блокировка, время последнего входа. Первый пользователь — администратор.
  `
  ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user','admin'));
  ALTER TABLE users ADD COLUMN blocked INTEGER NOT NULL DEFAULT 0 CHECK (blocked IN (0,1));
  ALTER TABLE users ADD COLUMN last_seen INTEGER;
  UPDATE users SET last_seen = created_at;
  UPDATE users SET role = 'admin' WHERE id = (SELECT MIN(id) FROM users);
  `,
  // v9: друзья. Строка (user_id → friend_id) — «я добавил его»; дружба — когда есть обе строки.
  `
  ALTER TABLE users ADD COLUMN friend_code TEXT;
  CREATE UNIQUE INDEX users_friend_code ON users(friend_code) WHERE friend_code IS NOT NULL;
  CREATE TABLE friends (
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    friend_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at INTEGER NOT NULL,
    cheered_at INTEGER,
    PRIMARY KEY (user_id, friend_id)
  );
  CREATE INDEX friends_friend ON friends(friend_id);
  `,
  // v10: фокус — выращенный кристалл хранится как выполнение вида 'focus'.
  `
  CREATE TABLE completions_new (
    id         INTEGER PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    quest_id   INTEGER REFERENCES quests(id) ON DELETE SET NULL,
    title      TEXT NOT NULL,
    difficulty INTEGER NOT NULL,
    stat       TEXT NOT NULL,
    xp         INTEGER NOT NULL,
    gold       INTEGER NOT NULL,
    day        TEXT NOT NULL,
    kind       TEXT NOT NULL DEFAULT 'quest' CHECK (kind IN ('quest','bonus','chest','challenge','boss','goal','story','focus')),
    ref        TEXT,
    created_at INTEGER NOT NULL,
    hero       TEXT
  );
  INSERT INTO completions_new SELECT id, user_id, quest_id, title, difficulty, stat, xp, gold, day, kind, ref, created_at, hero FROM completions;
  DROP TABLE completions;
  ALTER TABLE completions_new RENAME TO completions;
  CREATE INDEX completions_user_day ON completions(user_id, day);
  CREATE INDEX completions_quest ON completions(quest_id, day);
  CREATE UNIQUE INDEX completions_ref ON completions(user_id, ref) WHERE ref IS NOT NULL;
  `,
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
  if (user_version >= MIGRATIONS.length) return;
  // Пересоздание таблиц в миграциях требует отключить внешние ключи на время миграции.
  db.exec('PRAGMA foreign_keys = OFF');
  for (let v = user_version; v < MIGRATIONS.length; v++) {
    tx(db, () => {
      db.exec(MIGRATIONS[v]);
      db.exec(`PRAGMA user_version = ${v + 1}`);
    });
  }
  db.exec('PRAGMA foreign_keys = ON');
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
