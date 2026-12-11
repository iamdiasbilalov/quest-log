import { useCallback, useEffect, useRef, useState } from 'react';
import { api, isLocal, setUnauthorizedHandler, token } from './api';
import { connectCloud, onExternalChange } from './local/store';
import type { Profile, Quest, Reward } from './types';
import { AuthScreen } from './components/AuthScreen';
import { HeroHeader } from './components/HeroHeader';
import { QuestSheet } from './components/QuestSheet';
import { RewardSheet } from './components/RewardSheet';
import { Sheet } from './components/Sheet';
import { AccountSheet } from './components/AccountSheet';
import { HeroPicker } from './components/HeroPicker';
import { HeroTab, QuestsTab, RewardsTab, TabBar, type Tab } from './components/Tabs';

type Modal =
  | { kind: 'quest'; quest?: Quest }
  | { kind: 'reward'; reward?: Reward }
  | { kind: 'level'; level: number; rank: string }
  | { kind: 'account' }
  | { kind: 'hero'; first?: boolean }
  | null;

interface Toast { text: string; undo?: () => void }

function fly(el: HTMLElement, text: string) {
  const r = el.getBoundingClientRect();
  const f = document.createElement('div');
  f.className = 'fly';
  f.textContent = text;
  f.style.left = `${r.left + r.width / 2 - 30}px`;
  f.style.top = `${r.top - 10}px`;
  document.body.appendChild(f);
  setTimeout(() => f.remove(), 1200);
}

export function App() {
  const [authed, setAuthed] = useState(isLocal || !!token.get());
  const [cloud, setCloud] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [quests, setQuests] = useState<Quest[]>([]);
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [loadError, setLoadError] = useState('');
  const [tab, setTab] = useState<Tab>('quests');
  const [modal, setModal] = useState<Modal>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [busy, setBusy] = useState<Set<number>>(new Set());
  const toastTimer = useRef<number>(undefined);

  const showToast = useCallback((t: Toast) => {
    setToast(t);
    clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 4000);
  }, []);
  const fail = useCallback((e: unknown) => showToast({ text: (e as Error).message }), [showToast]);

  const load = useCallback(async () => {
    try {
      const s = await api.state();
      setProfile(s.profile); setQuests(s.quests); setRewards(s.rewards); setLoadError('');
    } catch (e) {
      setLoadError((e as Error).message);
    }
  }, []);

  useEffect(() => { setUnauthorizedHandler(() => { setAuthed(false); setProfile(null); }); }, []);
  useEffect(() => { if (authed) load(); }, [authed, load]);
  // Автономный режим: подтянуть прогресс из аккаунта Claude, если он новее локального.
  useEffect(() => {
    if (!isLocal) return;
    onExternalChange(load);
    connectCloud().then(setCloud);
  }, [load]);
  // Ежедневные квесты сбрасываются в полночь: обновляемся при возвращении в приложение.
  useEffect(() => {
    const onVis = () => { if (!document.hidden && authed) load(); };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [authed, load]);

  // Новому игроку сразу предлагаем выбрать героя.
  const heroMissing = !!profile && !profile.user.hero;
  useEffect(() => { if (heroMissing) setModal(m => m ?? { kind: 'hero', first: true }); }, [heroMissing]);

  const replaceQuest = (q: Quest) => setQuests(list => list.map(x => (x.id === q.id ? q : x)));
  const withBusy = async (id: number, fn: () => Promise<void>) => {
    setBusy(s => new Set(s).add(id));
    try { await fn(); } catch (e) { fail(e); }
    finally { setBusy(s => { const n = new Set(s); n.delete(id); return n; }); }
  };

  const toggleQuest = (q: Quest, el: HTMLElement) => withBusy(q.id, async () => {
    if (q.done) {
      const r = await api.uncomplete(q.id);
      replaceQuest(r.quest); setProfile(r.profile);
      return;
    }
    const r = await api.complete(q.id);
    fly(el, `+${r.gained.xp} XP`);
    navigator.vibrate?.(20);
    replaceQuest(r.quest); setProfile(r.profile);
    showToast({
      text: r.gained.bonus ? `Идеальный день! Бонус +${r.profile.daily.bonus.xp} XP` : `Квест выполнен · +${r.gained.gold} монет`,
      undo: () => withBusy(q.id, async () => {
        const u = await api.uncomplete(q.id);
        replaceQuest(u.quest); setProfile(u.profile);
      }),
    });
    if (r.levelUp) setModal({ kind: 'level', level: r.levelUp, rank: r.profile.rank });
  });

  const buy = async (rw: Reward, el: HTMLElement) => {
    if (profile && profile.gold < rw.cost) return showToast({ text: `Не хватает ${rw.cost - profile.gold} монет — выполни ещё квесты` });
    try {
      const r = await api.buy(rw.id);
      fly(el, `−${rw.cost}`);
      setProfile(r.profile);
      showToast({
        text: `Награда получена: ${rw.title}`,
        undo: async () => { try { setProfile((await api.cancelPurchase(r.purchaseId)).profile); } catch (e) { fail(e); } },
      });
    } catch (e) { fail(e); }
  };

  const logout = () => { token.clear(); setAuthed(false); setProfile(null); setTab('quests'); };

  if (!authed) return <AuthScreen onDone={() => setAuthed(true)} />;
  if (!profile) {
    return (
      <div className="center">
        {loadError
          ? <div><p>{loadError}</p><button className="btn" onClick={load}>Повторить</button></div>
          : <p className="display">Загрузка героя…</p>}
      </div>
    );
  }

  return (
    <div className="app">
      <HeroHeader p={profile} onAvatar={() => setModal({ kind: 'hero' })} />
      <main className="wrap">
        {tab === 'quests' && <QuestsTab quests={quests} daily={profile.daily} busy={busy} onAdd={() => setModal({ kind: 'quest' })}
          onToggle={toggleQuest} onEdit={q => setModal({ kind: 'quest', quest: q })} />}
        {tab === 'shop' && <RewardsTab rewards={rewards} gold={profile.gold} onAdd={() => setModal({ kind: 'reward' })}
          onBuy={buy} onEdit={r => setModal({ kind: 'reward', reward: r })} />}
        {tab === 'hero' && <HeroTab p={profile} onAccount={() => setModal({ kind: 'account' })} onHero={() => setModal({ kind: 'hero' })} />}
      </main>
      <TabBar tab={tab} onChange={t => { setTab(t); window.scrollTo(0, 0); }} />

      {modal?.kind === 'quest' && (
        <QuestSheet quest={modal.quest} onClose={() => setModal(null)}
          onSave={async input => {
            if (modal.quest) replaceQuest(await api.updateQuest(modal.quest.id, input));
            else { const q = await api.createQuest(input); setQuests(list => [q, ...list]); }
          }}
          onDelete={modal.quest && (async () => {
            const id = modal.quest!.id;
            await api.deleteQuest(id);
            setQuests(list => list.filter(x => x.id !== id));
          })} />
      )}
      {modal?.kind === 'reward' && (
        <RewardSheet reward={modal.reward} onClose={() => setModal(null)}
          onSave={async input => {
            const r = modal.reward ? await api.updateReward(modal.reward.id, input) : await api.createReward(input);
            setRewards(list => [...list.filter(x => x.id !== r.id), r].sort((a, b) => a.cost - b.cost || a.id - b.id));
          }}
          onDelete={modal.reward && (async () => {
            const id = modal.reward!.id;
            await api.deleteReward(id);
            setRewards(list => list.filter(x => x.id !== id));
          })} />
      )}
      {modal?.kind === 'hero' && (
        <HeroPicker current={profile.user.hero} level={profile.level} first={modal.first} onClose={() => setModal(null)}
          onPick={async id => { const u = await api.updateMe({ hero: id }); setProfile(p => p && { ...p, user: u }); }} />
      )}
      {modal?.kind === 'account' && (
        <AccountSheet user={profile.user} local={isLocal} cloud={cloud} onClose={() => setModal(null)}
          onRenamed={u => setProfile(p => p && { ...p, user: u })}
          onLogout={() => { setModal(null); logout(); }}
          onDeleted={() => { setModal(null); logout(); }} />
      )}
      {modal?.kind === 'level' && (
        <Sheet onClose={() => setModal(null)}>
          <div className="lvl">
            <h3>Новый уровень!</h3>
            <div className="big display">{modal.level}</div>
            <p>Ты стал сильнее. Звание: <b>{modal.rank}</b>.{modal.level % 3 === 1 ? ' Герой получил новое снаряжение!' : ''}</p>
            <div className="prow"><button className="btn" onClick={() => setModal(null)}>Вперёд!</button></div>
          </div>
        </Sheet>
      )}

      {toast && (
        <div className={`toast${toast.undo ? '' : ' solo'}`} role="status">
          <span>{toast.text}</span>
          {toast.undo && <button onClick={() => { toast.undo!(); setToast(null); }}>Отменить</button>}
        </div>
      )}
    </div>
  );
}
