import { createContext, useContext } from 'react';
import type { Res } from './api';
import type { GameState, Goal, Quest, Reward } from './types';

export interface GameCtx {
  s: GameState;
  /** Выполнить действие API: обновляет состояние, показывает ошибку. Возвращает ответ или null. */
  run: <T extends Res>(p: Promise<T>) => Promise<T | null>;
  toast: (text: string, undo?: () => void) => void;
  busy: Set<number>;
  toggleQuest: (q: Quest, el: HTMLElement) => void;
  openQuest: (q?: Quest, preset?: { goalId?: number }) => void;
  openGoal: (g?: Goal) => void;
  openReward: (r?: Reward) => void;
}

export const Ctx = createContext<GameCtx>(null!);
export const useGame = () => useContext(Ctx);

/** Всплывающий текст над элементом (+25 XP). */
export function fly(el: HTMLElement, text: string, color?: string) {
  const r = el.getBoundingClientRect();
  const f = document.createElement('div');
  f.className = 'fly';
  f.textContent = text;
  if (color) f.style.color = color;
  f.style.left = `${r.left + r.width / 2 - 30}px`;
  f.style.top = `${r.top - 10}px`;
  document.body.appendChild(f);
  setTimeout(() => f.remove(), 1200);
}

const MONTHS = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
export const fmtDay = (d: string) => { const [, m, dd] = d.split('-').map(Number); return `${dd} ${MONTHS[m - 1]}`; };
