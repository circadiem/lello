export interface GoalPair {
  daily?: number;
  weekly?: number;
}

/** A stored positive number, or null when this reader has not chosen a goal. */
export function chosenGoals(
  readerGoals: Record<string, GoalPair | undefined>,
  reader: string,
): { daily: number | null; weekly: number | null } {
  const row = readerGoals[reader];
  const pick = (value: number | undefined) =>
    typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null;
  return { daily: pick(row?.daily), weekly: pick(row?.weekly) };
}

/** Progress toward a daily or weekly reading goal. A non-positive goal is unmet. */
export function goalProgress(count: number, goal: number): {
  met: boolean;
  remaining: number;
  percent: number;
} {
  if (!Number.isFinite(goal) || goal <= 0) {
    return { met: false, remaining: 0, percent: 0 };
  }
  const safeCount = Number.isFinite(count) && count > 0 ? count : 0;
  return {
    met: safeCount >= goal,
    remaining: Math.max(goal - safeCount, 0),
    percent: Math.min((safeCount / goal) * 100, 100),
  };
}
