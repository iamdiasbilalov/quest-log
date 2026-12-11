import { useState, type FormEvent } from 'react';
import { DIFFICULTIES, STATS, type Quest, type QuestInput, type Stat } from '../types';
import { Sheet } from './Sheet';

interface Props {
  quest?: Quest;
  onSave: (q: QuestInput) => Promise<void>;
  onDelete?: () => Promise<void>;
  onClose: () => void;
}

export function QuestSheet({ quest, onSave, onDelete, onClose }: Props) {
  const [title, setTitle] = useState(quest?.title ?? '');
  const [difficulty, setDifficulty] = useState(quest?.difficulty ?? 1);
  const [stat, setStat] = useState<Stat>(quest?.stat ?? 'skill');
  const [daily, setDaily] = useState(quest?.daily ?? false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setError('');
    try { await fn(); onClose(); } catch (e) { setError((e as Error).message); setBusy(false); }
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return setError('Введите цель');
    run(() => onSave({ title: title.trim(), difficulty, stat, daily }));
  };

  return (
    <Sheet onClose={onClose}>
      <h3>{quest ? 'Изменить квест' : 'Новый квест'}</h3>
      <form onSubmit={submit}>
        <label htmlFor="q-title">Цель</label>
        <input id="q-title" type="text" maxLength={120} autoFocus={!quest} placeholder="Например: сделать зарядку"
          value={title} onChange={e => setTitle(e.target.value)} />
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
            <button type="button" key={s.key} className={s.key === stat ? 'on' : ''} onClick={() => setStat(s.key)} aria-pressed={s.key === stat}>{s.name}</button>
          ))}
        </div>
        <label>Повтор</label>
        <div className="opts">
          <button type="button" className={!daily ? 'on' : ''} onClick={() => setDaily(false)} aria-pressed={!daily}>Один раз</button>
          <button type="button" className={daily ? 'on' : ''} onClick={() => setDaily(true)} aria-pressed={daily}>Каждый день</button>
        </div>
        {error && <p className="err">{error}</p>}
        <div className="prow">
          <button type="button" className="btn ghost" onClick={onClose}>Отмена</button>
          <button className="btn" disabled={busy}>{quest ? 'Сохранить' : 'Добавить'}</button>
        </div>
        {onDelete && (
          <button type="button" className="danger" disabled={busy}
            onClick={() => confirmDel ? run(onDelete) : setConfirmDel(true)}>
            {confirmDel ? 'Точно удалить? Опыт за него сохранится' : 'Удалить квест'}
          </button>
        )}
      </form>
    </Sheet>
  );
}
