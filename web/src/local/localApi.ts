/**
 * Автономная реализация API: те же ответы, что у сервера, но расчёт в браузере.
 * Игровые правила берутся из того же файла, что и на сервере (server/src/game.ts).
 */
import {
  DAILY_BONUS, DIFFICULTIES, STATS, achievements, addDays, levelFromXp, rankFor, statPoints, streaks,
} from '../../../server/src/game';
import { ApiError } from '../api-error';
import type { Profile, Quest, QuestInput, Reward, RewardInput, Stat, User } from '../types';
import { nextId, save, state } from './store';

const tz = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: tz(), year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const user = (): User => ({ id: 1, name: state.name, email: '', tz: tz(), hero: state.hero ?? null });
const ok = <T>(v: T) => Promise.resolve(structuredClone(v));

function findQuest(id: number) {
  const q = state.quests.find(x => x.id === id);
  if (!q) throw new ApiError(404, 'Квест не найден');
  return q;
}
function findReward(id: number) {
  const r = state.rewards.find(x => x.id === id);
  if (!r) throw new ApiError(404, 'Награда не найдена');
  return r;
}

function isDone(q: { id: number; daily: boolean }, day = today()) {
  return state.completions.some(c => c.questId === q.id && (!q.daily || c.day === day));
}

function questDto(q: (typeof state.quests)[number]): Quest {
  const d = DIFFICULTIES[q.difficulty];
  const streak = q.daily ? streaks(state.completions.filter(c => c.questId === q.id).map(c => c.day), today()).current : 0;
  return { id: q.id, title: q.title, difficulty: q.difficulty, stat: q.stat, daily: q.daily, xp: d.xp, gold: d.gold, done: isDone(q), streak, createdAt: q.createdAt };
}

const totalXp = () => state.completions.reduce((a, c) => a + c.xp, 0);
const balance = () => state.completions.reduce((a, c) => a + c.gold, 0) - state.purchases.reduce((a, p) => a + p.cost, 0);
const bonusToday = (day = today()) => state.completions.some(c => c.kind === 'bonus' && c.day === day);
function dailyProgress(day = today()) {
  const daily = state.quests.filter(q => q.daily);
  return { total: daily.length, left: daily.filter(q => !isDone(q, day)).length };
}

function profile(): Profile {
  const day = today();
  const xp = totalXp();
  const lvl = levelFromXp(xp);
  const quests = state.completions.filter(c => c.kind === 'quest');
  const perDay = new Map<string, number>();
  for (const c of quests) perDay.set(c.day, (perDay.get(c.day) ?? 0) + 1);
  const { current, best } = streaks(perDay.keys(), day);
  const stats = Object.fromEntries(STATS.map(s => [s, 0])) as Record<Stat, number>;
  for (const c of quests) if (c.stat) stats[c.stat] += statPoints(c.difficulty);
  const from = addDays(day, -13);
  const activity = Array.from({ length: 14 }, (_, i) => {
    const d = addDays(from, i);
    const list = state.completions.filter(c => c.day === d);
    return { day: d, xp: list.reduce((a, c) => a + c.xp, 0), count: list.filter(c => c.kind === 'quest').length };
  });
  const log = [
    ...state.completions.map(c => ({ type: c.kind, id: c.id, title: c.title, amount: c.xp, at: c.at })),
    ...state.purchases.map(p => ({ type: 'purchase' as const, id: p.id, title: p.title, amount: p.cost, at: p.at })),
  ].sort((a, b) => b.at - a.at).slice(0, 40);
  const daily = dailyProgress(day);
  return {
    user: user(), today: day, level: lvl.level, rank: rankFor(lvl.level),
    xp, xpInto: lvl.into, xpNeed: lvl.need, gold: balance(),
    streak: current, bestStreak: best, doneToday: perDay.get(day) ?? 0, total: quests.length,
    stats,
    achievements: achievements({
      total: quests.length, bestStreak: best, level: lvl.level,
      hasEpic: quests.some(c => c.difficulty === 3), purchases: state.purchases.length,
      maxPerDay: Math.max(0, ...perDay.values()), bonusDays: state.completions.filter(c => c.kind === 'bonus').length,
    }),
    log,
    activity,
    daily: { total: daily.total, done: daily.total - daily.left, bonus: { xp: DAILY_BONUS.xp, gold: DAILY_BONUS.gold }, bonusEarned: bonusToday(day) },
  };
}

function check(title: string, max: number) {
  const t = title.trim();
  if (!t) throw new ApiError(400, 'Введите название');
  return t.slice(0, max);
}

export const localApi = {
  state: () => ok({ profile: profile(), quests: [...state.quests].sort((a, b) => b.createdAt - a.createdAt).map(questDto), rewards: [...state.rewards].sort((a, b) => a.cost - b.cost || a.id - b.id) as Reward[] }),
  updateMe: async (data: { name?: string; hero?: string }) => {
    if (data.name?.trim()) state.name = data.name.trim().slice(0, 40);
    if (data.hero) state.hero = data.hero;
    save();
    return ok(user());
  },

  createQuest: async (i: QuestInput) => {
    const q = { id: nextId(), title: check(i.title, 120), difficulty: i.difficulty, stat: i.stat, daily: i.daily, createdAt: Date.now() };
    state.quests.push(q); save();
    return ok(questDto(q));
  },
  updateQuest: async (id: number, i: Partial<QuestInput>) => {
    const q = findQuest(id);
    Object.assign(q, i, i.title !== undefined ? { title: check(i.title, 120) } : {});
    save();
    return ok(questDto(q));
  },
  deleteQuest: async (id: number) => {
    findQuest(id);
    state.quests = state.quests.filter(q => q.id !== id);
    for (const c of state.completions) if (c.questId === id) c.questId = null;
    save();
  },
  complete: async (id: number) => {
    const q = findQuest(id);
    if (isDone(q)) throw new ApiError(409, 'Квест уже выполнен');
    const day = today();
    const before = levelFromXp(totalXp()).level;
    const d = DIFFICULTIES[q.difficulty];
    state.completions.push({ id: nextId(), questId: q.id, title: q.title, difficulty: q.difficulty, stat: q.stat, xp: d.xp, gold: d.gold, day, at: Date.now(), kind: 'quest' });
    let bonus = false;
    if (q.daily && dailyProgress(day).left === 0 && !bonusToday(day)) {
      state.completions.push({ id: nextId(), questId: null, title: DAILY_BONUS.title, difficulty: 0, stat: '', xp: DAILY_BONUS.xp, gold: DAILY_BONUS.gold, day, at: Date.now() + 1, kind: 'bonus' });
      bonus = true;
    }
    save();
    const after = levelFromXp(totalXp()).level;
    return ok({
      quest: questDto(q),
      gained: { xp: d.xp + (bonus ? DAILY_BONUS.xp : 0), gold: d.gold + (bonus ? DAILY_BONUS.gold : 0), bonus },
      levelUp: after > before ? after : null,
      profile: profile(),
    });
  },
  uncomplete: async (id: number) => {
    const q = findQuest(id);
    const day = today();
    const mine = state.completions.filter(c => c.questId === q.id && (!q.daily || c.day === day));
    const last = mine[mine.length - 1];
    if (!last) throw new ApiError(409, 'Квест ещё не выполнен');
    state.completions = state.completions.filter(c => c !== last && !(q.daily && c.kind === 'bonus' && c.day === day));
    save();
    return ok({ quest: questDto(q), profile: profile() });
  },

  createReward: async (i: RewardInput) => {
    const r = { id: nextId(), title: check(i.title, 100), cost: i.cost, createdAt: Date.now() };
    state.rewards.push(r); save();
    return ok(r as Reward);
  },
  updateReward: async (id: number, i: Partial<RewardInput>) => {
    const r = findReward(id);
    Object.assign(r, i, i.title !== undefined ? { title: check(i.title, 100) } : {});
    save();
    return ok(r as Reward);
  },
  deleteReward: async (id: number) => {
    findReward(id);
    state.rewards = state.rewards.filter(r => r.id !== id);
    save();
  },
  buy: async (id: number) => {
    const r = findReward(id);
    const gold = balance();
    if (gold < r.cost) throw new ApiError(409, `Не хватает ${r.cost - gold} монет`);
    const purchaseId = nextId();
    state.purchases.push({ id: purchaseId, rewardId: r.id, title: r.title, cost: r.cost, day: today(), at: Date.now() });
    save();
    return ok({ purchaseId, profile: profile() });
  },
  cancelPurchase: async (id: number) => {
    const before = state.purchases.length;
    state.purchases = state.purchases.filter(p => p.id !== id);
    if (state.purchases.length === before) throw new ApiError(404, 'Покупка не найдена');
    save();
    return ok({ profile: profile() });
  },
};
