import { describe, expect, it } from 'vitest';
import { computeStreak } from '@/lib/streak';

const now = new Date(2026, 6, 15, 21, 0, 0);

function iso(day: number, hour = 19): string {
  return new Date(2026, 6, day, hour, 0, 0).toISOString();
}

describe('computeStreak', () => {
  it('counts back from today, and still counts yesterday if today is empty', () => {
    expect(computeStreak([iso(15), iso(14), iso(13)], now)).toEqual({ current: 3, longest: 3 });
    expect(computeStreak([iso(14), iso(13)], now)).toEqual({ current: 2, longest: 2 });
  });

  it('breaks the current run when a day is missing, and keeps the longest run', () => {
    const result = computeStreak([iso(15), iso(10), iso(9), iso(8)], now);
    expect(result).toEqual({ current: 1, longest: 3 });
  });

  it('ignores empty timestamps and treats two reads on one day as one day', () => {
    expect(computeStreak([null, undefined, '', iso(15, 8), iso(15, 20)], now)).toEqual({
      current: 1,
      longest: 1,
    });
  });

  it('returns zeros when nothing has been logged', () => {
    expect(computeStreak([], now)).toEqual({ current: 0, longest: 0 });
  });
});
