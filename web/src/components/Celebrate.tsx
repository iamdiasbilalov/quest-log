import type { Profile } from '../types';
import { Avatar } from './Avatar';
import { Sheet } from './Sheet';

const COLORS = ['#ffd23f', '#7fe3c0', '#ff6b5a', '#4fb3e8', '#c9b8ff'];

/** Праздничное окно: новый уровень или достигнутая цель. Конфетти — чистый CSS. */
export function Celebrate({ kind, title, text, p, onClose }: { kind: 'level' | 'goal'; title: string; text: string; p: Profile; onClose: () => void }) {
  return (
    <Sheet onClose={onClose}>
      <div className="celebrate">
        <div className="confetti" aria-hidden="true">
          {Array.from({ length: 28 }, (_, i) => (
            <i key={i} style={{ left: `${(i * 37) % 100}%`, background: COLORS[i % COLORS.length], animationDelay: `${(i % 7) * 0.08}s`, transform: `rotate(${i * 47}deg)` }} />
          ))}
        </div>
        <div className="cele-ava"><Avatar hero={p.user.hero} level={p.level} progress={kind === 'level' ? 0 : p.xpInto / p.xpNeed} equipped={p.user.equipped} petStage={p.petStage} /></div>
        <h3>{title}</h3>
        {kind === 'level' && <div className="big display">{p.level}</div>}
        <p>{text}</p>
        <div className="prow"><button className="btn" onClick={onClose}>Вперёд!</button></div>
      </div>
    </Sheet>
  );
}
