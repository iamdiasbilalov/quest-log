import { useState, type FormEvent } from 'react';
import { useGame } from '../game';
import type { Goal } from '../types';
import { QuestItem } from './QuestsTab';
import { Sheet } from './Sheet';

export function GoalsTab() {
  const { s, openGoal, openQuest } = useGame();
  const active = s.goals.filter(g => !g.completed);
  const done = s.goals.filter(g => g.completed);
  return (
    <section className="sec">
      <div className="shead"><h2>Цели</h2><button className="btn" onClick={() => openGoal()}>+ Цель</button></div>
      <p className="note" style={{ marginTop: -4 }}>Разбей большую цель на шаги-квесты. Когда выполнишь все шаги, получишь крупную награду.</p>
      {s.goals.length === 0 && <div className="empty">Например: «Выучить английский» → шаги «Курс A1», «Курс A2», «Разговорный клуб».</div>}
      <div className="list">
        {[...active, ...done].map(g => {
          const steps = s.quests.filter(q => q.goalId === g.id && !q.daily);
          const pct = g.total ? (g.done / g.total) * 100 : 0;
          return (
            <div key={g.id} className={`goal${g.completed ? ' completed' : ''}`}>
              <div className="goal-head">
                <div>
                  <h3>{g.title}</h3>
                  <small>{g.completed ? 'Цель достигнута' : g.total ? `${g.done} из ${g.total} шагов` : 'Добавь первый шаг'} · награда +{g.reward.xp} XP и {g.reward.gold} монет</small>
                </div>
                <button className="more" aria-label="Изменить цель" onClick={() => openGoal(g)}>⋯</button>
              </div>
              <div className="dbar"><i style={{ width: `${pct}%` }} /></div>
              <div className="list">{steps.map(q => <QuestItem key={q.id} q={q} compact />)}</div>
              {!g.completed && <button className="btn ghost wide" onClick={() => openQuest(undefined, { goalId: g.id })}>+ Шаг</button>}
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function GoalSheet({ goal, onSave, onDelete, onClose }: {
  goal?: Goal; onSave: (title: string) => Promise<void>; onDelete?: () => Promise<void>; onClose: () => void;
}) {
  const [title, setTitle] = useState(goal?.title ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setError('');
    try { await fn(); onClose(); } catch (e) { setError((e as Error).message); setBusy(false); }
  };
  const submit = (e: FormEvent) => { e.preventDefault(); if (title.trim()) run(() => onSave(title.trim())); };
  return (
    <Sheet onClose={onClose}>
      <h3>{goal ? 'Изменить цель' : 'Новая большая цель'}</h3>
      <form onSubmit={submit}>
        <label htmlFor="g-title">Цель</label>
        <input id="g-title" type="text" maxLength={120} autoFocus={!goal} placeholder="Например: пробежать полумарафон" value={title} onChange={e => setTitle(e.target.value)} />
        {error && <p className="err">{error}</p>}
        <div className="prow">
          <button type="button" className="btn ghost" onClick={onClose}>Отмена</button>
          <button className="btn" disabled={busy || !title.trim()}>{goal ? 'Сохранить' : 'Создать'}</button>
        </div>
        {onDelete && <button type="button" className="danger" disabled={busy} onClick={() => run(onDelete)}>Удалить цель (шаги останутся квестами)</button>}
      </form>
    </Sheet>
  );
}
