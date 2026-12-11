import { describe, expect, it } from 'vitest';
import { addDays, levelFromXp, localDay, rankFor, streaks, xpForLevel } from '../src/game.js';

describe('levels', () => {
  it('starts at level 1', () => {
    expect(levelFromXp(0)).toEqual({ level: 1, into: 0, need: xpForLevel(1) });
  });
  it('carries leftover xp into the next level', () => {
    const need1 = xpForLevel(1);
    expect(levelFromXp(need1 + 7)).toEqual({ level: 2, into: 7, need: xpForLevel(2) });
  });
  it('gets harder each level', () => {
    expect(xpForLevel(5)).toBeGreaterThan(xpForLevel(4));
  });
  it('maps levels to ranks', () => {
    expect(rankFor(1)).toBe('Новичок');
    expect(rankFor(3)).toBe('Ученик');
    expect(rankFor(99)).toBe('Мифический');
  });
});

describe('dates', () => {
  it('adds days across months and years', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
  it('uses the user time zone for "today"', () => {
    const at = new Date('2026-12-10T20:30:00Z');
    expect(localDay('UTC', at)).toBe('2026-12-10');
    expect(localDay('Asia/Almaty', at)).toBe('2026-12-11');
  });
});

describe('streaks', () => {
  it('counts consecutive days ending today', () => {
    expect(streaks(['2026-12-09', '2026-12-10', '2026-12-11'], '2026-12-11')).toEqual({ current: 3, best: 3 });
  });
  it('keeps the streak alive until today is over', () => {
    expect(streaks(['2026-12-09', '2026-12-10'], '2026-12-11').current).toBe(2);
  });
  it('breaks after a missed day but remembers the best', () => {
    expect(streaks(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-10'], '2026-12-12')).toEqual({ current: 0, best: 3 });
  });
});
