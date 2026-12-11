/**
 * Игровые правила и справочники. Чистые функции без доступа к БД:
 * этот файл используют и сервер, и автономная версия в браузере.
 */

export const DIFFICULTIES = [
  { id: 0, name: 'Лёгкий', xp: 10, gold: 5 },
  { id: 1, name: 'Средний', xp: 25, gold: 12 },
  { id: 2, name: 'Сложный', xp: 50, gold: 25 },
  { id: 3, name: 'Эпик', xp: 100, gold: 50 },
] as const;

export const STATS = ['body', 'mind', 'spirit', 'skill'] as const;
export type Stat = (typeof STATS)[number];
export const STAT_NAMES: Record<Stat, string> = { body: 'Тело', mind: 'Разум', spirit: 'Дух', skill: 'Дело' };

export const RANKS = [
  'Новичок', 'Ученик', 'Искатель', 'Странник', 'Рыцарь',
  'Ветеран', 'Мастер', 'Герой', 'Легенда', 'Мифический',
] as const;

// ---------- герои ----------

/** Любимая характеристика героя: за такие квесты он получает больше опыта. */
export const HERO_STATS = {
  knight: 'body', mage: 'mind', archer: 'skill', ninja: 'skill', viking: 'body',
  druid: 'spirit', samurai: 'spirit', pirate: 'skill', robot: 'mind', cat: 'spirit',
} as const satisfies Record<string, Stat>;
export type HeroId = keyof typeof HERO_STATS;
export const HERO_IDS = Object.keys(HERO_STATS) as [HeroId, ...HeroId[]];
export const HERO_PERK = 0.2;

// ---------- бонусы ----------

export const DAILY_BONUS = { xp: 30, gold: 15, title: 'Бонус дня: все квесты на сегодня' } as const;
export const FREEZE = { cost: 60, max: 2 } as const;
export const ALL_DAYS = 0b1111111;

// ---------- навыки (1 очко за каждый уровень после первого) ----------

export const SKILLS = [
  { id: 'greed', level: 2, title: 'Щедрость', description: '+20% монет за квесты' },
  { id: 'rhythm', level: 3, title: 'Идеальный ритм', description: 'Бонус дня ×1.5' },
  { id: 'lucky', level: 4, title: 'Охотник за сундуками', description: 'Сундук дня ×2' },
  { id: 'challenger', level: 5, title: 'Мастер испытаний', description: 'Награды испытаний +50%' },
  { id: 'frost', level: 6, title: 'Ледяное сердце', description: 'Заморозка серии вдвое дешевле' },
  { id: 'slayer', level: 8, title: 'Убийца боссов', description: 'Урон по боссу +25%' },
  { id: 'epic', level: 10, title: 'Эпический размах', description: '+25% опыта за сложные и эпик' },
] as const;
export type SkillId = (typeof SKILLS)[number]['id'];

// ---------- снаряжение (внешний вид героя) ----------

export const SLOTS = ['pet', 'cape', 'aura', 'frame'] as const;
export type Slot = (typeof SLOTS)[number];
export const SLOT_NAMES: Record<Slot, string> = { pet: 'Питомцы', cape: 'Плащи', aura: 'Сияние', frame: 'Рамки' };

export const ITEMS = [
  { id: 'pet-slime', slot: 'pet', title: 'Слизень', cost: 80 },
  { id: 'pet-owl', slot: 'pet', title: 'Сова', cost: 150 },
  { id: 'pet-fox', slot: 'pet', title: 'Лисёнок', cost: 220 },
  { id: 'pet-dragon', slot: 'pet', title: 'Дракончик', cost: 450 },
  { id: 'cape-red', slot: 'cape', title: 'Алый плащ', cost: 60 },
  { id: 'cape-night', slot: 'cape', title: 'Ночной плащ', cost: 120 },
  { id: 'cape-royal', slot: 'cape', title: 'Королевский плащ', cost: 200 },
  { id: 'cape-gold', slot: 'cape', title: 'Золотой плащ', cost: 350 },
  { id: 'aura-forest', slot: 'aura', title: 'Лесное сияние', cost: 150 },
  { id: 'aura-frost', slot: 'aura', title: 'Ледяное сияние', cost: 180 },
  { id: 'aura-flame', slot: 'aura', title: 'Огненное сияние', cost: 250 },
  { id: 'frame-silver', slot: 'frame', title: 'Серебряная рамка', cost: 50 },
  { id: 'frame-ruby', slot: 'frame', title: 'Рубиновая рамка', cost: 100 },
  { id: 'frame-rainbow', slot: 'frame', title: 'Радужная рамка', cost: 300 },
] as const satisfies readonly { id: string; slot: Slot; title: string; cost: number }[];
export type ItemId = (typeof ITEMS)[number]['id'];

/** Питомец растёт вместе с серией дней. */
export function petStage(streak: number): 0 | 1 | 2 {
  return streak >= 7 ? 2 : streak >= 3 ? 1 : 0;
}

// ---------- босс недели ----------

export const BOSSES = [
  { id: 'sloth', name: 'Лень', taunt: 'Может, завтра?' },
  { id: 'chaos', name: 'Хаос', taunt: 'Всё и сразу — значит ничего.' },
  { id: 'doubt', name: 'Сомнение', taunt: 'А вдруг не получится?' },
  { id: 'scroll', name: 'Бесконечная лента', taunt: 'Ещё одно видео…' },
  { id: 'fog', name: 'Туман', taunt: 'Куда ты вообще идёшь?' },
  { id: 'clock', name: 'Пожиратель времени', taunt: 'У тебя нет времени.' },
] as const;
export const BOSS_REWARD = { xp: 200, gold: 100 } as const;
export const bossHp = (levelAtWeekStart: number) => 300 + 40 * levelAtWeekStart;

// ---------- испытания недели ----------

export type ChallengeType = 'total' | 'stat' | 'hard' | 'perfect' | 'days';
export interface ChallengeDef { key: string; type: ChallengeType; title: string; target: number; stat?: Stat; xp: number; gold: number }

const CHALLENGE_POOL: Omit<ChallengeDef, 'key' | 'title'>[] = [
  { type: 'total', target: 15, xp: 150, gold: 50 },
  { type: 'stat', target: 5, xp: 120, gold: 40 },
  { type: 'hard', target: 3, xp: 150, gold: 50 },
  { type: 'perfect', target: 3, xp: 150, gold: 60 },
  { type: 'days', target: 5, xp: 120, gold: 40 },
];

/** Три испытания на неделю, одинаковые для всех: выбираются по дате начала недели. */
export function weeklyChallenges(weekStart: string): ChallengeDef[] {
  const rnd = seeded(hashStr(weekStart));
  const pool = [...CHALLENGE_POOL];
  const out: ChallengeDef[] = [];
  while (out.length < 3) {
    const c = pool.splice(Math.floor(rnd() * pool.length), 1)[0];
    const stat = STATS[Math.floor(rnd() * STATS.length)];
    const title = {
      total: `Выполни ${c.target} квестов`,
      stat: `Выполни ${c.target} квестов на «${STAT_NAMES[stat]}»`,
      hard: `Выполни ${c.target} сложных или эпических квеста`,
      perfect: `Получи бонус дня ${c.target} раза`,
      days: `Будь активен ${c.target} дней из 7`,
    }[c.type];
    out.push({ ...c, key: c.type, title, ...(c.type === 'stat' ? { stat } : {}) });
  }
  return out;
}

// ---------- сундук дня ----------

export interface ChestLoot { xp: number; gold: number; label: string }
export function rollChest(rnd: () => number, double: boolean): ChestLoot {
  const k = double ? 2 : 1;
  const r = rnd();
  if (r < 0.1) return { xp: 0, gold: 60 * k, label: 'Джекпот!' };
  if (r < 0.4) { const xp = (15 + Math.floor(rnd() * 26)) * k; return { xp, gold: 0, label: `+${xp} XP` }; }
  const gold = (10 + Math.floor(rnd() * 16)) * k;
  return { xp: 0, gold, label: `+${gold} монет` };
}

// ---------- уровни ----------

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

// ---------- даты ----------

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

/** Локальное время пользователя в формате HH:MM. */
export function localTime(tz: string, at: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(at);
}

export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}

/** День недели: 0 — понедельник … 6 — воскресенье. */
export function weekday(day: string): number {
  const [y, m, d] = day.split('-').map(Number);
  return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
}

export const weekStart = (day: string) => addDays(day, -weekday(day));
export const isScheduled = (days: number, day: string) => ((days >> weekday(day)) & 1) === 1;

/**
 * Серия дней подряд с хотя бы одним выполненным квестом.
 * Текущая серия не обрывается, пока не закончился сегодняшний день.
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

/** Серия привычки: сколько запланированных дней подряд она выполнена (пропуск незапланированных дней не рвёт серию). */
export function habitStreak(doneDays: Set<string>, days: number, today: string): number {
  if (!days) return 0;
  let cursor = doneDays.has(today) ? today : addDays(today, -1);
  let n = 0;
  for (let i = 0; i < 800; i++, cursor = addDays(cursor, -1)) {
    if (!isScheduled(days, cursor)) continue;
    if (!doneDays.has(cursor)) break;
    n++;
  }
  return n;
}

// ---------- случайность ----------

export function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function seeded(seed: number): () => number {
  let a = seed || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- достижения ----------

export interface AchievementInput {
  total: number;
  bestStreak: number;
  level: number;
  hasEpic: boolean;
  maxPerDay: number;
  purchases: number;
  bonusDays: number;
  bosses: number;
  goals: number;
  challenges: number;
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
  { id: 'bonus', icon: 'B', title: 'Идеальный день', description: 'Все квесты дня', test: s => s.bonusDays >= 1 },
  { id: 'bonus7', icon: 'B7', title: 'Дисциплина', description: '7 идеальных дней', test: s => s.bonusDays >= 7 },
  { id: 'goal', icon: '⚑', title: 'Цель достигнута', description: 'Завершить большую цель', test: s => s.goals >= 1 },
  { id: 'boss', icon: '⚔', title: 'Победитель', description: 'Одолеть босса недели', test: s => s.bosses >= 1 },
  { id: 'boss4', icon: '⚔4', title: 'Охотник на боссов', description: 'Одолеть 4 боссов', test: s => s.bosses >= 4 },
  { id: 'chal', icon: '✓', title: 'Испытатель', description: 'Пройти 3 испытания', test: s => s.challenges >= 3 },
];

export function achievements(s: AchievementInput) {
  return ACHIEVEMENTS.map(({ test, ...a }) => ({ ...a, unlocked: test(s) }));
}
