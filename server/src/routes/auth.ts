import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { rateLimit } from 'express-rate-limit';
import type { DB } from '../db.js';
import { HttpError } from '../errors.js';
import { deleteMeSchema, loginSchema, passwordSchema, registerSchema, updateMeSchema } from '../schemas.js';
import { createUser, deleteUser, findUserByEmail, findUser, getSettings, play, setPassword, setRole, updateUser, type UserRow } from '../service.js';
import { config } from '../config.js';
import { ctx, requireAuth, signToken } from '../auth.js';
import { localDay } from '../game.js';

const publicUser = (u: UserRow) => ({ id: u.id, name: u.name, email: u.email, tz: u.tz, hero: u.hero, role: u.role });

export function authRouter(db: DB, opts: { rateLimit?: boolean; adminEmails?: string[] } = {}) {
  const admins = opts.adminEmails ?? config.adminEmails;
  /** Email из ADMIN_EMAILS получает права администратора. */
  const promote = async (u: UserRow) => {
    if (u.role !== 'admin' && admins.includes(u.email.toLowerCase())) { await setRole(db, u.id, 'admin'); return (await findUser(db, u.id))!; }
    return u;
  };

  const r = Router();
  const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false,
    message: { error: 'Слишком много попыток, попробуйте позже', code: 'rate_limited' } });
  if (opts.rateLimit !== false) r.use(['/register', '/login'], limiter);

  // Публичные настройки для экрана входа и объявление для всех игроков.
  r.get('/config', async (_req, res) => {
    const s = await getSettings(db);
    res.json({ registration: s.registration, announcement: s.announcement });
  });

  r.post('/register', async (req, res) => {
    const body = registerSchema.parse(req.body);
    const admin = admins.includes(body.email);
    if (!(await getSettings(db)).registration && !admin) throw new HttpError(403, 'Регистрация сейчас закрыта', 'registration_closed');
    if (await findUserByEmail(db, body.email)) throw new HttpError(409, 'Этот email уже зарегистрирован', 'email_taken');
    const passwordHash = await bcrypt.hash(body.password, 10);
    const tz = body.tz ?? 'UTC';
    const user = await createUser(db, { email: body.email, name: body.name, passwordHash, tz, today: localDay(tz), admin });
    res.status(201).json({ token: signToken(user.id), user: publicUser(user) });
  });

  r.post('/login', async (req, res) => {
    const body = loginSchema.parse(req.body);
    const found = await findUserByEmail(db, body.email);
    const ok = found && await bcrypt.compare(body.password, found.password_hash);
    if (!found || !ok) throw new HttpError(401, 'Неверный email или пароль', 'bad_credentials');
    if (found.blocked) throw new HttpError(403, 'Аккаунт заблокирован. Обратитесь к администратору', 'blocked');
    const user = await promote(found);
    res.json({ token: signToken(user.id), user: publicUser(user) });
  });

  r.get('/me', requireAuth(db), async (req, res) => {
    res.json(publicUser(await promote((await findUser(db, ctx(req).userId))!)));
  });

  r.patch('/me', requireAuth(db), async (req, res) => {
    const c = ctx(req);
    const { hero, story, ...rest } = updateMeSchema.parse(req.body);
    // Смена героя и сюжета идёт через движок: он проверяет, что герой уже открыт.
    if (hero !== undefined || story !== undefined) await play(c, g => g.setUser({ hero, story }));
    await updateUser(db, c.userId, rest);
    res.json(publicUser((await findUser(db, c.userId))!));
  });

  r.post('/password', requireAuth(db), async (req, res) => {
    const c = ctx(req);
    const body = passwordSchema.parse(req.body);
    const user = (await findUser(db, c.userId))!;
    if (!await bcrypt.compare(body.current, user.password_hash)) throw new HttpError(401, 'Текущий пароль неверный', 'bad_credentials');
    await setPassword(db, c.userId, await bcrypt.hash(body.next, 10));
    res.status(204).end();
  });

  // Удаление аккаунта требует пароль, чтобы его нельзя было стереть случайно или чужим токеном.
  r.delete('/me', requireAuth(db), async (req, res) => {
    const c = ctx(req);
    const body = deleteMeSchema.parse(req.body ?? {});
    const user = (await findUser(db, c.userId))!;
    if (!await bcrypt.compare(body.password, user.password_hash)) throw new HttpError(401, 'Неверный пароль', 'bad_credentials');
    await deleteUser(db, c.userId);
    res.status(204).end();
  });

  return r;
}
