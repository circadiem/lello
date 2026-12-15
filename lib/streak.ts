function dayKey(d: Date): string {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

function addDays(d: Date, days: number): Date {
  const next = new Date(d);
  next.setDate(next.getDate() + days);
  return next;
}

/**
 * Consecutive calendar days with at least one logged read.
 * `current` counts back from `now` (still alive if they read yesterday but not
 * yet today). `longest` is the best run in the set.
 */
export function computeStreak(
  timestamps: Array<string | null | undefined>,
  now: Date
): { current: number; longest: number } {
  const dayKeys = new Set<string>();
  for (const ts of timestamps) {
    if (!ts) continue;
    const d = new Date(ts);
    if (Number.isNaN(d.getTime())) continue;
    dayKeys.add(dayKey(d));
  }

  let current = 0;
  let cursor = new Date(now);
  if (!dayKeys.has(dayKey(cursor))) cursor = addDays(cursor, -1);
  while (dayKeys.has(dayKey(cursor))) {
    current += 1;
    cursor = addDays(cursor, -1);
  }

  const days = Array.from(dayKeys)
    .map((key) => {
      const [y, m, d] = key.split('-').map(Number);
      return new Date(y, m, d);
    })
    .sort((a, b) => a.getTime() - b.getTime());

  let longest = 0;
  let run = 0;
  let prev: Date | null = null;
  for (const d of days) {
    if (prev && dayKey(addDays(prev, 1)) === dayKey(d)) run += 1;
    else run = 1;
    longest = Math.max(longest, run);
    prev = d;
  }

  return { current, longest };
}
