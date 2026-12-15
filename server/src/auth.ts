import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { config } from './config.js';
import { HttpError } from './errors.js';
import { isValidTimeZone, localDay } from './game.js';
import type { DB } from './db.js';
import { findUser, touch, updateUser, type Ctx } from './service.js';

export function signToken(userId: number): string {
  return jwt.sign({ sub: String(userId) }, config.jwtSecret, { expiresIn: config.jwtTtl as jwt.SignOptions['expiresIn'] });
}

declare module 'express-serve-static-core' {
  interface Request { ctx?: Ctx }
}

/**
 * Проверяет Bearer-токен и кладёт в req.ctx пользователя и его «сегодня».
 * Таймзона берётся из заголовка X-Timezone (телефон мог переехать), иначе из профиля.
 */
export function requireAuth(db: DB) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    const header = req.headers.authorization ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    if (!token) return next(new HttpError(401, 'Нужно войти', 'unauthorized'));
    let userId: number;
    try {
      const payload = jwt.verify(token, config.jwtSecret) as jwt.JwtPayload;
      userId = Number(payload.sub);
    } catch {
      return next(new HttpError(401, 'Сессия истекла, войдите снова', 'unauthorized'));
    }
    const user = await findUser(db, userId);
    if (!user) return next(new HttpError(401, 'Пользователь не найден', 'unauthorized'));
    if (user.blocked) return next(new HttpError(403, 'Аккаунт заблокирован. Обратитесь к администратору', 'blocked'));
    await touch(db, user);
    const tzHeader = req.header('x-timezone');
    const tz = tzHeader && isValidTimeZone(tzHeader) ? tzHeader : user.tz;
    // Запоминаем таймзону телефона: по ней приходят напоминания.
    if (tz !== user.tz) await updateUser(db, userId, { tz });
    req.ctx = { db, userId, today: localDay(tz) };
    next();
  };
}

/** Пускает дальше только администраторов (после requireAuth). */
export function requireAdmin(db: DB) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    const user = req.ctx && await findUser(db, req.ctx.userId);
    if (!user || user.role !== 'admin') return next(new HttpError(403, 'Нужны права администратора', 'forbidden'));
    next();
  };
}

export function ctx(req: Request): Ctx {
  if (!req.ctx) throw new HttpError(401, 'Нужно войти', 'unauthorized');
  return req.ctx;
}
