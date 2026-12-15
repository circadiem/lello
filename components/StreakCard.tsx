'use client';

import React from 'react';
import { Flame } from 'lucide-react';

interface StreakCardProps {
  current: number;
  longest: number;
  readerName: string;
}

// A warm habit card. Dark type sits on the bright daytime gradient so the
// count stays readable; night uses a lower amber and cream type.
export default function StreakCard({ current, longest, readerName }: StreakCardProps) {
  if (current === 0 && longest === 0) return null;

  const alive = current > 0;

  return (
    <div
      className={`relative flex items-center gap-4 overflow-hidden rounded-[2rem] border p-5 shadow-sm ${
        alive
          ? 'border-transparent bg-streak text-streak-ink shadow-xl'
          : 'border-line bg-surface text-ink'
      }`}
    >
      <div
        className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${
          alive ? 'bg-on-solid/15' : 'bg-sunken text-faint'
        }`}
      >
        <Flame size={28} className={alive ? 'text-streak-ink' : 'text-faint'} />
      </div>

      <div className="min-w-0 flex-1">
        <p className={`text-[10px] font-bold uppercase tracking-widest ${alive ? 'opacity-80' : 'text-faint'}`}>
          {alive ? 'Reading Streak' : 'Streak Paused'}
        </p>
        <p className="text-xl font-extrabold leading-tight">
          {alive ? `${current} day${current === 1 ? '' : 's'} in a row` : 'Log a read to restart'}
        </p>
        {longest > 0 && (
          <p className={`mt-0.5 text-xs font-bold ${alive ? 'opacity-80' : 'text-faint'}`}>
            {readerName}&apos;s best: {longest} day{longest === 1 ? '' : 's'}
          </p>
        )}
      </div>
    </div>
  );
}
