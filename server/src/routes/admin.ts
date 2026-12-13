/**
 * Админ-панель: сводка, список игроков и действия над ними, настройки приложения.
 * Все маршруты — только для администраторов.
 */
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import type { DB } from '../db.js';
import { HttpError, notFound } from '../errors.js';
import { ctx, requireAdmin, requireAuth } from '../auth.js';
import { HERO_IDS, levelFromXp, localDay, rankFor } from '../game.js';
import { deleteUser, findUser, getSettings, loadGame, saveSettings, setBlocked, setPassword, setRole, type UserRow } from '../service.js';

const DAY = 86_400_000;
const idParam = z.coerce.number().int().positive();
const listSchema = z.object({
  q: z.string().trim().max(100).optional(),
  sort: z.enum(['new', 'seen', 'xp']).default('new'),
  offset: z.coerce.number().int().min(0).default(0),
  limit: z.coerce.number().int().min(1).max(100).default(30),
});
const patchSchema = z.object({ role: z.enum(['user', 'admin']).optional(), blocked: z.boolean().optional() });
const passwordSchema = z.object({ password: z.string().min(6, 'Пароль — минимум 6 символов').max(200) });
const settingsSchema = z.object({ registration: z.boolean().optional(), announcement: z.string().trim().max(300).optional() });

interface ListRow extends UserRow { xp: number | null; quests: number | null }

const brief = (u: ListRow) => ({
  id: u.id, name: u.name, email: u.email, role: u.role, blocked: !!u.blocked,
  createdAt: u.created_at, lastSeen: u.last_seen, hero: u.hero ?? 'knight',
  xp: u.xp ?? 0, level: levelFromXp(u.xp ?? 0).level, quests: u.quests ?? 0,
});

export function adminRouter(db: DB) {
  const r = Router();
  r.use(requireAuth(db), requireAdmin(db));

  const admins = () => (db.prepare("SELECT COUNT(*) n FROM users WHERE role = 'admin' AND blocked = 0").get() as { n: number }).n;
  const target = (raw: string) => {
    const u = findUser(db, idParam.parse(raw));
    if (!u) throw notFound('Игрок не найден');
    return u;
  };

  r.get('/stats', (_req, res) => {
    const now = Date.now();
    const one = <T>(sql: string, ...p: (string | number)[]) => db.prepare(sql).get(...p) as T;
    const n = (sql: string, ...p: (string | number)[]) => one<{ n: number }>(sql, ...p).n;
    const from = now - 13 * DAY;
    const byDay = (sql: string) => {
      const rows = db.prepare(sql).all(from) as { day: string; n: number }[];
      const m = new Map(rows.map(x => [x.day, x.n]));
      return Array.from({ length: 14 }, (_, i) => {
        const day = new Date(from + i * DAY).toISOString().slice(0, 10);
        return { day, n: m.get(day) ?? 0 };
      });
    };
    const heroes = db.prepare("SELECT COALESCE(hero, 'knight') hero, COUNT(*) n FROM users GROUP BY 1").all() as { hero: string; n: number }[];
    res.json({
      users: n('SELECT COUNT(*) n FROM users'),
      newWeek: n('SELECT COUNT(*) n FROM users WHERE created_at >= ?', now - 7 * DAY),
      activeDay: n('SELECT COUNT(*) n FROM users WHERE last_seen >= ?', now - DAY),
      activeWeek: n('SELECT COUNT(*) n FROM users WHERE last_seen >= ?', now - 7 * DAY),
      blocked: n('SELECT COUNT(*) n FROM users WHERE blocked = 1'),
      storyOff: n('SELECT COUNT(*) n FROM users WHERE story = 0'),
      quests: n("SELECT COUNT(*) n FROM completions WHERE kind = 'quest'"),
      questsDay: n("SELECT COUNT(*) n FROM completions WHERE kind = 'quest' AND created_at >= ?", now - DAY),
      signups: byDay("SELECT date(created_at / 1000, 'unixepoch') day, COUNT(*) n FROM users WHERE created_at >= ? GROUP BY 1"),
      completions: byDay("SELECT date(created_at / 1000, 'unixepoch') day, COUNT(*) n FROM completions WHERE kind = 'quest' AND created_at >= ? GROUP BY 1"),
      heroes: HERO_IDS.map(id => ({ id, n: heroes.find(h => h.hero === id)?.n ?? 0 })).sort((a, b) => b.n - a.n),
    });
  });

  r.get('/users', (req, res) => {
    const { q, sort, offset, limit } = listSchema.parse(req.query);
    const where = q ? 'WHERE u.email LIKE ? OR u.name LIKE ?' : '';
    const like = q ? [`%${q.replace(/[%_]/g, '')}%`, `%${q.replace(/[%_]/g, '')}%`] : [];
    const order = { new: 'u.created_at DESC', seen: 'u.last_seen DESC', xp: 'xp DESC' }[sort];
    const rows = db.prepare(`
      SELECT u.*, (SELECT SUM(xp) FROM completions c WHERE c.user_id = u.id) xp,
             (SELECT COUNT(*) FROM completions c WHERE c.user_id = u.id AND c.kind = 'quest') quests
      FROM users u ${where} ORDER BY ${order}, u.id DESC LIMIT ? OFFSET ?`).all(...like, limit, offset) as unknown as ListRow[];
    const total = (db.prepare(`SELECT COUNT(*) n FROM users u ${where}`).get(...like) as { n: number }).n;
    res.json({ total, users: rows.map(brief) });
  });

  r.get('/users/:id', (req, res) => {
    const u = target(req.params.id);
    const g = loadGame(db, u.id, localDay(u.tz));
    const p = g.profile();
    const story = g.story();
    res.json({
      id: u.id, name: u.name, email: u.email, role: u.role, blocked: !!u.blocked, tz: u.tz,
      createdAt: u.created_at, lastSeen: u.last_seen, hero: p.user.hero, story: p.user.story,
      level: p.level, rank: rankFor(p.level), xp: p.xp, gold: p.gold, streak: p.streak, bestStreak: p.bestStreak,
      quests: p.total, stats: p.stats,
      achievements: p.achievements.filter(a => a.unlocked).length, achievementsTotal: p.achievements.length,
      heroes: story.roster.filter(h => h.unlocked).length,
      chapters: story.roster.reduce((a, h) => a + h.done, 0),
      log: p.log.slice(0, 15),
    });
  });

  r.patch('/users/:id', (req, res) => {
    const me = ctx(req).userId;
    const u = target(req.params.id);
    const body = patchSchema.parse(req.body);
    if (u.id === me && (body.role === 'user' || body.blocked)) throw new HttpError(409, 'Нельзя снять права или заблокировать самого себя', 'self');
    const isActiveAdmin = u.role === 'admin' && !u.blocked;
    if (isActiveAdmin && (body.role === 'user' || body.blocked) && admins() <= 1) throw new HttpError(409, 'Должен остаться хотя бы один администратор', 'last_admin');
    if (body.role) setRole(db, u.id, body.role);
    if (body.blocked !== undefined) setBlocked(db, u.id, body.blocked);
    res.json({ ok: true });
  });

  r.post('/users/:id/password', async (req, res) => {
    const u = target(req.params.id);
    const { password } = passwordSchema.parse(req.body);
    setPassword(db, u.id, await bcrypt.hash(password, 10));
    res.status(204).end();
  });

  r.delete('/users/:id', (req, res) => {
    const u = target(req.params.id);
    if (u.id === ctx(req).userId) throw new HttpError(409, 'Свой аккаунт удаляется в настройках', 'self');
    if (u.role === 'admin' && !u.blocked && admins() <= 1) throw new HttpError(409, 'Должен остаться хотя бы один администратор', 'last_admin');
    deleteUser(db, u.id);
    res.status(204).end();
  });

  r.get('/settings', (_req, res) => { res.json(getSettings(db)); });
  r.put('/settings', (req, res) => {
    saveSettings(db, settingsSchema.parse(req.body));
    res.json(getSettings(db));
  });

  return r;
}
