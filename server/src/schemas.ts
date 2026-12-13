import { z } from 'zod';
import { HERO_IDS, ITEMS, SLOTS, STATS, isValidTimeZone } from './game.js';

const title = z.string().trim().min(1, 'Введите название').max(120, 'Слишком длинное название');
const tz = z.string().refine(isValidTimeZone, 'Неизвестная таймзона');
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Неверная дата');
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Время в формате ЧЧ:ММ');

export const registerSchema = z.object({
  email: z.string().trim().toLowerCase().email('Неверный email').max(200),
  password: z.string().min(6, 'Пароль — минимум 6 символов').max(200),
  name: z.string().trim().min(1, 'Введите имя героя').max(40),
  tz: tz.optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().max(200),
  password: z.string().max(200),
});

export const updateMeSchema = z.object({
  name: z.string().trim().min(1).max(40).optional(),
  tz: tz.optional(),
  hero: z.enum(HERO_IDS).optional(),
  story: z.boolean().optional(),
});

export const passwordSchema = z.object({
  current: z.string().max(200),
  next: z.string().min(6, 'Новый пароль — минимум 6 символов').max(200),
});

export const deleteMeSchema = z.object({ password: z.string().max(200) });

export const questSchema = z.object({
  title,
  difficulty: z.number().int().min(0).max(3),
  stat: z.enum(STATS),
  daily: z.boolean().default(false),
  days: z.number().int().min(1, 'Выберите хотя бы один день').max(127).optional(),
  due: day.nullable().optional(),
  remindAt: time.nullable().optional(),
  goalId: z.number().int().positive().nullable().optional(),
  checklist: z.array(z.object({ text: z.string().max(100), done: z.boolean().optional() })).max(30).optional(),
});
export const questPatchSchema = questSchema.partial();

export const goalSchema = z.object({ title });
export const stepSchema = z.object({ done: z.boolean() });
export const reorderSchema = z.object({ ids: z.array(z.number().int().positive()).max(1000) });

export const rewardSchema = z.object({
  title: z.string().trim().min(1, 'Введите название').max(100),
  cost: z.number().int().min(1).max(99999),
});
export const rewardPatchSchema = rewardSchema.partial();

export const equipSchema = z.object({
  slot: z.enum(SLOTS),
  item: z.enum(ITEMS.map(i => i.id) as [string, ...string[]]).nullable(),
});

export const pushSubscriptionSchema = z.object({
  endpoint: z.string().url().max(1000),
  keys: z.object({ p256dh: z.string().max(200), auth: z.string().max(100) }),
});

export const idParam = z.coerce.number().int().positive();
export const keyParam = z.string().max(40);
