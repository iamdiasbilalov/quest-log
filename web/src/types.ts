export type Stat = 'body' | 'mind' | 'spirit' | 'skill';

export interface User { id: number; name: string; email: string; tz: string; hero: string | null }

export interface Quest {
  id: number; title: string; difficulty: number; stat: Stat; daily: boolean;
  xp: number; gold: number; done: boolean; streak: number; createdAt: number;
}

export interface Reward { id: number; title: string; cost: number; createdAt: number }

export interface Achievement { id: string; icon: string; title: string; description: string; unlocked: boolean }

export interface LogEntry { type: 'quest' | 'bonus' | 'purchase'; id: number; title: string; amount: number; at: number }

export interface Profile {
  user: User; today: string; level: number; rank: string;
  xp: number; xpInto: number; xpNeed: number; gold: number;
  streak: number; bestStreak: number; doneToday: number; total: number;
  stats: Record<Stat, number>; achievements: Achievement[]; log: LogEntry[];
  activity: { day: string; xp: number; count: number }[];
  daily: { total: number; done: number; bonus: { xp: number; gold: number }; bonusEarned: boolean };
}

export interface QuestInput { title: string; difficulty: number; stat: Stat; daily: boolean }
export interface RewardInput { title: string; cost: number }

export const DIFFICULTIES = [
  { name: 'Лёгкий', xp: 10, gold: 5 },
  { name: 'Средний', xp: 25, gold: 12 },
  { name: 'Сложный', xp: 50, gold: 25 },
  { name: 'Эпик', xp: 100, gold: 50 },
];

export const STATS: { key: Stat; name: string; color: string }[] = [
  { key: 'body', name: 'Тело', color: '#ff6b5a' },
  { key: 'mind', name: 'Разум', color: '#4fb3e8' },
  { key: 'spirit', name: 'Дух', color: '#7fe3c0' },
  { key: 'skill', name: 'Дело', color: '#ffd23f' },
];
