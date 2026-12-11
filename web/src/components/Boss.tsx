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
  // Боссы сюжета
  goblin: { color: '#7cbf4a', dark: '#4f8a2a', body: <>
    <path d="M22 50l18 8-2 10zM98 50l-18 8 2 10z" fill="#7cbf4a" />
    <ellipse cx="60" cy="66" rx="26" ry="24" fill="#7cbf4a" />
    <path d="M40 92q20-10 40 0v8H40z" fill="#8a5a2a" />
    <circle cx="50" cy="62" r="5" fill="#ffd23f" /><circle cx="70" cy="62" r="5" fill="#ffd23f" />
    <circle cx="51" cy="63" r="2.2" fill={INK} /><circle cx="71" cy="63" r="2.2" fill={INK} />
    <path d="M48 78q12 6 24 0" stroke={INK} strokeWidth="3" fill="none" /><path d="M54 79l2 4 2-3M62 80l2 3 2-4" fill="#fff" />
    <rect x="80" y="74" width="22" height="16" rx="3" fill="#c9a27a" /><text x="84" y="86" fontSize="9" fontWeight="900" fill={INK}>ЗАВТ</text>
  </> },
  spider: { color: '#6b4fa0', dark: '#45306e', body: <>
    <path d="M60 12v20" stroke="#ddd" strokeWidth="1.5" />
    {[-1, 1].map(k => [0, 1, 2, 3].map(i => <path key={`${k}${i}`} d={`M60 64q${k * 26} ${-18 + i * 12} ${k * 44} ${-6 + i * 14}`} stroke="#45306e" strokeWidth="4" fill="none" strokeLinecap="round" />))}
    <ellipse cx="60" cy="72" rx="20" ry="22" fill="#6b4fa0" />
    <circle cx="60" cy="46" r="14" fill="#6b4fa0" />
    <circle cx="54" cy="44" r="3" fill="#ff6b5a" /><circle cx="66" cy="44" r="3" fill="#ff6b5a" /><circle cx="60" cy="40" r="2" fill="#ff6b5a" />
    <text x="53" y="80" fontSize="18" fontWeight="900" fill="#ffd23f">?</text>
  </> },
  troll: { color: '#8aa0b8', dark: '#5d7188', body: <>
    <path d="M18 98q-2-40 22-56 20-14 40 0 24 16 22 56z" fill="#8aa0b8" />
    <path d="M34 70l10 4M86 66l-8 6M52 92l6-6" stroke="#5d7188" strokeWidth="3" />
    <path d="M42 56q6-3 12 0M66 56q6-3 12 0" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
    <path d="M48 74q12-4 24 0" stroke={INK} strokeWidth="3" fill="none" />
    <path d="M30 40q-8-6-4-14M90 40q8-6 4-14" stroke="#6b8f4a" strokeWidth="4" fill="none" />
    <text x="92" y="30" fontSize="12" fill="#fff" fontWeight="800">z</text>
  </> },
  djinn: { color: '#4fb3e8', dark: '#2a7fb0', body: <>
    <path d="M60 104q-30-4-8-20-22-10 8-26 30 16 8 26 22 16-8 20z" fill="#7cc9f0" />
    <circle cx="60" cy="40" r="16" fill="#4fb3e8" />
    <path d="M44 30q16-14 32 0" fill="#e8b04a" /><circle cx="60" cy="24" r="4" fill="#e0435a" />
    <circle cx="54" cy="40" r="3" fill="#fff" /><circle cx="66" cy="40" r="3" fill="#fff" />
    <path d="M52 48q8 5 16 0" stroke={INK} strokeWidth="2.5" fill="none" />
    <rect x="80" y="54" width="18" height="30" rx="4" fill="#2b2f3a" /><rect x="83" y="58" width="12" height="20" rx="2" fill="#ffd23f" />
    <rect x="20" y="62" width="16" height="12" rx="3" fill="#e0435a" /><path d="M26 65v6l5-3z" fill="#fff" />
  </> },
  queen: { color: '#8fd3ff', dark: '#5aa6d6', body: <>
    <path d="M30 104l8-50h44l8 50z" fill="#c9ecff" />
    <circle cx="60" cy="44" r="16" fill="#e6f6ff" />
    <path d="M42 32l6-14 6 10 6-14 6 14 6-10 6 14z" fill="#8fd3ff" stroke="#fff" strokeWidth="1.5" />
    <path d="M52 44h6M62 44h6" stroke={INK} strokeWidth="3" strokeLinecap="round" />
    <path d="M54 52h12" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
    <path d="M40 70l-12 10M80 70l12 10" stroke="#8fd3ff" strokeWidth="5" strokeLinecap="round" />
    <path d="M60 64v30M50 78h20" stroke="#8fd3ff" strokeWidth="2" opacity=".7" />
  </> },
  lord: { color: '#8b7bf0', dark: '#5a4ab8', body: <>
    <path d="M14 100q6-30 22-36-14-14 4-30 10 10 20 6 10 4 20-6 18 16 4 30 16 6 22 36z" fill="#3a2f6b" />
    <path d="M20 100q20-14 40-10t40 10" fill="#c9ddd6" opacity=".6" />
    <path d="M40 34l4-14 8 10 8-14 8 14 8-10 4 14z" fill="#ffd23f" />
    <ellipse cx="50" cy="52" rx="5" ry="3" fill="#ff6b5a" /><ellipse cx="70" cy="52" rx="5" ry="3" fill="#ff6b5a" />
    <path d="M48 66q12 6 24 0" stroke="#ff6b5a" strokeWidth="2.5" fill="none" />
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
