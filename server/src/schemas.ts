import { z } from 'zod';
import { HERO_IDS, STATS, isValidTimeZone } from './game.js';

const title = z.string().trim().min(1, 'Введите название').max(120, 'Слишком длинное название');
const tz = z.string().refine(isValidTimeZone, 'Неизвестная таймзона');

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
});

export const questSchema = z.object({
  title,
  difficulty: z.number().int().min(0).max(3),
  stat: z.enum(STATS),
  daily: z.boolean().default(false),
});
export const questPatchSchema = questSchema.partial();

export const rewardSchema = z.object({
  title: z.string().trim().min(1, 'Введите название').max(100),
  cost: z.number().int().min(1).max(99999),
});
export const rewardPatchSchema = rewardSchema.partial();

export const idParam = z.coerce.number().int().positive();

export const passwordSchema = z.object({
  current: z.string().max(200),
  next: z.string().min(6, 'Новый пароль — минимум 6 символов').max(200),
});

export const deleteMeSchema = z.object({ password: z.string().max(200) });
