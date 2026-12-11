import { useState, type FormEvent } from 'react';
import { DIFFICULTIES, STATS, WEEKDAYS, type Goal, type Quest, type QuestInput, type Stat } from '../types';
import { isLocal } from '../api';
import { Sheet } from './Sheet';

interface Props {
  quest?: Quest;
  goals: Goal[];
  preset?: { goalId?: number };
  perkStat?: string | null;
  onSave: (q: QuestInput) => Promise<void>;
  onDelete?: () => Promise<void>;
  onClose: () => void;
}

export function QuestSheet({ quest, goals, preset, perkStat, onSave, onDelete, onClose }: Props) {
  const [title, setTitle] = useState(quest?.title ?? '');
  const [difficulty, setDifficulty] = useState(quest?.difficulty ?? 1);
  const [stat, setStat] = useState<Stat>(quest?.stat ?? 'skill');
  const [daily, setDaily] = useState(quest?.daily ?? false);
  const [days, setDays] = useState(quest?.days ?? 127);
  const [due, setDue] = useState(quest?.due ?? '');
  const [remindAt, setRemindAt] = useState(quest?.remindAt ?? '');
  const [goalId, setGoalId] = useState<number | null>(quest?.goalId ?? preset?.goalId ?? null);
  const [steps, setSteps] = useState(quest?.checklist.map(c => ({ text: c.text, done: c.done })) ?? []);
  const [newStep, setNewStep] = useState('');
  const [confirmDel, setConfirmDel] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setError('');
    try { await fn(); onClose(); } catch (e) { setError((e as Error).message); setBusy(false); }
  };
  const addStep = () => { if (newStep.trim()) { setSteps([...steps, { text: newStep.trim(), done: false }]); setNewStep(''); } };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return setError('Введите цель');
    if (daily && !days) return setError('Выберите хотя бы один день');
    const all = newStep.trim() ? [...steps, { text: newStep.trim(), done: false }] : steps;
    run(() => onSave({
      title: title.trim(), difficulty, stat, daily, days: daily ? days : 127,
      due: daily ? null : due || null, remindAt: remindAt || null,
      goalId: daily ? null : goalId, checklist: all,
    }));
  };
  const presetDays = (mask: number) => setDays(mask);

  return (
    <Sheet onClose={onClose}>
      <h3>{quest ? 'Изменить квест' : 'Новый квест'}</h3>
      <form onSubmit={submit}>
        <label htmlFor="q-title">Цель</label>
        <input id="q-title" type="text" maxLength={120} autoFocus={!quest} placeholder="Например: сделать зарядку" value={title} onChange={e => setTitle(e.target.value)} />

        <label>Сложность</label>
        <div className="opts">
          {DIFFICULTIES.map((d, i) => (
            <button type="button" key={i} className={i === difficulty ? 'on' : ''} onClick={() => setDifficulty(i)} aria-pressed={i === difficulty}>
              {d.name}<br /><small>+{d.xp} XP · {d.gold} мон.</small>
            </button>
          ))}
        </div>

        <label>Что прокачивает</label>
        <div className="opts">
          {STATS.map(s => (
            <button type="button" key={s.key} className={s.key === stat ? 'on' : ''} onClick={() => setStat(s.key)} aria-pressed={s.key === stat}>
              {s.name}{perkStat === s.key && <><br /><small>+20% опыта герою</small></>}
            </button>
          ))}
        </div>

        <label>Повтор</label>
        <div className="opts">
          <button type="button" className={!daily ? 'on' : ''} onClick={() => setDaily(false)} aria-pressed={!daily}>Один раз</button>
          <button type="button" className={daily ? 'on' : ''} onClick={() => setDaily(true)} aria-pressed={daily}>Повторять</button>
        </div>

        {daily ? <>
          <label>По каким дням</label>
          <div className="wdays">
            {WEEKDAYS.map((d, i) => {
              const on = !!((days >> i) & 1);
              return <button type="button" key={d} className={on ? 'on' : ''} aria-pressed={on} onClick={() => setDays(days ^ (1 << i))}>{d}</button>;
            })}
          </div>
          <div className="chips-row">
            <button type="button" onClick={() => presetDays(127)}>Каждый день</button>
            <button type="button" onClick={() => presetDays(0b0011111)}>Будни</button>
            <button type="button" onClick={() => presetDays(0b1100000)}>Выходные</button>
          </div>
        </> : <>
          <label htmlFor="q-due">Срок</label>
          <div className="row">
            <input id="q-due" type="date" value={due} onChange={e => setDue(e.target.value)} />
            {due && <button type="button" className="btn ghost" onClick={() => setDue('')}>Без срока</button>}
          </div>
          {goals.length > 0 && <>
            <label htmlFor="q-goal">Шаг большой цели</label>
            <select id="q-goal" value={goalId ?? ''} onChange={e => setGoalId(e.target.value ? Number(e.target.value) : null)}>
              <option value="">Не относится к цели</option>
              {goals.filter(g => !g.completed || g.id === goalId).map(g => <option key={g.id} value={g.id}>{g.title}</option>)}
            </select>
          </>}
        </>}

        <label htmlFor="q-remind">Напоминание</label>
        <div className="row">
          <input id="q-remind" type="time" value={remindAt} onChange={e => setRemindAt(e.target.value)} />
          {remindAt && <button type="button" className="btn ghost" onClick={() => setRemindAt('')}>Убрать</button>}
        </div>
        {remindAt && <p className="note">{isLocal
          ? 'В версии без сервера уведомления не приходят: время показывается на карточке квеста.'
          : 'Включите уведомления в «Герой → Настройки». На iPhone они работают, когда игра установлена на экран «Домой».'}</p>}

        <label htmlFor="q-step">Чек-лист</label>
        {steps.length > 0 && (
          <ul className="edit-steps">
            {steps.map((st, i) => (
              <li key={i}>
                <input type="text" aria-label={`Шаг ${i + 1}`} maxLength={100} value={st.text} onChange={e => setSteps(steps.map((x, j) => j === i ? { ...x, text: e.target.value } : x))} />
                <button type="button" className="more" aria-label="Удалить шаг" onClick={() => setSteps(steps.filter((_, j) => j !== i))}>×</button>
              </li>
            ))}
          </ul>
        )}
        <div className="row">
          <input id="q-step" type="text" maxLength={100} placeholder="Новый шаг" value={newStep} onChange={e => setNewStep(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addStep(); } }} />
          <button type="button" className="btn ghost" onClick={addStep} disabled={!newStep.trim()}>Добавить</button>
        </div>

        {error && <p className="err">{error}</p>}
        <div className="prow">
          <button type="button" className="btn ghost" onClick={onClose}>Отмена</button>
          <button className="btn" disabled={busy}>{quest ? 'Сохранить' : 'Добавить'}</button>
        </div>
        {onDelete && (
          <button type="button" className="danger" disabled={busy} onClick={() => confirmDel ? run(onDelete) : setConfirmDel(true)}>
            {confirmDel ? 'Точно удалить? Опыт за него сохранится' : 'Удалить квест'}
          </button>
        )}
      </form>
    </Sheet>
  );
}
