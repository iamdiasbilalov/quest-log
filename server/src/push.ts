/**
 * Напоминания о квестах через Web Push.
 * Ключи VAPID берутся из окружения или создаются один раз и хранятся в базе.
 */
import * as webpush from 'web-push';
import { Router } from 'express';
import type { DB } from './db.js';
import { ctx, requireAuth } from './auth.js';
import { localDay, localTime } from './game.js';
import { pushSubscriptionSchema } from './schemas.js';
import { loadGame } from './service.js';

export interface VapidKeys { publicKey: string; privateKey: string }

export function vapidKeys(db: DB): VapidKeys {
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
    return { publicKey: process.env.VAPID_PUBLIC_KEY, privateKey: process.env.VAPID_PRIVATE_KEY };
  }
  const row = db.prepare("SELECT value FROM app_settings WHERE key = 'vapid'").get() as { value: string } | undefined;
  if (row) return JSON.parse(row.value);
  const keys = webpush.generateVAPIDKeys();
  db.prepare("INSERT INTO app_settings (key, value) VALUES ('vapid', ?)").run(JSON.stringify(keys));
  return keys;
}

export function pushRouter(db: DB) {
  const r = Router();
  r.get('/key', (_req, res) => { res.json({ publicKey: vapidKeys(db).publicKey }); });
  r.post('/subscribe', requireAuth(db), (req, res) => {
    const s = pushSubscriptionSchema.parse(req.body);
    db.prepare(`INSERT INTO push_subscriptions (user_id, endpoint, p256dh, auth, created_at) VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(endpoint) DO UPDATE SET user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth`)
      .run(ctx(req).userId, s.endpoint, s.keys.p256dh, s.keys.auth, Date.now());
    res.status(204).end();
  });
  r.post('/unsubscribe', requireAuth(db), (req, res) => {
    const { endpoint } = pushSubscriptionSchema.pick({ endpoint: true }).parse(req.body);
    db.prepare('DELETE FROM push_subscriptions WHERE endpoint = ? AND user_id = ?').run(endpoint, ctx(req).userId);
    res.status(204).end();
  });
  return r;
}

export interface PushMessage { title: string; body: string; tag: string; url: string }
export type Sender = (sub: { endpoint: string; p256dh: string; auth: string }, msg: PushMessage) => Promise<void>;

/** Минуты с полуночи для "HH:MM". */
const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
/** Если сервер был выключен, догоняем напоминания не старше часа. */
const WINDOW = 60;

/**
 * Один проход планировщика: для каждого пользователя с подпиской находит квесты,
 * у которых наступило время напоминания сегодня, и отправляет по одному уведомлению.
 */
export async function runReminders(db: DB, send: Sender, at = new Date()) {
  const users = db.prepare('SELECT DISTINCT u.id, u.tz FROM users u JOIN push_subscriptions s ON s.user_id = u.id').all() as { id: number; tz: string }[];
  let sent = 0;
  for (const u of users) {
    const today = localDay(u.tz, at);
    const now = minutes(localTime(u.tz, at));
    const game = loadGame(db, u.id, today);
    const due = game.state().quests.filter(q => {
      if (!q.remindAt || q.done) return false;
      const m = minutes(q.remindAt);
      if (m > now || now - m > WINDOW) return false;
      return q.daily ? q.dueState === 'today' : (!q.due || q.due <= today);
    });
    if (!due.length) continue;
    const subs = db.prepare('SELECT endpoint, p256dh, auth FROM push_subscriptions WHERE user_id = ?').all(u.id) as { endpoint: string; p256dh: string; auth: string }[];
    for (const q of due) {
      const fresh = db.prepare('INSERT OR IGNORE INTO reminder_log (quest_id, day) VALUES (?, ?)').run(q.id, today);
      if (!fresh.changes) continue;
      const msg = { title: 'Квест-лист', body: `Пора: ${q.title} (+${q.xp} XP)`, tag: `quest-${q.id}`, url: '/' };
      for (const s of subs) {
        try {
          await send(s, msg);
          sent++;
        } catch (e) {
          const status = (e as { statusCode?: number }).statusCode;
          if (status === 404 || status === 410) db.prepare('DELETE FROM push_subscriptions WHERE endpoint = ?').run(s.endpoint);
          else console.error('push failed', status ?? e);
        }
      }
    }
  }
  return sent;
}

export function startReminders(db: DB, subject = process.env.VAPID_SUBJECT ?? 'mailto:admin@example.com') {
  const keys = vapidKeys(db);
  webpush.setVapidDetails(subject, keys.publicKey, keys.privateKey);
  const send: Sender = async (s, msg) => {
    await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(msg), { TTL: 3600 });
  };
  let busy = false;
  const timer = setInterval(async () => {
    if (busy) return;
    busy = true;
    try { await runReminders(db, send); } catch (e) { console.error('reminders', e); } finally { busy = false; }
  }, 30_000);
  timer.unref();
  return () => clearInterval(timer);
}
