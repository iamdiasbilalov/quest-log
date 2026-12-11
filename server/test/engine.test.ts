import { describe, expect, it } from 'vitest';
import { Game, emptyData, memorySink, type Data } from '../src/engine.js';
import { addDays, weekStart } from '../src/game.js';

const MON = '2026-12-07';

/** Игра на определённый день; данные общие, чтобы «прожить» несколько дней. */
function world(seed = 0.5) {
  const data: Data = emptyData();
  const sink = memorySink(data);
  let t = 1_000_000;
  const on = (day: string) => new Game(data, sink, day, () => ++t, () => seed);
  return { data, on };
}

describe('quests and rewards', () => {
  it('applies the hero perk and skills to rewards', () => {
    const { data, on } = world();
    const g = on(MON);
    const { quest } = g.createQuest({ title: 'Бег', difficulty: 2, stat: 'body', daily: false });
    expect([quest.xp, quest.gold]).toEqual([50, 25]);
    data.user.hero = 'knight';
    expect(on(MON).questDto(data.quests[0]).xp).toBe(60);
    data.skills.push('epic', 'greed');
    expect(on(MON).rewardFor({ difficulty: 2, stat: 'body' })).toEqual({ xp: 75, gold: 30 });
  });

  it('gives a chest for the first quest of the day and takes it back on undo', () => {
    const { on } = world(0.2); // 0.2 → монеты
    const g = on(MON);
    const a = g.createQuest({ title: 'A', difficulty: 0, stat: 'mind', daily: false }).quest;
    const b = g.createQuest({ title: 'B', difficulty: 0, stat: 'mind', daily: false }).quest;
    const r1 = g.complete(a.id);
    expect(r1.gained.chest).not.toBeNull();
    expect(g.complete(b.id).gained.chest).toBeNull();
    g.uncomplete(b.id);
    expect(g.profile().chest).not.toBeNull();
    g.uncomplete(a.id);
    expect(g.profile().chest).toBeNull();
    expect(g.balance()).toBe(0);
  });

  it('completes a big goal when all its steps are done', () => {
    const { on } = world();
    const g = on(MON);
    const goal = g.createGoal('Выучить английский').goal;
    const s1 = g.createQuest({ title: 'Курс A1', difficulty: 1, stat: 'mind', daily: false, goalId: goal.id }).quest;
    const s2 = g.createQuest({ title: 'Курс A2', difficulty: 1, stat: 'mind', daily: false, goalId: goal.id }).quest;
    expect(g.complete(s1.id).gained.goal).toBeNull();
    const r = g.complete(s2.id);
    expect(r.gained.goal).toEqual({ title: 'Выучить английский', xp: 100, gold: 40 });
    expect(g.state().goals[0]).toMatchObject({ total: 2, done: 2, completed: true });
    g.uncomplete(s2.id);
    expect(g.state().goals[0].completed).toBe(false);
  });

  it('keeps checklist steps and resets them daily for repeating quests', () => {
    const { on } = world();
    const g = on(MON);
    const q = g.createQuest({ title: 'Зарядка', difficulty: 0, stat: 'body', daily: true, checklist: [{ text: 'Отжимания' }, { text: 'Присед' }] }).quest;
    g.toggleStep(q.id, 1, true);
    expect(on(MON).state().quests[0].checklist.map(s => s.done)).toEqual([true, false]);
    expect(on(addDays(MON, 1)).state().quests[0].checklist.map(s => s.done)).toEqual([false, false]);
  });

  it('reorders quests', () => {
    const { on } = world();
    const g = on(MON);
    const ids = ['A', 'B', 'C'].map(t => g.createQuest({ title: t, difficulty: 0, stat: 'body', daily: false }).quest.id);
    expect(g.state().quests.map(q => q.title)).toEqual(['C', 'B', 'A']);
    g.reorder([ids[0], ids[2], ids[1]]);
    expect(g.state().quests.map(q => q.title)).toEqual(['A', 'C', 'B']);
  });

  it('marks overdue and due-today one-time quests', () => {
    const { on } = world();
    const g = on(MON);
    g.createQuest({ title: 'Старый', difficulty: 0, stat: 'body', daily: false, due: addDays(MON, -1) });
    g.createQuest({ title: 'Сегодня', difficulty: 0, stat: 'body', daily: false, due: MON });
    g.createQuest({ title: 'Потом', difficulty: 0, stat: 'body', daily: false, due: addDays(MON, 3) });
    expect(Object.fromEntries(g.state().quests.map(q => [q.title, q.dueState]))).toEqual({ 'Старый': 'overdue', 'Сегодня': 'today', 'Потом': 'later' });
  });
});

describe('schedule, bonus and streaks', () => {
  it('counts only quests scheduled for today in the daily bonus', () => {
    const { on } = world();
    const g = on(MON); // понедельник
    const every = g.createQuest({ title: 'Каждый день', difficulty: 0, stat: 'body', daily: true }).quest;
    g.createQuest({ title: 'Только по средам', difficulty: 0, stat: 'body', daily: true, days: 0b0000100 });
    expect(g.profile().daily.total).toBe(1);
    expect(g.complete(every.id).gained.bonus).toBe(true);
  });

  it('keeps a habit streak across unscheduled days', () => {
    const { on } = world();
    const q = on(MON).createQuest({ title: 'Пн/Ср/Пт', difficulty: 0, stat: 'body', daily: true, days: 0b0010101 }).quest;
    on(MON).complete(q.id);
    on(addDays(MON, 2)).complete(q.id); // среда
    const fri = on(addDays(MON, 4));
    expect(fri.state().quests[0].streak).toBe(2);
    fri.complete(q.id);
    expect(fri.state().quests[0].streak).toBe(3);
    // Пропущенная пятница рвёт серию к понедельнику.
    expect(on(addDays(MON, 9)).state().quests[0].streak).toBe(0);
  });

  it('spends freezes to save the streak only when there are enough', () => {
    const { data, on } = world();
    const g = on(MON);
    const q = g.createQuest({ title: 'A', difficulty: 3, stat: 'body', daily: true }).quest;
    g.complete(q.id);
    g.buyFreeze();
    expect(g.profile().freezes.owned).toBe(1);
    // Пропущен вторник: в среду заморозка закрывает его.
    const wed = on(addDays(MON, 2));
    expect(wed.settle()).toBe(1);
    expect(wed.profile().streak).toBe(2);
    expect(data.purchases[0].usedDay).toBe(addDays(MON, 1));
    // Пропущено два дня подряд, а заморозок нет — серия обрывается.
    const sat = on(addDays(MON, 5));
    expect(sat.settle()).toBe(0);
    expect(sat.profile().streak).toBe(0);
  });
});

describe('progression', () => {
  it('gives one skill point per level and respects level requirements', () => {
    const { on } = world();
    const g = on(MON);
    expect(() => g.learnSkill('greed')).toThrow(/откроется на 2 уровне/);
    const q = g.createQuest({ title: 'Эпик', difficulty: 3, stat: 'body', daily: false }).quest;
    g.complete(q.id); // 100 XP → уровень 2
    expect(g.profile().skills.points).toBe(1);
    g.learnSkill('greed');
    expect(g.profile().skills.points).toBe(0);
    expect(() => g.learnSkill('greed')).toThrow(/уже изучен/);
  });

  it('buys, equips and refunds cosmetic items', () => {
    const { data, on } = world();
    const g = on(MON);
    expect(() => g.buyItem('pet-slime')).toThrow(/Не хватает/);
    data.completions.push({ id: 900, questId: null, title: 'тест', difficulty: 0, stat: '', xp: 0, gold: 500, day: MON, kind: 'challenge', ref: null, createdAt: 1 });
    const { purchaseId } = g.buyItem('pet-slime');
    expect(data.user.equipped.pet).toBe('pet-slime');
    g.equip('pet', null);
    expect(data.user.equipped.pet).toBeUndefined();
    g.equip('pet', 'pet-slime');
    g.cancelPurchase(purchaseId);
    expect(data.user.equipped.pet).toBeUndefined();
    expect(g.balance()).toBe(500);
  });

  it('tracks weekly challenges and the boss', () => {
    const { on } = world();
    const g = on(MON);
    const w = g.week();
    expect(w.weekStart).toBe(weekStart(MON));
    expect(w.challenges).toHaveLength(3);
    expect(() => g.claimBoss()).toThrow(/ещё не побеждён/);
    for (let i = 0; i < 4; i++) g.complete(g.createQuest({ title: `E${i}`, difficulty: 3, stat: 'body', daily: false }).quest.id);
    const after = g.week();
    expect(after.boss.damage).toBe(after.boss.hp); // 400 урона ≥ 340 HP
    expect(g.claimBoss().gained).toEqual({ xp: 200, gold: 100 });
    expect(g.week().boss.claimed).toBe(true);
    expect(() => g.claimBoss()).toThrow(/уже получена/);
  });
});
