import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api, appConfig, friends, isLocal, me, setUnauthorizedHandler, token, type FriendsState, type Res } from './api';
import { connectCloud, onExternalChange } from './local/store';
import { online } from './local/online';
import { Ctx, fly, type GameCtx } from './game';
import { play } from './sound';
import type { GameState, Goal, Quest, Reward, User } from './types';
import { AuthScreen } from './components/AuthScreen';
import { HeroHeader } from './components/HeroHeader';
import { QuestSheet } from './components/QuestSheet';
import { RewardSheet } from './components/RewardSheet';
import { HeroPicker } from './components/HeroPicker';
import { AdminPanel } from './components/AdminPanel';
import { heroById } from './components/Avatar';
import { SettingsSheet } from './components/SettingsSheet';
import { StoryModeSheet } from './components/StoryMode';
import { Celebrate } from './components/Celebrate';
import { QuestsTab } from './components/QuestsTab';
import { GoalSheet, GoalsTab } from './components/GoalsTab';
import { AdventureTab, ChapterSheet, heroAcc } from './components/Story';
import { ShopTab } from './components/ShopTab';
import { HeroTab } from './components/HeroTab';
import { FriendsBlock } from './components/Friends';
import { FocusScreen, hasFocusSession } from './components/Focus';
import { TabBar, type Tab } from './components/TabBar';

type Modal =
  | { kind: 'quest'; quest?: Quest; preset?: { goalId?: number } }
  | { kind: 'goal'; goal?: Goal }
  | { kind: 'reward'; reward?: Reward }
  | { kind: 'celebrate'; type: 'level' | 'goal'; title: string; text: string }
  | { kind: 'settings' }
  | { kind: 'hero'; first?: boolean }
  | { kind: 'chapter'; n: number; end: boolean; gained?: { xp: number; gold: number; levelUp: number | null } }
  /** Смена режима игры; back — куда вернуться, если передумал. */
  | { kind: 'mode'; back: Modal }
  | null;

interface Toast { text: string; undo?: () => void }

export function App() {
  const [authed, setAuthed] = useState(isLocal || !!token.get());
  const [s, setS] = useState<GameState | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [adminOpen, setAdminOpen] = useState(false);
  const [focusOpen, setFocusOpen] = useState(hasFocusSession);
  const [, setCfgTick] = useState(0);
  const [announcement, setAnnouncement] = useState('');
  const [hiddenAnn, setHiddenAnn] = useState(() => { try { return localStorage.getItem('questlog.announcement.hidden') ?? ''; } catch { return ''; } });
  const email = user?.email;
  const [cloud, setCloud] = useState(false);
  const [cloudChecked, setCloudChecked] = useState(!isLocal);
  const [fr, setFr] = useState<FriendsState | null>(null);
  const [frError, setFrError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [tab, setTab] = useState<Tab>('quests');
  const [modal, setModal] = useState<Modal>(null);
  const [toastMsg, setToast] = useState<Toast | null>(null);
  const [busy, setBusy] = useState<Set<number>>(new Set());
  const toastTimer = useRef<number>(undefined);

  const toast = useCallback((text: string, undo?: () => void) => {
    setToast({ text, undo });
    clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 4500);
  }, []);

  const run = useCallback(async <T extends Res>(p: Promise<T>): Promise<T | null> => {
    try {
      const r = await p;
      setS(r.state);
      if (r.freezesUsed) toast(`Заморозка спасла серию (${r.freezesUsed} дн.)`);
      return r;
    } catch (e) {
      toast((e as Error).message);
      return null;
    }
  }, [toast]);

  /** Друзья: список, заявки и «подбодрили» — показываем новое подбадривание один раз. */
  const loadFriends = useCallback(async () => {
    if (isLocal && !online.connected) return;
    try {
      const st = await friends.list();
      setFr(st); setFrError('');
      let seen = 0;
      try { seen = Number(localStorage.getItem('questlog.cheers.seen') ?? 0); } catch { /* ignore */ }
      const fresh = st.friends.filter(f => f.cheeredMe && f.cheeredMe > seen);
      if (fresh.length) {
        try { localStorage.setItem('questlog.cheers.seen', String(Math.max(...fresh.map(f => f.cheeredMe!)))); } catch { /* ignore */ }
        const who = fresh.map(f => f.name);
        toast(who.length === 1 ? `🔥 ${who[0]} подбадривает тебя — так держать!` : `🔥 Тебя подбадривают: ${who.join(', ')}`);
      }
    } catch (e) { setFrError((e as Error).message); }
  }, [toast]);

  const load = useCallback(async () => {
    try { setS(await api.state()); setLoadError(''); }
    catch (e) { setLoadError((e as Error).message); }
  }, []);

  useEffect(() => { setUnauthorizedHandler(() => { setAuthed(false); setS(null); }); }, []);
  useEffect(() => { if (authed) load(); }, [authed, load]);
  useEffect(() => {
    if (!authed || isLocal) return;
    me().then(setUser).catch(() => {});
    loadFriends();
    appConfig().then(c => setAnnouncement(c.announcement)).catch(() => {});
  }, [authed, loadFriends]);
  useEffect(() => {
    if (!isLocal) return;
    onExternalChange(load);
    // Онлайн-режим артефакта: объявление, блокировки и набор игроков приходят из общей базы.
    online.onConfig(() => { setAnnouncement(online.config.announcement); setCfgTick(t => t + 1); });
    connectCloud().then(ok => {
      setCloud(ok); setCloudChecked(true);
      if (ok) { me().then(setUser); setAnnouncement(online.config.announcement); loadFriends(); }
    });
  }, [load, loadFriends]);
  // Ежедневные квесты сбрасываются в полночь: обновляемся при возвращении в приложение.
  useEffect(() => {
    const onVis = () => { if (!document.hidden && authed) { load(); loadFriends(); } };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [authed, load, loadFriends]);

  const heroMissing = !!s && !s.profile.user.hero;
  useEffect(() => { if (heroMissing) setModal(m => m ?? { kind: 'hero', first: true }); }, [heroMissing]);

  // Когда у текущего героя открывается новая глава, один раз показываем её вступление.
  const storyHero = s?.story.enabled ? s.story.hero : undefined;
  const openChapter = s && !heroMissing ? s.story.chapters.find(c => c.status === 'active')?.n : undefined;
  useEffect(() => {
    if (!openChapter || !storyHero || modal) return;
    const key = `questlog.story.seen.${storyHero}`;
    const seen = Number(localStorage.getItem(key) ?? (storyHero === 'knight' ? localStorage.getItem('questlog.story.seen') : 0) ?? 0);
    if (openChapter <= seen) return;
    localStorage.setItem(key, String(openChapter));
    setModal({ kind: 'chapter', n: openChapter, end: false });
  }, [openChapter, storyHero, modal]);

  /** Сменить героя: его история становится текущей. */
  const pickHero = useCallback(async (id: string) => {
    try {
      await api.updateMe({ hero: id });
      await load();
      play('level');
      toast(`Теперь ты играешь за ${heroAcc(id)}`);
      return true;
    } catch (e) {
      toast((e as Error).message);
      return false;
    }
  }, [load, toast]);

  const withBusy = useCallback(async (id: number, fn: () => Promise<void>) => {
    setBusy(b => new Set(b).add(id));
    try { await fn(); } finally { setBusy(b => { const n = new Set(b); n.delete(id); return n; }); }
  }, []);

  const toggleQuest = useCallback((q: Quest, el: HTMLElement) => withBusy(q.id, async () => {
    if (q.done) {
      if (await run(api.uncomplete(q.id))) play('undo');
      return;
    }
    const r = await run(api.complete(q.id));
    if (!r) return;
    const g = r.gained;
    fly(el, `+${g.base.xp} XP`);
    play(g.chest || g.bonus ? 'chest' : 'complete');
    const parts = [`+${g.base.gold} монет`];
    if (g.chest) parts.push(`сундук: ${g.chest.label}`);
    if (g.bonus) parts.push('бонус дня!');
    toast(`Квест выполнен · ${parts.join(' · ')}`, () => withBusy(q.id, async () => { if (await run(api.uncomplete(q.id))) play('undo'); }));
    const p = r.state.profile;
    if (r.levelUp) {
      play('level');
      // Без сюжета новые герои приходят с уровнем.
      const joined = r.state.story.enabled ? [] : r.state.story.roster.filter(h => h.unlocked && h.id !== 'knight' && h.level === r.levelUp).map(h => heroById(h.id).name);
      setModal({ kind: 'celebrate', type: 'level', title: 'Новый уровень!', text: `Звание: ${p.rank}. Получено очко навыка — загляни во вкладку «Герой».${r.levelUp % 3 === 1 ? ' Снаряжение героя стало лучше!' : ''}${joined.length ? ` К отряду присоединился новый герой: ${joined.join(', ')}!` : ''}` });
    } else if (g.goal) {
      play('level');
      setModal({ kind: 'celebrate', type: 'goal', title: 'Цель достигнута!', text: `«${g.goal.title}» — +${g.goal.xp} XP и ${g.goal.gold} монет.` });
    }
  }), [run, toast, withBusy]);

  const ctx: GameCtx | null = useMemo(() => s && {
    s, run, toast, busy, toggleQuest,
    openQuest: (quest, preset) => setModal({ kind: 'quest', quest, preset }),
    openGoal: goal => setModal({ kind: 'goal', goal }),
    openReward: reward => setModal({ kind: 'reward', reward }),
  }, [s, run, toast, busy, toggleQuest]);

  const logout = () => { token.clear(); setAuthed(false); setS(null); setModal(null); setTab('quests'); setUser(null); setAdminOpen(false); };

  if (!authed) return <AuthScreen onDone={() => setAuthed(true)} />;
  if (!s || !ctx) {
    return (
      <div className="center">
        {loadError ? <div><p>{loadError}</p><button className="btn" onClick={load}>Повторить</button></div> : <p className="display">Загрузка героя…</p>}
      </div>
    );
  }

  if (isLocal && (online.blockedMe || online.closedForMe)) {
    return (
      <div className="center gate">
        <div>
          <h1 className="display">Квест-лист</h1>
          <p>{online.blockedMe ? 'Доступ к игре закрыт администратором.' : 'Набор новых игроков сейчас закрыт. Загляните позже.'}</p>
        </div>
      </div>
    );
  }

  if (adminOpen && user?.role === 'admin') return <AdminPanel myId={user.id} onClose={() => { setAdminOpen(false); window.scrollTo(0, 0); }} />;

  const p = s.profile;
  const showAnn = !!announcement && announcement !== hiddenAnn;
  const badges = {
    week: s.week.challenges.some(c => c.progress >= c.target && !c.claimed) || (s.week.boss.defeated && !s.week.boss.claimed)
      || (s.story.enabled && s.story.chapters.some(c => c.ready)),
    hero: (p.skills.points > 0 && p.skills.list.some(x => x.available)) || (fr?.incoming.length ?? 0) > 0,
  };

  return (
    <Ctx.Provider value={ctx}>
      <div className="app">
        <HeroHeader p={p} onAvatar={() => setModal({ kind: 'hero' })} />
        <main className="wrap">
          {tab === 'quests' && showAnn && (
            <div className="announce" role="status">
              <p>{announcement}</p>
              <button type="button" aria-label="Скрыть объявление" onClick={() => {
                setHiddenAnn(announcement);
                try { localStorage.setItem('questlog.announcement.hidden', announcement); } catch { /* ignore */ }
              }}>×</button>
            </div>
          )}
          {tab === 'quests' && <QuestsTab onFocus={() => setFocusOpen(true)} />}
          {tab === 'goals' && <GoalsTab />}
          {tab === 'week' && <AdventureTab onChapter={(n, end, gained) => setModal({ kind: 'chapter', n, end, gained })} onHero={pickHero} />}
          {tab === 'shop' && <ShopTab />}
          {tab === 'hero' && <HeroTab friends={<FriendsBlock p={p} state={fr} error={frError} off={!cloudChecked ? false : isLocal && !cloud} onReload={loadFriends} toast={toast} />} onHero={() => setModal({ kind: 'hero' })} onSettings={() => setModal({ kind: 'settings' })} />}
        </main>
        <TabBar tab={tab} badges={badges} onChange={t => { setTab(t); window.scrollTo(0, 0); if (t === 'hero') loadFriends(); }} />

        {modal?.kind === 'quest' && (
          <QuestSheet quest={modal.quest} preset={modal.preset} goals={s.goals} perkStat={p.perk?.stat} onClose={() => setModal(null)}
            onSave={async input => {
              const r = await (modal.quest ? api.updateQuest(modal.quest.id, input) : api.createQuest(input));
              setS(r.state);
            }}
            onDelete={modal.quest && (async () => { setS((await api.deleteQuest(modal.quest!.id)).state); })} />
        )}
        {modal?.kind === 'goal' && (
          <GoalSheet goal={modal.goal} onClose={() => setModal(null)}
            onSave={async title => { setS((await (modal.goal ? api.updateGoal(modal.goal.id, title) : api.createGoal(title))).state); }}
            onDelete={modal.goal && (async () => { setS((await api.deleteGoal(modal.goal!.id)).state); })} />
        )}
        {modal?.kind === 'reward' && (
          <RewardSheet reward={modal.reward} onClose={() => setModal(null)}
            onSave={async input => { setS((await (modal.reward ? api.updateReward(modal.reward.id, input) : api.createReward(input))).state); }}
            onDelete={modal.reward && (async () => { setS((await api.deleteReward(modal.reward!.id)).state); })} />
        )}
        {modal?.kind === 'hero' && (
          <HeroPicker current={p.user.hero} equipped={p.user.equipped} petStage={p.petStage} level={p.level} first={modal.first} roster={s.story.roster} story={s.story.enabled} onClose={() => setModal(null)}
            onPick={async (id, story) => { await api.updateMe(story === s.story.enabled ? { hero: id } : { hero: id, story }); await load(); }} />
        )}
        {modal?.kind === 'settings' && (
          <SettingsSheet name={p.user.name} email={email} cloud={cloud} story={s.story.enabled} isAdmin={user?.role === 'admin'}
            onMode={() => setModal({ kind: 'mode', back: { kind: 'settings' } })}
            onAdmin={() => { setModal(null); setAdminOpen(true); window.scrollTo(0, 0); }} onClose={() => setModal(null)} onRenamed={load} onLogout={logout} />
        )}
        {modal?.kind === 'chapter' && (
          <ChapterSheet ch={s.story.chapters[modal.n - 1]} hero={s.story.hero} end={modal.end} gained={modal.gained} onClose={() => setModal(null)}
            onPlay={async id => { if (await pickHero(id)) setModal(null); }}
            onSkip={!modal.end && s.story.hero === 'knight' && modal.n === 1 ? () => setModal({ kind: 'mode', back: modal }) : undefined} />
        )}
        {modal?.kind === 'mode' && (
          <StoryModeSheet story={s.story} level={p.level}
            onClose={() => setModal(m => (m?.kind === 'mode' ? m.back : m))}
            onApply={async story => {
              await api.updateMe({ story });
              await load();
              setModal(null);
              toast(story ? 'Сюжет включён — загляни во вкладку «Поход»' : 'Теперь только квесты. Новые герои будут открываться с уровнем');
            }} />
        )}
        {modal?.kind === 'celebrate' && <Celebrate kind={modal.type} title={modal.title} text={modal.text} p={p} onClose={() => setModal(null)} />}

        {focusOpen && (
          <FocusScreen focus={s.focus} toast={toast} onClose={() => setFocusOpen(false)}
            onClaimed={r => {
              setS(r.state);
              if (r.levelUp) {
                play('level');
                setModal({ kind: 'celebrate', type: 'level', title: 'Новый уровень!', text: `Звание: ${r.state.profile.rank}. Получено очко навыка — загляни во вкладку «Герой».` });
              }
            }} />
        )}
        {toastMsg && (
          <div className={`toast${toastMsg.undo ? '' : ' solo'}`} role="status">
            <span>{toastMsg.text}</span>
            {toastMsg.undo && <button onClick={() => { toastMsg.undo!(); setToast(null); }}>Отменить</button>}
          </div>
        )}
      </div>
    </Ctx.Provider>
  );
}
