import type { ReactNode } from 'react';
/** Боссы недели — олицетворения того, что мешает делу. */
const INK = '#1a0f1f';

const ART: Record<string, { color: string; dark: string; body: ReactNode }> = {
  sloth: { color: '#8a7bb5', dark: '#5e4f8a', body: <>
    <path d="M20 92q-4-46 40-50 44 4 40 50z" fill="#8a7bb5" />
    <path d="M38 62q4-4 10 0M72 62q4-4 10 0" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
    <ellipse cx="60" cy="76" rx="6" ry="4" fill={INK} />
    <text x="88" y="40" fontSize="12" fill="#fff" fontWeight="800">z</text><text x="96" y="30" fontSize="9" fill="#fff" fontWeight="800">z</text>
  </> },
  chaos: { color: '#e0435a', dark: '#a12a3d', body: <>
    <path d="M60 22l8 14 15-8-2 16 16 2-11 12 11 12-16 2 2 16-15-8-8 14-8-14-15 8 2-16-16-2 11-12-11-12 16-2-2-16 15 8z" fill="#e0435a" />
    <circle cx="50" cy="56" r="7" fill="#fff" /><circle cx="72" cy="60" r="5" fill="#fff" />
    <circle cx="52" cy="57" r="3" fill={INK} /><circle cx="71" cy="61" r="2.5" fill={INK} />
    <path d="M48 76l6-4 6 4 6-4 6 4" stroke={INK} strokeWidth="3" fill="none" />
  </> },
  doubt: { color: '#b9c6cf', dark: '#7d8d98', body: <>
    <path d="M28 96V58a32 32 0 0 1 64 0v38l-8-6-8 6-8-6-8 6-8-6-8 6-8-6z" fill="#dfe8ee" />
    <ellipse cx="48" cy="58" rx="5" ry="7" fill={INK} /><ellipse cx="72" cy="58" rx="5" ry="7" fill={INK} />
    <path d="M52 78q8-6 16 0" stroke={INK} strokeWidth="3" fill="none" />
    <text x="84" y="34" fontSize="22" fill="#ffd23f" fontWeight="900">?</text>
  </> },
  scroll: { color: '#4fb3e8', dark: '#2a7fb0', body: <>
    <rect x="34" y="20" width="52" height="80" rx="10" fill="#2b2f3a" />
    <rect x="39" y="28" width="42" height="62" rx="4" fill="#4fb3e8" />
    <circle cx="51" cy="48" r="6" fill="#fff" /><circle cx="69" cy="48" r="6" fill="#fff" />
    <circle cx="51" cy="49" r="3.5" fill={INK} /><circle cx="69" cy="49" r="3.5" fill={INK} />
    <path d="M48 66q12 10 24 0" stroke={INK} strokeWidth="3" fill="none" />
    <path d="M44 82h32M44 86h20" stroke="#fff" strokeWidth="2" opacity=".7" />
  </> },
  fog: { color: '#9cc4b8', dark: '#6a9488', body: <>
    <path d="M24 84q-10 0-10-12t14-12q0-18 18-18 8-12 22-6 18-2 22 16 14 2 14 16t-14 16z" fill="#c9ddd6" />
    <path d="M44 64h10M66 64h10" stroke={INK} strokeWidth="4" strokeLinecap="round" />
    <path d="M52 76q8 4 16 0" stroke={INK} strokeWidth="3" fill="none" />
    <path d="M10 96h40M60 100h50" stroke="#c9ddd6" strokeWidth="4" strokeLinecap="round" opacity=".7" />
  </> },
  clock: { color: '#ffb84a', dark: '#c98a1e', body: <>
    <circle cx="60" cy="60" r="38" fill="#ffd23f" stroke="#c98a1e" strokeWidth="6" />
    {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => <rect key={i} x="59" y="26" width="2" height="6" fill="#8a5a00" transform={`rotate(${i * 30} 60 60)`} />)}
    <path d="M60 60V36M60 60l14 10" stroke={INK} strokeWidth="4" strokeLinecap="round" />
    <path d="M38 76l6-4 6 4 6-4 6 4 6-4 6 4 6-4 6 4" stroke={INK} strokeWidth="3" fill="none" />
    <circle cx="46" cy="50" r="4" fill={INK} /><circle cx="74" cy="50" r="4" fill={INK} />
  </> },
};

export function BossArt({ id, defeated }: { id: string; defeated: boolean }) {
  const a = ART[id] ?? ART.sloth;
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true" className={defeated ? 'boss-art defeated' : 'boss-art'}>
      <ellipse cx="60" cy="104" rx="34" ry="5" fill="#000" opacity=".35" />
      {a.body}
      {defeated && <path d="M30 30l60 60M90 30l-60 60" stroke="#ffd23f" strokeWidth="6" strokeLinecap="round" opacity=".9" />}
    </svg>
  );
}
