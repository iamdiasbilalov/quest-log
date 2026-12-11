import { useState } from 'react';
import { STATS } from '../types';
import { Avatar, HEROES } from './Avatar';
import { Sheet } from './Sheet';

interface Props {
  current?: string | null;
  equipped?: Partial<Record<string, string>>;
  petStage?: number;
  level: number;
  first?: boolean;
  onPick: (id: string) => Promise<void>;
  onClose: () => void;
}

export function HeroPicker({ current, equipped, petStage, level, first, onPick, onClose }: Props) {
  const [sel, setSel] = useState(current ?? HEROES[0].id);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const hero = HEROES.find(h => h.id === sel)!;

  const save = async () => {
    setBusy(true); setError('');
    try { await onPick(sel); onClose(); } catch (e) { setError((e as Error).message); setBusy(false); }
  };

  return (
    <Sheet onClose={first ? () => {} : onClose}>
      <h3>{first ? 'Выбери своего героя' : 'Сменить героя'}</h3>
      <div className="picked">
        <div className="picked-ava"><Avatar hero={sel} level={level} progress={0} ring={false} equipped={equipped} petStage={petStage} /></div>
        <div>
          <b className="display">{hero.name}</b>
          <p>{hero.tagline}</p>
          <small>+20% опыта за квесты на «{STATS.find(s => s.key === hero.stat)?.name}»</small>
        </div>
      </div>
      <div className="heroes" role="radiogroup" aria-label="Герои">
        {HEROES.map(h => (
          <button key={h.id} type="button" role="radio" aria-checked={sel === h.id} aria-label={h.name}
            className={sel === h.id ? 'on' : ''} onClick={() => setSel(h.id)}>
            <Avatar hero={h.id} level={level} progress={0} ring={false} />
            <span>{h.name}</span>
          </button>
        ))}
      </div>
      <p className="note">Снаряжение героя растёт с уровнем: золотая отделка, наплечники, звезда и сияние.</p>
      {error && <p className="err">{error}</p>}
      <div className="prow">
        {!first && <button type="button" className="btn ghost" onClick={onClose}>Отмена</button>}
        <button type="button" className="btn" disabled={busy} onClick={save}>{first ? 'В путь!' : 'Выбрать'}</button>
      </div>
    </Sheet>
  );
}
