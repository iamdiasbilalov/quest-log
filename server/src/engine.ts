/**
 * Игровой движок. Работает над данными одного пользователя в памяти и записывает
 * изменения через Sink. Сервер подставляет Sink, который пишет в PostgreSQL,
 * автономная версия в браузере — Sink, который сохраняет объект в localStorage.
 * Поэтому правила игры существуют в одном экземпляре.
 */
import * as G from './game.js';
import type { ItemId, Slot, Stat } from './game.js';

export type Kind = 'quest' | 'bonus' | 'chest' | 'challenge' | 'boss' | 'goal' | 'story' | 'focus';

export interface ChecklistItem { id: number; text: string; done: boolean }
export interface Checklist { day: string | null; items: ChecklistItem[] }

export interface UserData {
  name: string; hero: string | null; equipped: Partial<Record<Slot, string>>;
  /** Герои, открытые вне сюжета (выбранные до появления разблокировок). */
  heroes: string[];
  /** Сюжет включён. Без сюжета герои открываются по уровню. */
  story?: boolean;
}
export interface QuestRow {
  id: number; title: string; difficulty: number; stat: Stat; daily: boolean; days: number;
  due: string | null; remindAt: string | null; goalId: number | null; checklist: Checklist | null;
  sort: number; createdAt: number;
}
export interface GoalRow { id: number; title: string; createdAt: number }
export interface CompletionRow {
  id: number; questId: number | null; title: string; difficulty: number; stat: string;
  xp: number; gold: number; day: string; kind: Kind; ref: string | null; createdAt: number;
  /** За какого героя играли; null — запись старше героев, считается за Рыцаря. */
  hero?: string | null;
}
export interface RewardRow { id: number; title: string; cost: number; createdAt: number }
export interface PurchaseRow {
  id: number; kind: 'reward' | 'item' | 'freeze'; rewardId: number | null; item: string | null;
  title: string; cost: number; day: string; usedDay: string | null; createdAt: number;
}

export interface Tables { quests: QuestRow; goals: GoalRow; completions: CompletionRow; rewards: RewardRow; purchases: PurchaseRow }
export type Table = keyof Tables;
export type NewRow<T extends Table> = Omit<Tables[T], 'id'>;

export interface Data {
  user: UserData;
  skills: string[];
  quests: QuestRow[];
  goals: GoalRow[];
  completions: CompletionRow[];
  rewards: RewardRow[];
  purchases: PurchaseRow[];
}

/**
 * Куда записывать изменения. remove('quests'|'goals'|'rewards') должен обнулять ссылки
 * (questId, goalId, rewardId) в связанных строках — движок делает то же в памяти.
 */
export interface Sink {
  insert<T extends Table>(table: T, row: NewRow<T>): number;
  update<T extends Table>(table: T, id: number, patch: Partial<Tables[T]>): void;
  remove(table: Table, id: number): void;
  updateUser(patch: Partial<UserData>): void;
  addSkill(id: string): void;
}

export class GameError extends Error {
  constructor(public status: number, message: string, public code = 'error') { super(message); }
}
const notFound = (m: string) => new GameError(404, m, 'not_found');

export interface QuestInput {
  title: string; difficulty: number; stat: Stat; daily: boolean; days?: number;
  due?: string | null; remindAt?: string | null; goalId?: number | null; checklist?: { text: string; done?: boolean }[];
}

export class Game {
  constructor(
    private d: Data,
    private sink: Sink,
    readonly today: string,
    private now: () => number = Date.now,
    private rnd: () => number = Math.random,
  ) {
    // Данные старых версий: уже выбранный герой остаётся открытым.
    d.user.heroes ??= d.user.hero && d.user.hero !== 'knight' ? [d.user.hero] : [];
    d.user.story ??= true;
  }

  // ---------- запись ----------

  private ins<T extends Table>(table: T, row: NewRow<T>): Tables[T] {
    if (table === 'completions' && !('hero' in row)) row = { ...row, hero: this.hero() };
    const id = this.sink.insert(table, row);
    const full = { ...row, id } as Tables[T];
    (this.d[table] as Tables[T][]).push(full);
    return full;
  }
  private upd<T extends Table>(table: T, row: Tables[T], patch: Partial<Tables[T]>) {
    Object.assign(row, patch);
    this.sink.update(table, row.id, patch);
  }
  private del<T extends Table>(table: T, row: Tables[T]) {
    const rows = this.d[table] as Tables[T][];
    rows.splice(rows.indexOf(row), 1);
    this.sink.remove(table, row.id);
  }

  // ---------- вычисления ----------

  /** Текущий герой; по умолчанию — главный герой, Рыцарь. */
  hero(): G.HeroId {
    const h = this.d.user.hero as G.HeroId | null;
    return h && h in G.HERO_STATS ? h : 'knight';
  }
  private storyRef(hero: G.HeroId, n: number) { return hero === 'knight' ? `story:${n}` : `story:${hero}:${n}`; }
  storyOn() { return this.d.user.story !== false; }
  /** Открытые герои: Рыцарь, герои из сюжетов (или по уровню, если сюжет выключен) и выбранные раньше. */
  unlockedHeroes(): Set<G.HeroId> {
    const set = new Set<G.HeroId>(['knight']);
    for (const h of this.d.user.heroes) if (h in G.HERO_STATS) set.add(h as G.HeroId);
    if (!this.storyOn()) {
      const lvl = this.level().level;
      for (const h of G.HERO_IDS) if (lvl >= G.HERO_LEVELS[h]) set.add(h);
    }
    for (const [hero, a] of Object.entries(G.ARCS) as [G.HeroId, (typeof G.ARCS)[G.HeroId]][]) {
      for (const ch of a.chapters) if (ch.unlock && this.hasRef(this.storyRef(hero, ch.n))) set.add(ch.unlock);
    }
    return set;
  }

  private has(skill: G.SkillId) { return this.d.skills.includes(skill); }
  private totalXp(beforeDay?: string) {
    return this.d.completions.reduce((a, c) => a + (beforeDay && c.day >= beforeDay ? 0 : c.xp), 0);
  }
  balance() {
    return this.d.completions.reduce((a, c) => a + c.gold, 0) - this.d.purchases.reduce((a, p) => a + p.cost, 0);
  }
  level() { return G.levelFromXp(this.totalXp()); }
  private quests(kind: Kind = 'quest') { return this.d.completions.filter(c => c.kind === kind); }
  private hasRef(ref: string) { return this.d.completions.some(c => c.ref === ref); }

  private findQuest(id: number) {
    const q = this.d.quests.find(x => x.id === id);
    if (!q) throw notFound('Квест не найден');
    return q;
  }
  private findGoal(id: number) {
    const g = this.d.goals.find(x => x.id === id);
    if (!g) throw notFound('Цель не найдена');
    return g;
  }
  private findReward(id: number) {
    const r = this.d.rewards.find(x => x.id === id);
    if (!r) throw notFound('Награда не найдена');
    return r;
  }

  isDone(q: QuestRow, day = this.today) {
    return this.d.completions.some(c => c.questId === q.id && c.kind === 'quest' && (!q.daily || c.day === day));
  }
  isScheduledToday(q: QuestRow) { return q.daily && G.isScheduled(q.days, this.today); }
  private todays() { return this.d.quests.filter(q => this.isScheduledToday(q)); }

  /** Опыт и монеты за квест с учётом перка героя и навыков. */
  rewardFor(q: Pick<QuestRow, 'difficulty' | 'stat'>) {
    const base = G.DIFFICULTIES[q.difficulty];
    const hero: G.HeroId | null = this.hero();
    let xp: number = base.xp;
    if (hero && G.HERO_STATS[hero] === q.stat) xp *= 1 + G.HERO_PERK;
    if (q.difficulty >= 2 && this.has('epic')) xp *= 1.25;
    const gold = base.gold * (this.has('greed') ? 1.2 : 1);
    return { xp: Math.round(xp), gold: Math.round(gold) };
  }
  private bonusReward() {
    const k = this.has('rhythm') ? 1.5 : 1;
    return { xp: Math.round(G.DAILY_BONUS.xp * k), gold: Math.round(G.DAILY_BONUS.gold * k) };
  }
  private goalQuests(goalId: number) { return this.d.quests.filter(q => q.goalId === goalId && !q.daily); }
  private goalReward(n: number) { return { xp: 50 + 25 * n, gold: 20 + 10 * n }; }

  /** Дни, которые засчитываются в серию: дни с квестами и дни, закрытые заморозкой. */
  private activeDays() {
    const s = new Set(this.quests().map(c => c.day));
    for (const p of this.d.purchases) if (p.kind === 'freeze' && p.usedDay) s.add(p.usedDay);
    return s;
  }

  /**
   * Тратит заморозки на пропущенные дни, если их хватает, чтобы сохранить серию.
   * Вызывается перед каждым запросом. Возвращает, сколько заморозок потрачено.
   */
  settle(): number {
    const active = this.activeDays();
    const past = [...active].filter(d => d < this.today).sort();
    const last = past[past.length - 1];
    if (!last) return 0;
    const gap: string[] = [];
    for (let d = G.addDays(last, 1); d < this.today; d = G.addDays(d, 1)) gap.push(d);
    const free = this.d.purchases.filter(p => p.kind === 'freeze' && !p.usedDay);
    if (!gap.length || free.length < gap.length) return 0;
    gap.forEach((day, i) => this.upd('purchases', free[i], { usedDay: day }));
    return gap.length;
  }

  // ---------- представления ----------

  questDto(q: QuestRow) {
    const done = this.isDone(q);
    const doneDays = q.daily ? new Set(this.d.completions.filter(c => c.questId === q.id && c.kind === 'quest').map(c => c.day)) : null;
    const due = q.daily ? null : q.due;
    const dueState = q.daily
      ? (G.isScheduled(q.days, this.today) ? 'today' : 'off')
      : !due ? 'none' : due < this.today ? 'overdue' : due === this.today ? 'today' : 'later';
    const checklist = q.checklist
      ? q.checklist.items.map(i => ({ ...i, done: q.daily && q.checklist!.day !== this.today ? false : i.done }))
      : [];
    return {
      id: q.id, title: q.title, difficulty: q.difficulty, stat: q.stat, daily: q.daily, days: q.days,
      due, remindAt: q.remindAt, goalId: q.goalId, checklist, sort: q.sort,
      ...this.rewardFor(q), done, dueState,
      streak: doneDays ? G.habitStreak(doneDays, q.days, this.today) : 0,
      createdAt: q.createdAt,
    };
  }

  goalDto(g: GoalRow) {
    const qs = this.goalQuests(g.id);
    const done = qs.filter(q => this.isDone(q)).length;
    const completion = this.d.completions.find(c => c.ref === `goal:${g.id}`);
    return {
      id: g.id, title: g.title, total: qs.length, done, reward: this.goalReward(qs.length),
      completed: !!completion, completedAt: completion?.createdAt ?? null, createdAt: g.createdAt,
    };
  }

  week() {
    const ws = G.weekStart(this.today);
    const inWeek = this.d.completions.filter(c => c.day >= ws && c.day <= this.today);
    const quests = inWeek.filter(c => c.kind === 'quest');
    const k = this.has('challenger') ? 1.5 : 1;
    const challenges = G.weeklyChallenges(ws).map(c => {
      const progress = {
        total: quests.length,
        stat: quests.filter(x => x.stat === c.stat).length,
        hard: quests.filter(x => x.difficulty >= 2).length,
        perfect: inWeek.filter(x => x.kind === 'bonus').length,
        days: new Set(quests.map(x => x.day)).size,
      }[c.type];
      return {
        key: c.key, title: c.title, target: c.target, progress: Math.min(progress, c.target),
        reward: { xp: Math.round(c.xp * k), gold: Math.round(c.gold * k) },
        claimed: this.hasRef(`challenge:${ws}:${c.key}`),
      };
    });
    const idx = Math.floor(Date.parse(ws + 'T00:00:00Z') / 604800000) % G.BOSSES.length;
    const boss = G.BOSSES[(idx + G.BOSSES.length) % G.BOSSES.length];
    const hp = G.bossHp(G.levelFromXp(this.totalXp(ws)).level);
    const damage = Math.round(quests.reduce((a, c) => a + c.xp, 0) * (this.has('slayer') ? 1.25 : 1));
    const trophies = this.quests('boss').map(c => ({ title: c.title, day: c.day })).reverse();
    return {
      weekStart: ws,
      daysLeft: 6 - G.weekday(this.today),
      challenges,
      boss: { ...boss, hp, damage: Math.min(damage, hp), defeated: damage >= hp, claimed: this.hasRef(`boss:${ws}`), reward: G.BOSS_REWARD },
      trophies,
    };
  }

  /** Предмет есть у героя: куплен в магазине или получен за главу сюжета. */
  private owns(itemId: string) {
    const item = G.ITEMS.find(i => i.id === itemId);
    if (item && 'story' in item) return this.hasRef(`story:${item.story}`);
    return this.d.purchases.some(p => p.kind === 'item' && p.item === itemId);
  }

  shop() {
    return {
      items: G.ITEMS.map(i => ({ ...i, story: 'story' in i ? i.story : null, owned: this.owns(i.id), equipped: this.d.user.equipped[i.slot] === i.id })),
      freeze: { owned: this.d.purchases.filter(p => p.kind === 'freeze' && !p.usedDay).length, max: G.FREEZE.max, cost: this.freezeCost() },
    };
  }
  private freezeCost() { return this.has('frost') ? G.FREEZE.cost / 2 : G.FREEZE.cost; }

  // ---------- сюжет ----------

  /** Сюжет героя: главы по порядку. Прогресс главы — выполнения за этого героя после её открытия. */
  arc(hero: G.HeroId) {
    const rows = [...this.d.completions].sort((a, b) => a.createdAt - b.createdAt || a.id - b.id);
    // Когда был достигнут каждый уровень.
    const levelAt = new Map<number, number>([[1, 0]]);
    let xp = 0, lvl = 1;
    for (const c of rows) {
      xp += c.xp;
      const now = G.levelFromXp(xp).level;
      for (let l = lvl + 1; l <= now; l++) levelAt.set(l, c.createdAt);
      lvl = Math.max(lvl, now);
    }
    const mine = (c: CompletionRow) => (c.hero ?? 'knight') === hero;
    const unlocked = this.unlockedHeroes().has(hero);
    const streak = G.streaks(this.activeDays(), this.today).current;
    const slayer = this.has('slayer') ? 1.25 : 1;
    let prevDone = 0; // время прохождения предыдущей главы
    let open = unlocked; // предыдущая глава пройдена
    const chapters = G.ARCS[hero].chapters.map(ch => {
      const claim = rows.find(c => c.ref === this.storyRef(hero, ch.n));
      const reached = levelAt.get(ch.level);
      const status: 'done' | 'active' | 'locked' = claim ? 'done' : open && reached !== undefined ? 'active' : 'locked';
      let objectives = ch.objectives.map(o => ({ title: o.title, target: o.target, progress: 0 }));
      let damage = 0;
      if (status !== 'locked') {
        const start = Math.max(prevDone, reached ?? 0);
        const since = rows.filter(c => mine(c) && c.createdAt > start && (!claim || c.createdAt < claim.createdAt));
        const quests = since.filter(c => c.kind === 'quest');
        const count: Record<G.ObjectiveType, (o: G.Objective) => number> = {
          total: () => quests.length,
          stat: o => quests.filter(c => c.stat === o.stat).length,
          hard: () => quests.filter(c => c.difficulty >= 2).length,
          days: () => new Set(quests.map(c => c.day)).size,
          perfect: () => since.filter(c => c.kind === 'bonus').length,
          goal: () => since.filter(c => c.kind === 'goal').length,
          streak: () => streak,
        };
        objectives = ch.objectives.map(o => ({
          title: o.title, target: o.target, progress: claim ? o.target : Math.min(o.target, count[o.type](o)),
        }));
        damage = claim ? ch.boss.hp : Math.min(ch.boss.hp, Math.round(quests.reduce((a, c) => a + c.xp, 0) * slayer));
      }
      if (claim) prevDone = claim.createdAt;
      open = !!claim;
      const item = ch.reward.item ? G.ITEMS.find(i => i.id === ch.reward.item)! : null;
      return {
        n: ch.n, place: ch.place, level: ch.level, color: ch.color, scene: ch.scene, status,
        intro: ch.intro, outro: ch.outro,
        objectives,
        boss: { ...ch.boss, damage, defeated: damage >= ch.boss.hp },
        ready: status === 'active' && damage >= ch.boss.hp && objectives.every(o => o.progress >= o.target),
        reward: { xp: ch.reward.xp, gold: ch.reward.gold, item: item && { id: item.id, slot: item.slot, title: item.title }, hero: ch.unlock ?? null },
        doneDay: claim?.day ?? null,
      };
    });
    const current = chapters.find(c => c.status !== 'done') ?? null;
    return { hero, title: G.ARCS[hero].title, unlocked, chapters, current: current?.n ?? null, finished: !current };
  }

  /** Сюжет текущего героя и состав отряда. */
  story() {
    const unlocked = this.unlockedHeroes();
    const roster = G.HERO_IDS.map(id => {
      const a = unlocked.has(id) ? this.arc(id) : null;
      return {
        id, unlocked: unlocked.has(id), playing: id === this.hero(),
        title: G.ARCS[id].title,
        done: a ? a.chapters.filter(c => c.status === 'done').length : 0,
        total: G.ARCS[id].chapters.length,
        ready: !!a?.chapters.some(c => c.ready),
        source: G.unlockSource(id),
        level: G.HERO_LEVELS[id],
      };
    });
    return { ...this.arc(this.hero()), enabled: this.storyOn(), roster };
  }

  profile() {
    const { today } = this;
    const xp = this.totalXp();
    const lvl = G.levelFromXp(xp);
    const quests = this.quests();
    const perDay = new Map<string, number>();
    for (const c of quests) perDay.set(c.day, (perDay.get(c.day) ?? 0) + 1);
    const { current, best } = G.streaks(this.activeDays(), today);
    const stats = Object.fromEntries(G.STATS.map(s => [s, 0])) as Record<Stat, number>;
    for (const c of quests) if (c.stat in stats) stats[c.stat as Stat] += G.statPoints(c.difficulty);

    const from = G.addDays(today, -13);
    const activity = Array.from({ length: 14 }, (_, i) => {
      const day = G.addDays(from, i);
      const list = this.d.completions.filter(c => c.day === day);
      return { day, xp: list.reduce((a, c) => a + c.xp, 0), count: list.filter(c => c.kind === 'quest').length };
    });

    const log = [
      ...this.d.completions.map(c => ({ type: c.kind as string, id: c.id, title: c.title, amount: c.xp, gold: c.gold, at: c.createdAt })),
      ...this.d.purchases.map(p => ({ type: 'purchase', id: p.id, title: p.title, amount: p.cost, gold: -p.cost, at: p.createdAt })),
    ].sort((a, b) => b.at - a.at || b.id - a.id).slice(0, 40);

    const todays = this.todays();
    const chest = this.d.completions.find(c => c.ref === `chest:${today}`);
    const learned = new Set(this.d.skills);
    const points = Math.max(0, lvl.level - 1 - learned.size);
    const hero: G.HeroId | null = this.hero();

    return {
      user: { name: this.d.user.name, hero: this.hero(), equipped: this.d.user.equipped, story: this.storyOn() },
      today,
      level: lvl.level,
      rank: G.rankFor(lvl.level),
      xp, xpInto: lvl.into, xpNeed: lvl.need,
      gold: this.balance(),
      streak: current,
      bestStreak: best,
      petStage: G.petStage(current),
      doneToday: perDay.get(today) ?? 0,
      total: quests.length,
      stats,
      perk: hero ? { stat: G.HERO_STATS[hero], percent: G.HERO_PERK * 100 } : null,
      // Без сюжета сюжетные достижения не показываем.
      achievements: G.achievements({
        total: quests.length, bestStreak: best, level: lvl.level,
        hasEpic: quests.some(c => c.difficulty === 3), purchases: this.d.purchases.filter(p => p.kind === 'reward').length,
        maxPerDay: Math.max(0, ...perDay.values()), bonusDays: this.quests('bonus').length,
        bosses: this.quests('boss').length, goals: this.quests('goal').length, challenges: this.quests('challenge').length,
        chapters: this.quests('story').length,
        mainDone: G.CHAPTERS.every(ch => this.hasRef(this.storyRef('knight', ch.n))),
        heroes: this.unlockedHeroes().size,
      }).filter(a => this.storyOn() || !G.STORY_ACHIEVEMENTS.includes(a.id)),
      log,
      activity,
      daily: {
        total: todays.length,
        done: todays.filter(q => this.isDone(q)).length,
        bonus: this.bonusReward(),
        bonusEarned: this.hasRef(`bonus:${today}`),
      },
      chest: chest ? { xp: chest.xp, gold: chest.gold } : null,
      freezes: this.shop().freeze,
      skills: {
        points,
        list: G.SKILLS.map(s => ({ ...s, learned: learned.has(s.id), available: !learned.has(s.id) && lvl.level >= s.level && points > 0 })),
      },
    };
  }

  state() {
    return {
      profile: this.profile(),
      quests: [...this.d.quests].sort((a, b) => a.sort - b.sort || b.createdAt - a.createdAt).map(q => this.questDto(q)),
      goals: [...this.d.goals].sort((a, b) => b.createdAt - a.createdAt).map(g => this.goalDto(g)),
      rewards: [...this.d.rewards].sort((a, b) => a.cost - b.cost || a.id - b.id),
      week: this.week(),
      story: this.story(),
      shop: this.shop(),
      focus: this.focus(),
    };
  }

  // ---------- фокус ----------

  /** Выращенные кристаллы: минуты хранятся в difficulty, начало сессии — в ref `focus:<начало>`. */
  focus() {
    const list = this.quests('focus');
    const from = G.addDays(this.today, -6);
    const sum = (xs: CompletionRow[]) => xs.reduce((a, c) => a + c.difficulty, 0);
    return {
      minutes: [...G.FOCUS_MINUTES],
      today: sum(list.filter(c => c.day === this.today)),
      week: sum(list.filter(c => c.day >= from)),
      total: list.length,
      totalMinutes: sum(list),
      recent: [...list].sort((a, b) => b.createdAt - a.createdAt).slice(0, 40)
        .map(c => ({ id: c.id, minutes: c.difficulty, crystal: G.crystalFor(c.difficulty), day: c.day, at: c.createdAt })),
    };
  }

  claimFocus(minutes: number, startedAt: number) {
    if (!(G.FOCUS_MINUTES as readonly number[]).includes(minutes)) throw new GameError(400, 'Такой длительности нет', 'validation');
    const now = this.now();
    const end = startedAt + minutes * 60_000;
    if (!Number.isFinite(startedAt) || now - startedAt > 86_400_000) throw new GameError(400, 'Сессия слишком старая', 'validation');
    if (now < end - 5_000) throw new GameError(409, 'Кристалл ещё растёт', 'not_ready');
    const overlap = this.quests('focus').some(c => {
      const s = Number(c.ref?.split(':')[1]);
      return s < end && s + c.difficulty * 60_000 > startedAt;
    });
    if (overlap) throw new GameError(409, 'Этот кристалл уже в гроте', 'claimed');
    const before = this.level().level;
    const crystal = G.crystalFor(minutes);
    const r = G.focusReward(minutes);
    this.ins('completions', { questId: null, title: `Фокус ${minutes} мин: ${G.CRYSTALS[crystal].name}`, difficulty: minutes, stat: '', xp: r.xp, gold: r.gold, day: this.today, kind: 'focus', ref: `focus:${Math.round(startedAt)}`, createdAt: now });
    const after = this.level().level;
    return { gained: r, crystal, levelUp: after > before ? after : null };
  }

  // ---------- квесты ----------

  private normalizeChecklist(items: { text: string; done?: boolean }[] | undefined): Checklist | null {
    if (!items?.length) return null;
    return { day: this.today, items: items.slice(0, 30).map((i, n) => ({ id: n + 1, text: i.text.trim().slice(0, 100), done: !!i.done })).filter(i => i.text) };
  }
  private checkGoal(goalId: number | null | undefined) {
    if (goalId != null) this.findGoal(goalId);
    return goalId ?? null;
  }

  createQuest(i: QuestInput) {
    const minSort = Math.min(0, ...this.d.quests.map(q => q.sort));
    const q = this.ins('quests', {
      title: i.title, difficulty: i.difficulty, stat: i.stat, daily: i.daily,
      days: i.daily ? (i.days || G.ALL_DAYS) : G.ALL_DAYS,
      due: i.daily ? null : i.due ?? null,
      remindAt: i.remindAt ?? null,
      goalId: this.checkGoal(i.goalId),
      checklist: this.normalizeChecklist(i.checklist),
      sort: minSort - 1,
      createdAt: this.now(),
    });
    return { quest: this.questDto(q) };
  }

  updateQuest(id: number, i: Partial<QuestInput>) {
    const q = this.findQuest(id);
    const patch: Partial<QuestRow> = {};
    if (i.title !== undefined) patch.title = i.title;
    if (i.difficulty !== undefined) patch.difficulty = i.difficulty;
    if (i.stat !== undefined) patch.stat = i.stat;
    if (i.daily !== undefined) patch.daily = i.daily;
    if (i.days !== undefined) patch.days = i.days || G.ALL_DAYS;
    if (i.due !== undefined) patch.due = i.due;
    if (i.remindAt !== undefined) patch.remindAt = i.remindAt;
    if (i.goalId !== undefined) patch.goalId = this.checkGoal(i.goalId);
    if (i.checklist !== undefined) patch.checklist = this.normalizeChecklist(i.checklist);
    if ((patch.daily ?? q.daily) && q.due) patch.due = null;
    this.upd('quests', q, patch);
    return { quest: this.questDto(q) };
  }

  /** Отметить пункт чек-листа. Для повторяющихся квестов отметки сбрасываются каждый день. */
  toggleStep(id: number, stepId: number, done: boolean) {
    const q = this.findQuest(id);
    if (!q.checklist) throw notFound('Пункт не найден');
    const fresh = q.daily && q.checklist.day !== this.today;
    const items = q.checklist.items.map(s => ({ ...s, done: s.id === stepId ? done : fresh ? false : s.done }));
    if (!items.some(s => s.id === stepId)) throw notFound('Пункт не найден');
    this.upd('quests', q, { checklist: { day: this.today, items } });
    return { quest: this.questDto(q) };
  }

  deleteQuest(id: number) {
    const q = this.findQuest(id);
    for (const c of this.d.completions) if (c.questId === id) c.questId = null;
    this.del('quests', q);
    return {};
  }

  reorder(ids: number[]) {
    const pos = new Map(ids.map((id, i) => [id, i]));
    const rest = this.d.quests.filter(q => !pos.has(q.id)).sort((a, b) => a.sort - b.sort);
    rest.forEach((q, i) => pos.set(q.id, ids.length + i));
    for (const q of this.d.quests) {
      const s = pos.get(q.id)!;
      if (q.sort !== s) this.upd('quests', q, { sort: s });
    }
    return {};
  }

  complete(id: number) {
    const q = this.findQuest(id);
    if (this.isDone(q)) throw new GameError(409, 'Квест уже выполнен', 'already_done');
    const { today } = this;
    const before = this.level().level;
    const r = this.rewardFor(q);
    const t = this.now();
    this.ins('completions', { questId: q.id, title: q.title, difficulty: q.difficulty, stat: q.stat, xp: r.xp, gold: r.gold, day: today, kind: 'quest', ref: null, createdAt: t });
    let xp = r.xp;
    let gold = r.gold;

    // Сундук за первый квест дня.
    let chest: G.ChestLoot | null = null;
    if (!this.hasRef(`chest:${today}`)) {
      chest = G.rollChest(this.rnd, this.has('lucky'));
      this.ins('completions', { questId: null, title: `Сундук дня: ${chest.label}`, difficulty: 0, stat: '', xp: chest.xp, gold: chest.gold, day: today, kind: 'chest', ref: `chest:${today}`, createdAt: t + 1 });
      xp += chest.xp; gold += chest.gold;
    }

    // Бонус дня за все квесты на сегодня.
    let bonus = false;
    if (this.isScheduledToday(q) && this.todays().every(x => this.isDone(x)) && !this.hasRef(`bonus:${today}`)) {
      const b = this.bonusReward();
      this.ins('completions', { questId: null, title: G.DAILY_BONUS.title, difficulty: 0, stat: '', xp: b.xp, gold: b.gold, day: today, kind: 'bonus', ref: `bonus:${today}`, createdAt: t + 2 });
      xp += b.xp; gold += b.gold; bonus = true;
    }

    // Большая цель: все её шаги выполнены.
    let goal: { title: string; xp: number; gold: number } | null = null;
    if (q.goalId != null && !q.daily && !this.hasRef(`goal:${q.goalId}`)) {
      const g = this.d.goals.find(x => x.id === q.goalId);
      const steps = this.goalQuests(q.goalId);
      if (g && steps.every(s => this.isDone(s))) {
        const gr = this.goalReward(steps.length);
        this.ins('completions', { questId: null, title: `Цель достигнута: ${g.title}`, difficulty: 0, stat: '', xp: gr.xp, gold: gr.gold, day: today, kind: 'goal', ref: `goal:${g.id}`, createdAt: t + 3 });
        xp += gr.xp; gold += gr.gold; goal = { title: g.title, ...gr };
      }
    }

    const after = this.level().level;
    return { quest: this.questDto(q), gained: { xp, gold, base: r, chest, bonus, goal }, levelUp: after > before ? after : null };
  }

  uncomplete(id: number) {
    const q = this.findQuest(id);
    const { today } = this;
    const mine = this.d.completions.filter(c => c.questId === q.id && c.kind === 'quest' && (!q.daily || c.day === today));
    const last = mine.sort((a, b) => a.createdAt - b.createdAt || a.id - b.id).pop();
    if (!last) throw new GameError(409, 'Квест ещё не выполнен', 'not_done');
    this.del('completions', last);
    // Забираем награды, которые больше не заслужены.
    const drop = (ref: string) => { const c = this.d.completions.find(x => x.ref === ref); if (c) this.del('completions', c); };
    if (this.isScheduledToday(q)) drop(`bonus:${today}`);
    if (!this.d.completions.some(c => c.kind === 'quest' && c.day === today)) drop(`chest:${today}`);
    if (q.goalId != null && !q.daily) drop(`goal:${q.goalId}`);
    return { quest: this.questDto(q) };
  }

  // ---------- цели ----------

  createGoal(title: string) {
    return { goal: this.goalDto(this.ins('goals', { title, createdAt: this.now() })) };
  }
  updateGoal(id: number, title: string) {
    const g = this.findGoal(id);
    this.upd('goals', g, { title });
    return { goal: this.goalDto(g) };
  }
  deleteGoal(id: number) {
    const g = this.findGoal(id);
    for (const q of this.d.quests) if (q.goalId === id) q.goalId = null;
    this.del('goals', g);
    return {};
  }

  // ---------- награды и магазин ----------

  createReward(i: { title: string; cost: number }) {
    return { reward: this.ins('rewards', { ...i, createdAt: this.now() }) };
  }
  updateReward(id: number, i: Partial<{ title: string; cost: number }>) {
    const r = this.findReward(id);
    this.upd('rewards', r, i);
    return { reward: r };
  }
  deleteReward(id: number) {
    const r = this.findReward(id);
    for (const p of this.d.purchases) if (p.rewardId === id) p.rewardId = null;
    this.del('rewards', r);
    return {};
  }

  private pay(cost: number, row: Omit<NewRow<'purchases'>, 'cost' | 'day' | 'createdAt' | 'usedDay'>) {
    const gold = this.balance();
    if (gold < cost) throw new GameError(409, `Не хватает ${cost - gold} монет`, 'not_enough_gold');
    return this.ins('purchases', { ...row, cost, day: this.today, usedDay: null, createdAt: this.now() });
  }

  buyReward(id: number) {
    const r = this.findReward(id);
    return { purchaseId: this.pay(r.cost, { kind: 'reward', rewardId: r.id, item: null, title: r.title }).id };
  }

  buyItem(itemId: string) {
    const item = G.ITEMS.find(i => i.id === itemId);
    if (!item) throw notFound('Предмет не найден');
    if ('story' in item) throw new GameError(409, `Этот предмет — награда за главу ${item.story} сюжета`, 'story_item');
    if (this.owns(itemId)) throw new GameError(409, 'Уже куплено', 'owned');
    const p = this.pay(item.cost, { kind: 'item', rewardId: null, item: item.id, title: item.title });
    this.equip(item.slot, item.id);
    return { purchaseId: p.id };
  }

  equip(slot: Slot, itemId: string | null) {
    if (itemId) {
      const item = G.ITEMS.find(i => i.id === itemId);
      if (!item || item.slot !== slot) throw notFound('Предмет не найден');
      if (!this.owns(itemId)) throw new GameError(409, 'Сначала получите предмет', 'not_owned');
    }
    const equipped = { ...this.d.user.equipped, [slot]: itemId ?? undefined };
    if (!itemId) delete equipped[slot];
    this.d.user.equipped = equipped;
    this.sink.updateUser({ equipped });
    return {};
  }

  buyFreeze() {
    if (this.shop().freeze.owned >= G.FREEZE.max) throw new GameError(409, `Можно держать не больше ${G.FREEZE.max} заморозок`, 'limit');
    return { purchaseId: this.pay(this.freezeCost(), { kind: 'freeze', rewardId: null, item: null, title: 'Заморозка серии' }).id };
  }

  cancelPurchase(id: number) {
    const p = this.d.purchases.find(x => x.id === id);
    if (!p) throw notFound('Покупка не найдена');
    if (p.usedDay) throw new GameError(409, 'Заморозка уже потрачена', 'used');
    if (p.kind === 'item' && p.item) {
      const item = G.ITEMS.find(i => i.id === p.item);
      if (item && this.d.user.equipped[item.slot] === item.id) this.equip(item.slot, null);
    }
    this.del('purchases', p);
    return {};
  }

  // ---------- герой ----------

  learnSkill(id: string) {
    const s = G.SKILLS.find(x => x.id === id);
    if (!s) throw notFound('Навык не найден');
    const skill = this.profile().skills.list.find(x => x.id === id)!;
    if (skill.learned) throw new GameError(409, 'Навык уже изучен', 'learned');
    if (this.level().level < s.level) throw new GameError(409, `Навык откроется на ${s.level} уровне`, 'locked');
    if (!skill.available) throw new GameError(409, 'Нет свободных очков навыков', 'no_points');
    this.d.skills.push(id);
    this.sink.addSkill(id);
    return {};
  }

  setUser(input: { name?: string; hero?: string; story?: boolean }) {
    const patch: Partial<UserData> = {};
    if (input.name !== undefined) patch.name = input.name;
    if (input.story !== undefined && input.story !== this.storyOn()) {
      // Уже открытые герои остаются открытыми при любом переключении.
      patch.heroes = [...this.unlockedHeroes()].filter(h => h !== 'knight');
      patch.story = input.story;
    }
    if (input.hero !== undefined) {
      const hero = input.hero as G.HeroId;
      if (!(hero in G.HERO_STATS)) throw notFound('Герой не найден');
      const open = new Set([...this.unlockedHeroes(), ...(patch.heroes ?? []) as G.HeroId[]]);
      if (patch.story === false && this.level().level >= G.HERO_LEVELS[hero]) open.add(hero);
      if (!open.has(hero)) {
        const src = G.unlockSource(hero);
        const off = (patch.story ?? this.storyOn()) === false;
        throw new GameError(409, off ? `Герой откроется на ${G.HERO_LEVELS[hero]} уровне`
          : src ? `Этот герой присоединится после главы ${src.chapter} «${src.place}»` : 'Герой ещё не открыт', 'locked');
      }
      patch.hero = hero;
    }
    Object.assign(this.d.user, patch);
    this.sink.updateUser(patch);
    return {};
  }

  // ---------- неделя ----------

  claimChallenge(key: string) {
    const w = this.week();
    const c = w.challenges.find(x => x.key === key);
    if (!c) throw notFound('Испытание не найдено');
    if (c.claimed) throw new GameError(409, 'Награда уже получена', 'claimed');
    if (c.progress < c.target) throw new GameError(409, 'Испытание ещё не пройдено', 'not_ready');
    this.ins('completions', { questId: null, title: `Испытание: ${c.title}`, difficulty: 0, stat: '', ...c.reward, day: this.today, kind: 'challenge', ref: `challenge:${w.weekStart}:${key}`, createdAt: this.now() });
    return { gained: c.reward };
  }

  claimBoss() {
    const w = this.week();
    if (w.boss.claimed) throw new GameError(409, 'Награда уже получена', 'claimed');
    if (!w.boss.defeated) throw new GameError(409, 'Босс ещё не побеждён', 'not_ready');
    this.ins('completions', { questId: null, title: `Побеждён босс: ${w.boss.name}`, difficulty: 0, stat: '', ...G.BOSS_REWARD, day: this.today, kind: 'boss', ref: `boss:${w.weekStart}`, createdAt: this.now() });
    return { gained: G.BOSS_REWARD };
  }

  claimStory(n: number) {
    if (!this.storyOn()) throw new GameError(409, 'Сюжет выключен', 'story_off');
    const hero = this.hero();
    const ch = this.arc(hero).chapters.find(c => c.n === n);
    if (!ch) throw notFound('Глава не найдена');
    if (ch.status === 'done') throw new GameError(409, 'Глава уже пройдена', 'claimed');
    if (ch.status === 'locked') throw new GameError(409, ch.level > this.level().level ? `Глава откроется на ${ch.level} уровне` : 'Сначала пройди прошлую главу', 'locked');
    if (!ch.ready) throw new GameError(409, 'Сначала выполни задания главы и победи босса', 'not_ready');
    const before = this.level().level;
    const { xp, gold, item } = ch.reward;
    this.ins('completions', { questId: null, title: `Глава ${n} пройдена: ${ch.place}`, difficulty: 0, stat: '', xp, gold, day: this.today, kind: 'story', ref: this.storyRef(hero, n), createdAt: this.now() });
    if (item) this.equip(item.slot, item.id);
    const after = this.level().level;
    return { gained: { xp, gold }, item, unlocked: ch.reward.hero, chapter: n, levelUp: after > before ? after : null };
  }
}

/** Стартовые примеры для нового игрока. */
export function seed(game: Game) {
  const quests: [string, number, Stat, boolean][] = [
    ['Выпить 2 литра воды', 0, 'body', true],
    ['Прочитать 20 страниц', 1, 'mind', true],
    ['10 минут без телефона перед сном', 0, 'spirit', true],
    ['Пробежать 5 км', 2, 'body', false],
    ['Разобрать рабочую почту', 1, 'skill', false],
  ];
  for (const [title, difficulty, stat, daily] of [...quests].reverse()) game.createQuest({ title, difficulty, stat, daily });
  for (const [title, cost] of [['Серия любимого сериала', 30], ['Вкусный кофе', 50], ['Вечер видеоигр', 120]] as const) game.createReward({ title, cost });
}

export type GameState = ReturnType<Game['state']>;
export type CompleteResult = ReturnType<Game['complete']>;
export type { ItemId };

/**
 * Sink для данных в памяти (автономная версия и тесты): движок сам меняет `data`,
 * здесь только выдаются новые id и сообщается об изменениях.
 */
export function memorySink(data: Data, onChange: () => void = () => {}): Sink {
  let last = Math.max(0, ...(['quests', 'goals', 'completions', 'rewards', 'purchases'] as const).flatMap(t => data[t].map(r => r.id)));
  return {
    insert() { last++; queueMicrotask(onChange); return last; },
    update() { queueMicrotask(onChange); },
    remove() { queueMicrotask(onChange); },
    updateUser() { queueMicrotask(onChange); },
    addSkill() { queueMicrotask(onChange); },
  };
}

export const emptyData = (): Data => ({ user: { name: '', hero: null, equipped: {}, heroes: [] }, skills: [], quests: [], goals: [], completions: [], rewards: [], purchases: [] });
