import { useState } from 'react';
import { STATS, type Story } from '../types';
import { Avatar, HEROES } from './Avatar';
import { Sheet } from './Sheet';
import { ModeCards } from './StoryMode';

interface Props {
  current?: string | null;
  equipped?: Partial<Record<string, string>>;
  petStage?: number;
  level: number;
  first?: boolean;
  roster: Story['roster'];
  /** Включён ли сюжет: без него герои открываются по уровню. */
  story: boolean;
  onPick: (id: string, story: boolean) => Promise<void>;
  onClose: () => void;
}

export function HeroPicker({ current, equipped, petStage, level, first, roster, story: storyOn, onPick, onClose }: Props) {
  const info = (id: string) => roster.find(r => r.id === id);
  const [sel, setSel] = useState(current ?? HEROES[0].id);
  const [busy, setBusy] = useState(false);
  const [story, setStory] = useState(storyOn);
  const [error, setError] = useState('');
  const hero = HEROES.find(h => h.id === sel)!;

  const save = async () => {
    setBusy(true); setError('');
    try { await onPick(sel, story); onClose(); } catch (e) { setError((e as Error).message); setBusy(false); }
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
          {story && <small className="arc-name">История: «{info(sel)?.title}»</small>}
        </div>
      </div>
      <div className="heroes" role="radiogroup" aria-label="Герои">
        {HEROES.map(h => {
          const r = info(h.id);
          const open = !!r?.unlocked;
          const by = r?.source && HEROES.find(x => x.id === r.source!.by);
          const why = !story ? `откроется на ${r?.level} уровне` : by ? `откроется в истории героя ${by.name}` : 'скоро';
          return (
            <button key={h.id} type="button" role="radio" aria-checked={sel === h.id} disabled={!open}
              aria-label={open ? h.name : `Закрыт: ${why}`}
              className={`${sel === h.id ? 'on' : ''}${open ? '' : ' locked'}`} onClick={() => setSel(h.id)}>
              <Avatar hero={h.id} level={level} progress={0} ring={false} />
              <span>{open ? h.name : story ? '???' : `${r?.level} ур.`}</span>
            </button>
          );
        })}
      </div>
      {first && (
        <>
          <h4 className="sub-h">Как играть?</h4>
          <ModeCards story={story} onChange={setStory} compact />
        </>
      )}
      <p className="note">{story
        ? 'Новых героев ты встречаешь в сюжете (вкладка «Поход»). У каждого своя история, а уровень, монеты и снаряжение общие.'
        : 'Новые герои открываются с ростом уровня. Уровень, монеты и снаряжение у всех общие.'}{first && ' Режим можно сменить в любой момент в настройках — прогресс сохранится.'}</p>
      {error && <p className="err">{error}</p>}
      <div className="prow">
        {!first && <button type="button" className="btn ghost" onClick={onClose}>Отмена</button>}
        <button type="button" className="btn" disabled={busy} onClick={save}>{first ? 'В путь!' : 'Выбрать'}</button>
      </div>
    </Sheet>
  );
}
