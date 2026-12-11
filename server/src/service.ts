/**
 * Доступ к данным и игровые действия. Каждая функция работает от имени одного пользователя.
 */
import type { DB } from './db.js';
import { tx } from './db.js';
import { HttpError, notFound } from './errors.js';
import {
  DAILY_BONUS, DIFFICULTIES, STATS, type Stat, achievements, addDays, levelFromXp, rankFor, statPoints, streaks,
} from './game.js';

export interface UserRow { id: number; email: string; name: string; password_hash: string; tz: string; hero: string | null; created_at: number }
interface QuestRow { id: number; title: string; difficulty: number; stat: Stat; daily: number; created_at: number }
interface RewardRow { id: number; title: string; cost: number; created_at: number }

export interface Ctx { db: DB; userId: number; today: string }

const now = () => Date.now();

// ---------- пользователи ----------

export function findUserByEmail(db: DB, email: string) {
  return db.prepare('SELECT * FROM users WHERE email = ?').get(email) as UserRow | undefined;
}

export function findUser(db: DB, id: number) {
  return db.prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow | undefined;
}

export function createUser(db: DB, data: { email: string; name: string; passwordHash: string; tz: string }): UserRow {
  return tx(db, () => {
    const r = db.prepare('INSERT INTO users (email, name, password_hash, tz, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(data.email, data.name, data.passwordHash, data.tz, now());
    const userId = Number(r.lastInsertRowid);
    seedStarter(db, userId);
    return findUser(db, userId)!;
  });
}

export function updateUser(db: DB, id: number, data: { name?: string; tz?: string; hero?: string }) {
  if (data.hero !== undefined) db.prepare('UPDATE users SET hero = ? WHERE id = ?').run(data.hero, id);
  if (data.name !== undefined) db.prepare('UPDATE users SET name = ? WHERE id = ?').run(data.name, id);
  if (data.tz !== undefined) db.prepare('UPDATE users SET tz = ? WHERE id = ?').run(data.tz, id);
}

export function setPassword(db: DB, id: number, passwordHash: string) {
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(passwordHash, id);
}

/** Удаляет пользователя; квесты, награды и история удаляются каскадом. */
export function deleteUser(db: DB, id: number) {
  db.prepare('DELETE FROM users WHERE id = ?').run(id);
}

/** Стартовые примеры, чтобы новый игрок сразу понял, как всё устроено. */
function seedStarter(db: DB, userId: number) {
  const q = db.prepare('INSERT INTO quests (user_id, title, difficulty, stat, daily, created_at) VALUES (?, ?, ?, ?, ?, ?)');
  const t = now();
  const quests: [string, number, Stat, number][] = [
    ['Выпить 2 литра воды', 0, 'body', 1],
    ['Прочитать 20 страниц', 1, 'mind', 1],
    ['10 минут без телефона перед сном', 0, 'spirit', 1],
    ['Пробежать 5 км', 2, 'body', 0],
    ['Разобрать рабочую почту', 1, 'skill', 0],
  ];
  quests.forEach(([title, d, s, daily], i) => q.run(userId, title, d, s, daily, t - i));
  const r = db.prepare('INSERT INTO rewards (user_id, title, cost, created_at) VALUES (?, ?, ?, ?)');
  [['Серия любимого сериала', 30], ['Вкусный кофе', 50], ['Вечер видеоигр', 120]]
    .forEach(([title, cost], i) => r.run(userId, title, cost, t + i));
}

// ---------- квесты ----------

function questDto(ctx: Ctx, q: QuestRow) {
  const done = q.daily
    ? !!ctx.db.prepare('SELECT 1 FROM completions WHERE quest_id = ? AND day = ?').get(q.id, ctx.today)
    : !!ctx.db.prepare('SELECT 1 FROM completions WHERE quest_id = ?').get(q.id);
  const d = DIFFICULTIES[q.difficulty];
  // Серия привычки: сколько дней подряд выполнен ежедневный квест.
  let streak = 0;
  if (q.daily) {
    const days = ctx.db.prepare('SELECT DISTINCT day FROM completions WHERE quest_id = ? ORDER BY day DESC LIMIT 400').all(q.id) as unknown as { day: string }[];
    streak = streaks(days.map(r => r.day), ctx.today).current;
  }
  return { id: q.id, title: q.title, difficulty: q.difficulty, stat: q.stat, daily: !!q.daily, xp: d.xp, gold: d.gold, done, streak, createdAt: q.created_at };
}
export type QuestDto = ReturnType<typeof questDto>;

function getQuestRow(ctx: Ctx, id: number): QuestRow {
  const q = ctx.db.prepare('SELECT id, title, difficulty, stat, daily, created_at FROM quests WHERE id = ? AND user_id = ?')
    .get(id, ctx.userId) as QuestRow | undefined;
  if (!q) throw notFound('Квест не найден');
  return q;
}

export function listQuests(ctx: Ctx) {
  const rows = ctx.db.prepare('SELECT id, title, difficulty, stat, daily, created_at FROM quests WHERE user_id = ? ORDER BY created_at DESC')
    .all(ctx.userId) as unknown as QuestRow[];
  return rows.map(q => questDto(ctx, q));
}

export interface QuestInput { title: string; difficulty: number; stat: Stat; daily: boolean }

export function createQuest(ctx: Ctx, i: QuestInput) {
  const r = ctx.db.prepare('INSERT INTO quests (user_id, title, difficulty, stat, daily, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(ctx.userId, i.title, i.difficulty, i.stat, i.daily ? 1 : 0, now());
  return questDto(ctx, getQuestRow(ctx, Number(r.lastInsertRowid)));
}

export function updateQuest(ctx: Ctx, id: number, i: Partial<QuestInput>) {
  const q = getQuestRow(ctx, id);
  const next = { ...q, ...i, daily: i.daily === undefined ? q.daily : i.daily ? 1 : 0 };
  ctx.db.prepare('UPDATE quests SET title = ?, difficulty = ?, stat = ?, daily = ? WHERE id = ?')
    .run(next.title, next.difficulty, next.stat, next.daily, id);
  return questDto(ctx, getQuestRow(ctx, id));
}

export function deleteQuest(ctx: Ctx, id: number) {
  getQuestRow(ctx, id);
  ctx.db.prepare('DELETE FROM quests WHERE id = ?').run(id);
}

export function completeQuest(ctx: Ctx, id: number) {
  return tx(ctx.db, () => {
    const q = getQuestRow(ctx, id);
    if (questDto(ctx, q).done) throw new HttpError(409, 'Квест уже выполнен', 'already_done');
    const before = levelFromXp(totalXp(ctx)).level;
    const d = DIFFICULTIES[q.difficulty];
    ctx.db.prepare(`INSERT INTO completions (user_id, quest_id, title, difficulty, stat, xp, gold, day, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(ctx.userId, q.id, q.title, q.difficulty, q.stat, d.xp, d.gold, ctx.today, now());
    let bonus = false;
    if (q.daily && dailyProgress(ctx).left === 0 && !bonusToday(ctx)) {
      ctx.db.prepare(`INSERT INTO completions (user_id, quest_id, title, difficulty, stat, xp, gold, day, created_at, kind)
        VALUES (?, NULL, ?, 0, '', ?, ?, ?, ?, 'bonus')`).run(ctx.userId, DAILY_BONUS.title, DAILY_BONUS.xp, DAILY_BONUS.gold, ctx.today, now() + 1);
      bonus = true;
    }
    const after = levelFromXp(totalXp(ctx)).level;
    return {
      quest: questDto(ctx, q),
      gained: { xp: d.xp + (bonus ? DAILY_BONUS.xp : 0), gold: d.gold + (bonus ? DAILY_BONUS.gold : 0), bonus },
      levelUp: after > before ? after : null,
    };
  });
}

/** Отменить выполнение: для ежедневного — сегодняшнее, для разового — последнее. */
export function uncompleteQuest(ctx: Ctx, id: number) {
  const q = getQuestRow(ctx, id);
  const row = (q.daily
    ? ctx.db.prepare('SELECT id FROM completions WHERE quest_id = ? AND day = ? ORDER BY id DESC LIMIT 1').get(q.id, ctx.today)
    : ctx.db.prepare('SELECT id FROM completions WHERE quest_id = ? ORDER BY id DESC LIMIT 1').get(q.id)) as { id: number } | undefined;
  if (!row) throw new HttpError(409, 'Квест ещё не выполнен', 'not_done');
  tx(ctx.db, () => {
    ctx.db.prepare('DELETE FROM completions WHERE id = ?').run(row.id);
    // Бонус дня больше не заслужен — забираем его.
    if (q.daily) ctx.db.prepare("DELETE FROM completions WHERE user_id = ? AND kind = 'bonus' AND day = ?").run(ctx.userId, ctx.today);
  });
  return questDto(ctx, q);
}

/** Сколько ежедневных квестов есть и сколько осталось на сегодня. */
function dailyProgress(ctx: Ctx) {
  const r = ctx.db.prepare(`
    SELECT COUNT(*) AS total,
           SUM(CASE WHEN EXISTS (SELECT 1 FROM completions c WHERE c.quest_id = q.id AND c.day = ?) THEN 0 ELSE 1 END) AS left
    FROM quests q WHERE q.user_id = ? AND q.daily = 1`).get(ctx.today, ctx.userId) as { total: number; left: number | null };
  return { total: r.total, left: r.left ?? 0 };
}

function bonusToday(ctx: Ctx) {
  return !!ctx.db.prepare("SELECT 1 FROM completions WHERE user_id = ? AND kind = 'bonus' AND day = ?").get(ctx.userId, ctx.today);
}

// ---------- награды ----------

const rewardDto = (r: RewardRow) => ({ id: r.id, title: r.title, cost: r.cost, createdAt: r.created_at });

function getRewardRow(ctx: Ctx, id: number): RewardRow {
  const r = ctx.db.prepare('SELECT id, title, cost, created_at FROM rewards WHERE id = ? AND user_id = ?').get(id, ctx.userId) as RewardRow | undefined;
  if (!r) throw notFound('Награда не найдена');
  return r;
}

export function listRewards(ctx: Ctx) {
  return (ctx.db.prepare('SELECT id, title, cost, created_at FROM rewards WHERE user_id = ? ORDER BY cost, id').all(ctx.userId) as unknown as RewardRow[]).map(rewardDto);
}

export function createReward(ctx: Ctx, i: { title: string; cost: number }) {
  const r = ctx.db.prepare('INSERT INTO rewards (user_id, title, cost, created_at) VALUES (?, ?, ?, ?)').run(ctx.userId, i.title, i.cost, now());
  return rewardDto(getRewardRow(ctx, Number(r.lastInsertRowid)));
}

export function updateReward(ctx: Ctx, id: number, i: Partial<{ title: string; cost: number }>) {
  const r = { ...getRewardRow(ctx, id), ...i };
  ctx.db.prepare('UPDATE rewards SET title = ?, cost = ? WHERE id = ?').run(r.title, r.cost, id);
  return rewardDto(getRewardRow(ctx, id));
}

export function deleteReward(ctx: Ctx, id: number) {
  getRewardRow(ctx, id);
  ctx.db.prepare('DELETE FROM rewards WHERE id = ?').run(id);
}

export function buyReward(ctx: Ctx, id: number) {
  return tx(ctx.db, () => {
    const r = getRewardRow(ctx, id);
    const gold = balance(ctx);
    if (gold < r.cost) throw new HttpError(409, `Не хватает ${r.cost - gold} монет`, 'not_enough_gold');
    const res = ctx.db.prepare('INSERT INTO purchases (user_id, reward_id, title, cost, day, created_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run(ctx.userId, r.id, r.title, r.cost, ctx.today, now());
    return { purchaseId: Number(res.lastInsertRowid) };
  });
}

export function cancelPurchase(ctx: Ctx, purchaseId: number) {
  const r = ctx.db.prepare('DELETE FROM purchases WHERE id = ? AND user_id = ?').run(purchaseId, ctx.userId);
  if (!r.changes) throw notFound('Покупка не найдена');
}

// ---------- профиль ----------

function totalXp(ctx: Ctx): number {
  return (ctx.db.prepare('SELECT COALESCE(SUM(xp), 0) AS v FROM completions WHERE user_id = ?').get(ctx.userId) as { v: number }).v;
}

function balance(ctx: Ctx): number {
  const earned = (ctx.db.prepare('SELECT COALESCE(SUM(gold), 0) AS v FROM completions WHERE user_id = ?').get(ctx.userId) as { v: number }).v;
  const spent = (ctx.db.prepare('SELECT COALESCE(SUM(cost), 0) AS v FROM purchases WHERE user_id = ?').get(ctx.userId) as { v: number }).v;
  return earned - spent;
}

export function profile(ctx: Ctx) {
  const { db, userId, today } = ctx;
  const user = findUser(db, userId);
  if (!user) throw notFound('Пользователь не найден');
  const xp = totalXp(ctx);
  const lvl = levelFromXp(xp);

  const days = (db.prepare("SELECT day, COUNT(*) AS n FROM completions WHERE user_id = ? AND kind = 'quest' GROUP BY day").all(userId) as unknown as { day: string; n: number }[]);
  const { current, best } = streaks(days.map(d => d.day), today);

  const stats = Object.fromEntries(STATS.map(s => [s, 0])) as Record<Stat, number>;
  for (const r of db.prepare("SELECT stat, difficulty, COUNT(*) AS n FROM completions WHERE user_id = ? AND kind = 'quest' GROUP BY stat, difficulty").all(userId) as unknown as { stat: Stat; difficulty: number; n: number }[]) {
    if (r.stat in stats) stats[r.stat] += statPoints(r.difficulty) * r.n;
  }

  const total = days.reduce((a, d) => a + d.n, 0);
  const hasEpic = !!db.prepare('SELECT 1 FROM completions WHERE user_id = ? AND difficulty = 3').get(userId);
  const purchases = (db.prepare('SELECT COUNT(*) AS n FROM purchases WHERE user_id = ?').get(userId) as { n: number }).n;
  const bonusDays = (db.prepare("SELECT COUNT(*) AS n FROM completions WHERE user_id = ? AND kind = 'bonus'").get(userId) as { n: number }).n;

  // Активность за последние 14 дней: опыт и число квестов по дням.
  const from = addDays(today, -13);
  const perDay = new Map((db.prepare(`SELECT day, SUM(xp) AS xp, SUM(kind = 'quest') AS n FROM completions
    WHERE user_id = ? AND day >= ? GROUP BY day`).all(userId, from) as unknown as { day: string; xp: number; n: number }[]).map(r => [r.day, r]));
  const activity = Array.from({ length: 14 }, (_, i) => {
    const day = addDays(from, i);
    const r = perDay.get(day);
    return { day, xp: r?.xp ?? 0, count: r?.n ?? 0 };
  });
  const daily = dailyProgress(ctx);

  const log = db.prepare(`
    SELECT kind AS type, id, title, xp AS amount, created_at AS at FROM completions WHERE user_id = ?
    UNION ALL
    SELECT 'purchase' AS type, id, title, cost AS amount, created_at AS at FROM purchases WHERE user_id = ?
    ORDER BY at DESC LIMIT 40`).all(userId, userId) as unknown as { type: 'quest' | 'bonus' | 'purchase'; id: number; title: string; amount: number; at: number }[];

  return {
    user: { id: user.id, name: user.name, email: user.email, tz: user.tz, hero: user.hero },
    today,
    level: lvl.level,
    rank: rankFor(lvl.level),
    xp,
    xpInto: lvl.into,
    xpNeed: lvl.need,
    gold: balance(ctx),
    streak: current,
    bestStreak: best,
    doneToday: days.find(d => d.day === today)?.n ?? 0,
    total,
    stats,
    achievements: achievements({
      total, bestStreak: best, level: lvl.level, hasEpic, purchases, bonusDays,
      maxPerDay: days.reduce((m, d) => Math.max(m, d.n), 0),
    }),
    log,
    activity,
    daily: { total: daily.total, done: daily.total - daily.left, bonus: DAILY_BONUS, bonusEarned: bonusToday(ctx) },
  };
}
export type ProfileDto = ReturnType<typeof profile>;
