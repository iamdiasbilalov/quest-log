/**
 * Режим игры: «С сюжетом» или «Только квесты».
 * Один и тот же выбор показывается при старте, в настройках и в первой главе,
 * а смена режима всегда идёт через окно, где сказано, что изменится и что сохранится.
 */
import { useState, type ReactNode } from 'react';
import type { Story } from '../types';
import { heroById } from './Avatar';
import { Sheet } from './Sheet';

const I = (d: ReactNode) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>;

const MODES = {
  story: {
    title: 'С сюжетом',
    icon: I(<><path d="M6 3h11a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6" /><path d="M6 3a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2" /><path d="M9 8h6M9 12h6M9 16h3" /></>),
    points: ['История в главах и боссы', 'Новые герои приходят по сюжету', 'Сюжетные достижения'],
  },
  quests: {
    title: 'Только квесты',
    icon: I(<><path d="M14.5 17.5 3 6V3h3l11.5 11.5" /><path d="m13 19 6-6M16 16l4 4M19 21l2-2" /></>),
    points: ['Без истории — только дела', 'Новые герои открываются с уровнем', 'Неделя: испытания и босс'],
  },
} as const;

type Mode = keyof typeof MODES;
const toMode = (story: boolean): Mode => (story ? 'story' : 'quests');

/** Две карточки-переключателя. */
export function ModeCards({ story, onChange, compact }: { story: boolean; onChange: (story: boolean) => void; compact?: boolean }) {
  const value = toMode(story);
  return (
    <div className={`modes${compact ? ' compact' : ''}`} role="radiogroup" aria-label="Режим игры">
      {(Object.keys(MODES) as Mode[]).map(k => {
        const m = MODES[k];
        const on = value === k;
        return (
          <button key={k} type="button" role="radio" aria-checked={on} className={`mode${on ? ' on' : ''}`} onClick={() => onChange(k === 'story')}>
            <span className="mode-ic">{m.icon}</span>
            <b>{m.title}</b>
            <ul>{m.points.map(p => <li key={p}>{p}</li>)}</ul>
            <span className="mode-check" aria-hidden="true">{I(<path d="m5 12 5 5 9-10" />)}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Что будет при смене режима — по настоящему состоянию игрока. */
function consequences(story: Story, level: number, toStory: boolean) {
  const done = story.chapters.filter(c => c.status === 'done').length;
  const total = story.chapters.length;
  const open = story.roster.filter(r => r.unlocked).length;
  const next = story.roster.filter(r => !r.unlocked).sort((a, b) => a.level - b.level)[0];
  const arc = story.roster.find(r => r.playing)?.title;
  const arcName = arc ? `история «${arc}»` : 'история героя';

  const keep = [
    `Уровень ${level}, монеты, снаряжение и вся история выполнений`,
    `Открытые герои (${open} из ${story.roster.length}) — никто не уйдёт из отряда`,
  ];
  const change = toStory
    ? [
      done ? `Продолжится ${arcName} — с главы ${Math.min(done + 1, total)} из ${total}` : `Начнётся ${arcName} — первая глава откроется сразу`,
      'Новые герои будут присоединяться по сюжету, а не по уровню',
      'Во вкладке «Поход» появятся карта пути и главы',
    ]
    : [
      'Главы и сюжетные достижения скроются, «Поход» покажет только неделю',
      next ? `Новые герои — по уровню: ${heroById(next.id).name} откроется на ${next.level} уровне` : 'Все герои уже открыты',
    ];
  if (!toStory && done) keep.push(`Пройденные главы (${done} из ${total}) — вернёшься и продолжишь с того же места`);
  return { keep, change };
}

/** Окно смены режима с подтверждением. */
export function StoryModeSheet({ story, level, onApply, onClose }: {
  story: Story; level: number; onApply: (story: boolean) => Promise<void>; onClose: () => void;
}) {
  const [want, setWant] = useState(story.enabled);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const changed = want !== story.enabled;
  const c = changed ? consequences(story, level, want) : null;

  const apply = async () => {
    setBusy(true); setError('');
    try { await onApply(want); onClose(); } catch (e) { setError((e as Error).message); setBusy(false); }
  };

  return (
    <Sheet onClose={onClose}>
      <h3>Режим игры</h3>
      <p className="note" style={{ marginTop: -6 }}>Сейчас: <b>{MODES[toMode(story.enabled)].title}</b>. Менять можно когда угодно — прогресс не теряется.</p>
      <ModeCards story={want} onChange={setWant} />
      {c && (
        <div className="mode-diff" aria-live="polite">
          <div>
            <h4>Что изменится</h4>
            <ul className="diff-change">{c.change.map(t => <li key={t}>{t}</li>)}</ul>
          </div>
          <div>
            <h4>Что сохранится</h4>
            <ul className="diff-keep">{c.keep.map(t => <li key={t}>{t}</li>)}</ul>
          </div>
        </div>
      )}
      {error && <p className="err">{error}</p>}
      <div className="prow">
        <button type="button" className="btn ghost" onClick={onClose}>{changed ? 'Отмена' : 'Закрыть'}</button>
        {changed && <button type="button" className="btn" disabled={busy} onClick={apply}>{want ? 'Включить сюжет' : 'Играть без сюжета'}</button>}
      </div>
    </Sheet>
  );
}

export const modeTitle = (story: boolean) => MODES[toMode(story)].title;
