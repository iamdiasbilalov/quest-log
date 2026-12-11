/**
 * Игровые правила. Чистые функции без доступа к БД — их легко тестировать.
 */

export const DIFFICULTIES = [
  { id: 0, name: 'Лёгкий', xp: 10, gold: 5 },
  { id: 1, name: 'Средний', xp: 25, gold: 12 },
  { id: 2, name: 'Сложный', xp: 50, gold: 25 },
  { id: 3, name: 'Эпик', xp: 100, gold: 50 },
] as const;

/** Бонус за выполнение всех ежедневных квестов за день. */
export const DAILY_BONUS = { xp: 30, gold: 15, title: 'Бонус дня: все ежедневные квесты' } as const;

/** Герои, которых можно выбрать (внешность рисует фронтенд). */
export const HERO_IDS = ['knight', 'mage', 'archer', 'ninja', 'viking', 'druid', 'samurai', 'pirate', 'robot', 'cat'] as const;
export type HeroId = (typeof HERO_IDS)[number];

export const STATS = ['body', 'mind', 'spirit', 'skill'] as const;
export type Stat = (typeof STATS)[number];

export const RANKS = [
  'Новичок', 'Ученик', 'Искатель', 'Странник', 'Рыцарь',
  'Ветеран', 'Мастер', 'Герой', 'Легенда', 'Мифический',
] as const;

/** Сколько опыта нужно, чтобы пройти уровень `level`. */
export function xpForLevel(level: number): number {
  return Math.round(80 * Math.pow(level, 1.35) + 20);
}

export interface LevelInfo { level: number; into: number; need: number }

export function levelFromXp(totalXp: number): LevelInfo {
  let level = 1;
  let rest = Math.max(0, totalXp);
  while (rest >= xpForLevel(level)) {
    rest -= xpForLevel(level);
    level++;
  }
  return { level, into: rest, need: xpForLevel(level) };
}

export function rankFor(level: number): string {
  return RANKS[Math.min(RANKS.length - 1, Math.floor((level - 1) / 2))];
}

/** Очки характеристики за квест: чем сложнее, тем больше. */
export function statPoints(difficulty: number): number {
  return difficulty + 1;
}

/** Проверка IANA-таймзоны, например "Asia/Almaty". */
export function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** Локальная дата пользователя в формате YYYY-MM-DD. */
export function localDay(tz: string, at: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(at);
}

export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}

/**
 * Серия дней подряд с хотя бы одним выполненным квестом.
 * Текущая серия не обрывается, пока не закончился сегодняшний день:
 * если сегодня ещё ничего не сделано, считаем серию до вчера.
 */
export function streaks(days: Iterable<string>, today: string): { current: number; best: number } {
  const set = new Set(days);
  const sorted = [...set].sort();
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of sorted) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  let cursor = set.has(today) ? today : addDays(today, -1);
  let current = 0;
  while (set.has(cursor)) {
    current++;
    cursor = addDays(cursor, -1);
  }
  return { current, best };
}

export interface AchievementInput {
  total: number;
  bestStreak: number;
  level: number;
  hasEpic: boolean;
  maxPerDay: number;
  purchases: number;
  bonusDays: number;
}

export const ACHIEVEMENTS: { id: string; icon: string; title: string; description: string; test: (s: AchievementInput) => boolean }[] = [
  { id: 'first', icon: '1', title: 'Первый шаг', description: 'Выполнить 1 квест', test: s => s.total >= 1 },
  { id: 'q10', icon: '10', title: 'Разогрев', description: '10 квестов', test: s => s.total >= 10 },
  { id: 'q50', icon: '50', title: 'Упорство', description: '50 квестов', test: s => s.total >= 50 },
  { id: 'q200', icon: '200', title: 'Неостановимый', description: '200 квестов', test: s => s.total >= 200 },
  { id: 's3', icon: '3д', title: 'Огонёк', description: 'Серия 3 дня', test: s => s.bestStreak >= 3 },
  { id: 's7', icon: '7д', title: 'Неделя силы', description: 'Серия 7 дней', test: s => s.bestStreak >= 7 },
  { id: 's30', icon: '30д', title: 'Привычка', description: 'Серия 30 дней', test: s => s.bestStreak >= 30 },
  { id: 'l5', icon: 'L5', title: 'Рыцарь', description: 'Уровень 5', test: s => s.level >= 5 },
  { id: 'l10', icon: 'L10', title: 'Легенда', description: 'Уровень 10', test: s => s.level >= 10 },
  { id: 'epic', icon: '★', title: 'Эпик', description: 'Эпический квест', test: s => s.hasEpic },
  { id: 'day5', icon: '5+', title: 'Продуктивный день', description: '5 квестов за день', test: s => s.maxPerDay >= 5 },
  { id: 'reward', icon: '🎁', title: 'Заслужил', description: 'Купить награду', test: s => s.purchases >= 1 },
  { id: 'bonus', icon: 'B', title: 'Идеальный день', description: 'Все ежедневные за день', test: s => s.bonusDays >= 1 },
  { id: 'bonus7', icon: 'B7', title: 'Дисциплина', description: '7 идеальных дней', test: s => s.bonusDays >= 7 },
];

export function achievements(s: AchievementInput) {
  return ACHIEVEMENTS.map(({ test, ...a }) => ({ ...a, unlocked: test(s) }));
}
