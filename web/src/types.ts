import type { GameState } from '../../server/src/engine';

export type { GameState };
export type Stat = 'body' | 'mind' | 'spirit' | 'skill';
export type Profile = GameState['profile'];
export type Quest = GameState['quests'][number];
export type Goal = GameState['goals'][number];
export type Reward = GameState['rewards'][number];
export type Week = GameState['week'];
export type Story = GameState['story'];
export type Chapter = Story['chapters'][number];
export type Shop = GameState['shop'];
export type ShopItem = Shop['items'][number];
export type Slot = ShopItem['slot'];

export interface User { id: number | string; name: string; email: string; tz: string; hero: string | null; role?: 'user' | 'admin' }

export interface QuestInput {
  title: string; difficulty: number; stat: Stat; daily: boolean; days?: number;
  due?: string | null; remindAt?: string | null; goalId?: number | null;
  checklist?: { text: string; done?: boolean }[];
}
export interface RewardInput { title: string; cost: number }

export interface Gained {
  xp: number; gold: number;
  base: { xp: number; gold: number };
  chest: { xp: number; gold: number; label: string } | null;
  bonus: boolean;
  goal: { title: string; xp: number; gold: number } | null;
}

export { DIFFICULTIES, STAT_NAMES, SLOT_NAMES } from '../../server/src/game';

export const STATS: { key: Stat; name: string; color: string }[] = [
  { key: 'body', name: 'Тело', color: '#ff6b5a' },
  { key: 'mind', name: 'Разум', color: '#4fb3e8' },
  { key: 'spirit', name: 'Дух', color: '#7fe3c0' },
  { key: 'skill', name: 'Дело', color: '#ffd23f' },
];

export const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
