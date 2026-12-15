/**
 * Друзья: код друга, заявки, список с прогрессом за неделю и «подбодрить».
 * Строка friends(user_id → friend_id) значит «я добавил его»; дружба — когда есть обе строки.
 */
import { Router } from 'express';
import { z } from 'zod';
import type { DB } from '../db.js';
import { HttpError, notFound } from '../errors.js';
import { ctx, requireAuth } from '../auth.js';
import { CHEER_EVERY, MAX_FRIENDS, localDay, normalizeCode, randomCode, weekCount } from '../game.js';
import { findUser, loadGame, type UserRow } from '../service.js';

const idParam = z.coerce.number().int().positive();
const addSchema = z.object({ code: z.string().trim().min(1, 'Введите код друга').max(20) });

interface Link { user_id: number; friend_id: number; created_at: number; cheered_at: number | null }

/** Код друга выдаётся при первом обращении. */
export async function friendCode(db: DB, u: UserRow): Promise<string> {
  if (u.friend_code) return u.friend_code;
  for (;;) {
    const code = randomCode();
    try {
      await db.run('UPDATE users SET friend_code = ? WHERE id = ?', code, u.id);
      return code;
    } catch (e) {
      // 23505 — нарушение уникальности: код совпал с чужим, пробуем другой.
      if ((e as { code?: string }).code !== '23505') throw e;
    }
  }
}

async function card(db: DB, u: UserRow) {
  const today = localDay(u.tz);
  const p = (await loadGame(db, u.id, today)).profile();
  return {
    id: u.id, name: u.name || 'Без имени', hero: p.user.hero ?? 'knight', equipped: p.user.equipped, petStage: p.petStage,
    level: p.level, rank: p.rank, xp: p.xp, quests: p.total, streak: p.streak,
    week: weekCount(Object.fromEntries(p.activity.map(a => [a.day, a.count])), today),
    lastSeen: u.last_seen,
  };
}

export function friendsRouter(db: DB) {
  const r = Router();
  r.use(requireAuth(db));

  const links = async (me: number) => {
    const mine = await db.all<Link>('SELECT * FROM friends WHERE user_id = ?', me);
    const theirs = await db.all<Link>('SELECT * FROM friends WHERE friend_id = ?', me);
    return { mine: new Map(mine.map(l => [l.friend_id, l])), theirs: new Map(theirs.map(l => [l.user_id, l])) };
  };
  const other = async (raw: string, me: number) => {
    const id = idParam.parse(raw);
    if (id === me) throw new HttpError(400, 'Это вы', 'self');
    const u = await findUser(db, id);
    if (!u) throw notFound('Игрок не найден');
    return u;
  };
  const link = (me: number, id: number) => db.run('INSERT INTO friends (user_id, friend_id, created_at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING', me, id, Date.now());
  const checkLimit = async (me: number) => {
    const n = (await db.get<{ n: number }>('SELECT COUNT(*) n FROM friends WHERE user_id = ?', me))!.n;
    if (n >= MAX_FRIENDS) throw new HttpError(409, `Друзей может быть не больше ${MAX_FRIENDS}`, 'limit');
  };

  r.get('/', async (req, res) => {
    const me = ctx(req).userId;
    const { mine, theirs } = await links(me);
    const now = Date.now();
    const ids = new Set([...mine.keys(), ...theirs.keys()]);
    type Card = Awaited<ReturnType<typeof card>> & { cheered: boolean; cheeredMe: number | null };
    const friends: Card[] = [], incoming: Card[] = [], outgoing: Card[] = [];
    for (const id of ids) {
      const u = await findUser(db, id);
      if (!u) continue;
      const a = mine.get(id), b = theirs.get(id);
      const c = { ...await card(db, u), cheered: !!a?.cheered_at && now - a.cheered_at < CHEER_EVERY, cheeredMe: b?.cheered_at && now - b.cheered_at < CHEER_EVERY ? b.cheered_at : null };
      (a && b ? friends : a ? outgoing : incoming).push(c);
    }
    friends.sort((x, y) => y.week - x.week || y.xp - x.xp);
    res.json({ code: await friendCode(db, (await findUser(db, me))!), friends, incoming, outgoing, suggestions: [] });
  });

  /** Добавить по коду. Если он уже позвал нас — сразу дружба. */
  r.post('/', async (req, res) => {
    const me = ctx(req).userId;
    const code = normalizeCode(addSchema.parse(req.body).code);
    const u = await db.get<UserRow>('SELECT * FROM users WHERE friend_code = ?', code);
    if (!u) throw notFound('Игрок с таким кодом не найден');
    if (u.id === me) throw new HttpError(400, 'Это ваш собственный код', 'self');
    await checkLimit(me);
    await link(me, u.id);
    const mutual = !!await db.get('SELECT 1 FROM friends WHERE user_id = ? AND friend_id = ?', u.id, me);
    res.status(201).json({ name: u.name, mutual });
  });

  r.post('/:id/accept', async (req, res) => {
    const me = ctx(req).userId;
    const u = await other(String(req.params.id), me);
    if (!await db.get('SELECT 1 FROM friends WHERE user_id = ? AND friend_id = ?', u.id, me)) throw notFound('Заявки нет');
    await checkLimit(me);
    await link(me, u.id);
    res.json({ ok: true });
  });

  /** Убрать из друзей, отклонить заявку или отменить свою — связь пропадает с обеих сторон. */
  r.delete('/:id', async (req, res) => {
    const me = ctx(req).userId;
    const u = await other(String(req.params.id), me);
    await db.run('DELETE FROM friends WHERE (user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)', me, u.id, u.id, me);
    res.status(204).end();
  });

  r.post('/:id/cheer', async (req, res) => {
    const me = ctx(req).userId;
    const u = await other(String(req.params.id), me);
    const { mine, theirs } = await links(me);
    const l = mine.get(u.id);
    if (!l || !theirs.has(u.id)) throw new HttpError(409, 'Подбадривать можно только друзей', 'not_friends');
    if (l.cheered_at && Date.now() - l.cheered_at < CHEER_EVERY) throw new HttpError(409, 'Вы уже подбодрили друга сегодня', 'cheered');
    await db.run('UPDATE friends SET cheered_at = ? WHERE user_id = ? AND friend_id = ?', Date.now(), me, u.id);
    res.json({ ok: true });
  });

  return r;
}
