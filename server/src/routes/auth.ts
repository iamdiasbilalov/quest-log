import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { rateLimit } from 'express-rate-limit';
import type { DB } from '../db.js';
import { HttpError } from '../errors.js';
import { deleteMeSchema, loginSchema, passwordSchema, registerSchema, updateMeSchema } from '../schemas.js';
import { createUser, deleteUser, findUserByEmail, findUser, play, setPassword, updateUser } from '../service.js';
import { ctx, requireAuth, signToken } from '../auth.js';
import { localDay } from '../game.js';

const publicUser = (u: { id: number; name: string; email: string; tz: string; hero: string | null }) => ({ id: u.id, name: u.name, email: u.email, tz: u.tz, hero: u.hero });

export function authRouter(db: DB, opts: { rateLimit?: boolean } = {}) {
  const r = Router();
  const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false,
    message: { error: 'Слишком много попыток, попробуйте позже', code: 'rate_limited' } });
  if (opts.rateLimit !== false) r.use(['/register', '/login'], limiter);

  r.post('/register', async (req, res) => {
    const body = registerSchema.parse(req.body);
    if (findUserByEmail(db, body.email)) throw new HttpError(409, 'Этот email уже зарегистрирован', 'email_taken');
    const passwordHash = await bcrypt.hash(body.password, 10);
    const tz = body.tz ?? 'UTC';
    const user = createUser(db, { email: body.email, name: body.name, passwordHash, tz, today: localDay(tz) });
    res.status(201).json({ token: signToken(user.id), user: publicUser(user) });
  });

  r.post('/login', async (req, res) => {
    const body = loginSchema.parse(req.body);
    const user = findUserByEmail(db, body.email);
    const ok = user && await bcrypt.compare(body.password, user.password_hash);
    if (!user || !ok) throw new HttpError(401, 'Неверный email или пароль', 'bad_credentials');
    res.json({ token: signToken(user.id), user: publicUser(user) });
  });

  r.get('/me', requireAuth(db), (req, res) => {
    res.json(publicUser(findUser(db, ctx(req).userId)!));
  });

  r.patch('/me', requireAuth(db), (req, res) => {
    const c = ctx(req);
    const { hero, story, ...rest } = updateMeSchema.parse(req.body);
    // Смена героя и сюжета идёт через движок: он проверяет, что герой уже открыт.
    if (hero !== undefined || story !== undefined) play(c, g => g.setUser({ hero, story }));
    updateUser(db, c.userId, rest);
    res.json(publicUser(findUser(db, c.userId)!));
  });

  r.post('/password', requireAuth(db), async (req, res) => {
    const c = ctx(req);
    const body = passwordSchema.parse(req.body);
    const user = findUser(db, c.userId)!;
    if (!await bcrypt.compare(body.current, user.password_hash)) throw new HttpError(401, 'Текущий пароль неверный', 'bad_credentials');
    setPassword(db, c.userId, await bcrypt.hash(body.next, 10));
    res.status(204).end();
  });

  // Удаление аккаунта требует пароль, чтобы его нельзя было стереть случайно или чужим токеном.
  r.delete('/me', requireAuth(db), async (req, res) => {
    const c = ctx(req);
    const body = deleteMeSchema.parse(req.body ?? {});
    const user = findUser(db, c.userId)!;
    if (!await bcrypt.compare(body.password, user.password_hash)) throw new HttpError(401, 'Неверный пароль', 'bad_credentials');
    deleteUser(db, c.userId);
    res.status(204).end();
  });

  return r;
}
