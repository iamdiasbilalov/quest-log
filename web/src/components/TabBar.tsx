import type { ReactNode } from 'react';

export type Tab = 'quests' | 'goals' | 'week' | 'shop' | 'hero';

const I = (d: ReactNode) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">{d}</svg>;
const ITEMS: [Tab, string, ReactNode][] = [
  ['quests', 'Квесты', I(<><rect x="4" y="3" width="16" height="18" rx="3" /><path d="M8 9l2 2 4-4M8 16h8" /></>)],
  ['goals', 'Цели', I(<><path d="M5 21V4M5 4h11l-2 4 2 4H5" /></>)],
  ['week', 'Неделя', I(<><path d="M14.5 17.5L3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2" /></>)],
  ['shop', 'Магазин', I(<><path d="M4 10h16v10H4zM2 6h20v4H2zM12 6v14M12 6c-2-4-7-3-5 0M12 6c2-4 7-3 5 0" /></>)],
  ['hero', 'Герой', I(<><circle cx="12" cy="8" r="4" /><path d="M4 21c1-5 4-7 8-7s7 2 8 7" /></>)],
];

export function TabBar({ tab, onChange, badges }: { tab: Tab; onChange: (t: Tab) => void; badges: Partial<Record<Tab, boolean>> }) {
  return (
    <nav className="tabs">
      {ITEMS.map(([k, n, icon]) => (
        <button key={k} className={tab === k ? 'on' : ''} aria-current={tab === k ? 'page' : undefined} onClick={() => onChange(k)}>
          {icon}{n}{badges[k] && <i className="dot" aria-label="есть что забрать" />}
        </button>
      ))}
    </nav>
  );
}
