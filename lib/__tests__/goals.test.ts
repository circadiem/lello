import { describe, expect, it } from 'vitest';
import { chosenGoals, goalProgress } from '@/lib/goals';

describe('goalProgress', () => {
  it('reports remaining books and a capped percent', () => {
    expect(goalProgress(1, 2)).toEqual({ met: false, remaining: 1, percent: 50 });
    expect(goalProgress(3, 2)).toEqual({ met: true, remaining: 0, percent: 100 });
  });

  it('treats a zero or negative goal as unmet rather than dividing by zero', () => {
    expect(goalProgress(4, 0)).toEqual({ met: false, remaining: 0, percent: 0 });
    expect(goalProgress(1, -2)).toEqual({ met: false, remaining: 0, percent: 0 });
  });

  it('leaves a goal unset until the parent stores a positive number', () => {
    expect(chosenGoals({}, 'Pip')).toEqual({ daily: null, weekly: null });
    expect(chosenGoals({ Pip: { daily: 0 } }, 'Pip')).toEqual({ daily: null, weekly: null });
    expect(chosenGoals({ Rowan: { daily: 2, weekly: 8 } }, 'Rowan')).toEqual({ daily: 2, weekly: 8 });
  });

  it('treats a negative count as no progress', () => {
    expect(goalProgress(-1, 2)).toEqual({ met: false, remaining: 2, percent: 0 });
  });
});
