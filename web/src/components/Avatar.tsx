/** Пиксельный герой: каждые 3 уровня получает новое снаряжение. Кольцо — прогресс уровня. */
export function Avatar({ level, progress }: { level: number; progress: number }) {
  const tier = Math.min(4, Math.floor((level - 1) / 3));
  const R = 52;
  const C = 2 * Math.PI * R;
  const armor = ['#4fb3e8', '#3a8fd0', '#8a99a3', '#6b5bd6', '#ffd23f'][tier];
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="60" cy="60" r={R} fill="#0a2a25" stroke="#1d5a50" strokeWidth="8" />
      <circle cx="60" cy="60" r={R} fill="none" stroke="#ffd23f" strokeWidth="8" strokeLinecap="round"
        strokeDasharray={C} strokeDashoffset={C * (1 - Math.min(1, Math.max(0, progress)))}
        transform="rotate(-90 60 60)" style={{ transition: 'stroke-dashoffset .6s' }} />
      {tier >= 4 && <circle cx="60" cy="60" r="44" fill="#ffd23f" opacity=".18" />}
      <ellipse cx="60" cy="96" rx="22" ry="4" fill="#000" opacity=".3" />
      {tier >= 1 && <><path d="M40 52h40l8 40H32z" fill="#ff6b5a" /><path d="M40 52h40l3 14H37z" fill="#c94436" /></>}
      <rect x="48" y="78" width="9" height="16" rx="2" fill="#2b3f5c" />
      <rect x="63" y="78" width="9" height="16" rx="2" fill="#2b3f5c" />
      <rect x="44" y="52" width="32" height="30" rx="6" fill={armor} />
      <rect x="44" y="70" width="32" height="5" fill="#5a3a22" />
      <rect x="57" y="70" width="6" height="5" fill="#ffd23f" />
      <rect x="36" y="54" width="8" height="20" rx="4" fill="#f2c9a0" />
      <rect x="76" y="54" width="8" height="20" rx="4" fill="#f2c9a0" />
      <circle cx="60" cy="38" r="15" fill="#f2c9a0" />
      {tier >= 2
        ? <><path d="M44 30a16 16 0 0 1 32 0v6H44z" fill="#b9c6cf" /><rect x="44" y="34" width="32" height="4" fill="#8a99a3" /></>
        : <path d="M44 34c0-10 6-14 16-14s16 4 16 14l-4-4-6 3-6-4-6 4-6-3z" fill="#5a3a22" />}
      <rect x="53" y="38" width="4" height="5" fill="#0c2a25" />
      <rect x="63" y="38" width="4" height="5" fill="#0c2a25" />
      <path d="M55 46q5 4 10 0" stroke="#0c2a25" strokeWidth="2" fill="none" />
      {tier >= 3 && <><path d="M46 22l5-10 5 7 4-9 4 9 5-7 5 10z" fill="#ffd23f" /><circle cx="60" cy="14" r="2" fill="#ff6b5a" /></>}
      {tier >= 1
        ? <><rect x="86" y="46" width="5" height="30" fill="#dfe8ee" /><rect x="81" y="72" width="15" height="4" fill="#ffd23f" /><rect x="86" y="76" width="5" height="8" fill="#5a3a22" /></>
        : <rect x="86" y="58" width="4" height="26" fill="#8a5a32" />}
    </svg>
  );
}
