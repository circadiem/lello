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
