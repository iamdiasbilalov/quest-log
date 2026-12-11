import { useState, type FormEvent } from 'react';
import type { Reward, RewardInput } from '../types';
import { Sheet } from './Sheet';

interface Props {
  reward?: Reward;
  onSave: (r: RewardInput) => Promise<void>;
  onDelete?: () => Promise<void>;
  onClose: () => void;
}

export function RewardSheet({ reward, onSave, onDelete, onClose }: Props) {
  const [title, setTitle] = useState(reward?.title ?? '');
  const [cost, setCost] = useState(String(reward?.cost ?? 50));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setError('');
    try { await fn(); onClose(); } catch (e) { setError((e as Error).message); setBusy(false); }
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const c = Math.round(Number(cost));
    if (!title.trim()) return setError('Введите награду');
    if (!(c >= 1 && c <= 99999)) return setError('Цена — от 1 до 99 999 монет');
    run(() => onSave({ title: title.trim(), cost: c }));
  };

  return (
    <Sheet onClose={onClose}>
      <h3>{reward ? 'Изменить награду' : 'Новая награда'}</h3>
      <form onSubmit={submit}>
        <label htmlFor="r-title">Награда</label>
        <input id="r-title" type="text" maxLength={100} autoFocus={!reward} placeholder="Например: поход в кино"
          value={title} onChange={e => setTitle(e.target.value)} />
        <label htmlFor="r-cost">Цена в монетах</label>
        <input id="r-cost" type="number" inputMode="numeric" min={1} max={99999} value={cost} onChange={e => setCost(e.target.value)} />
        {error && <p className="err">{error}</p>}
        <div className="prow">
          <button type="button" className="btn ghost" onClick={onClose}>Отмена</button>
          <button className="btn" disabled={busy}>{reward ? 'Сохранить' : 'Добавить'}</button>
        </div>
        {onDelete && <button type="button" className="danger" disabled={busy} onClick={() => run(onDelete)}>Удалить награду</button>}
      </form>
    </Sheet>
  );
}
