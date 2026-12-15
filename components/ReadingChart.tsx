'use client';

import React from 'react';
import { BarChart3 } from 'lucide-react';

export default function ReadingChart({ data }: { data: { day: string; count: number; isToday: boolean }[] }) {
  const max = Math.max(...data.map((d) => d.count), 4);
  return (
    <div className="mb-8 flex h-56 w-full flex-col justify-between overflow-hidden rounded-[2.5rem] bg-inverse p-6 shadow-xl">
      <div className="mb-4 flex items-start justify-between">
        <div>
          <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-faint">This Week</p>
          <p className="text-xl font-bold text-on-solid">Weekly Count</p>
        </div>
        <div className="rounded-full bg-inverse-raised p-2 text-star">
          <BarChart3 size={20} />
        </div>
      </div>
      <div className="flex h-full items-end justify-between gap-2 px-2 pb-2">
        {data.map((item, i) => (
          <div key={i} className="flex flex-1 flex-col items-center gap-2">
            <div className="group relative flex h-24 w-full items-end justify-center">
              <div
                style={{ height: `${(item.count / max) * 100}%` }}
                className={`max-w-[12px] min-h-[4px] w-full rounded-full transition-all duration-500 ${
                  item.isToday ? 'bg-chart-bar-today' : 'bg-chart-bar'
                }`}
              />
              {item.count > 0 && (
                <div className="absolute -top-8 z-10 whitespace-nowrap rounded-lg bg-surface px-2 py-1 text-[10px] font-bold text-ink opacity-0 shadow-md transition-opacity group-hover:opacity-100">
                  {item.count}
                </div>
              )}
            </div>
            <span
              className={`text-[9px] font-bold uppercase tracking-wider ${
                item.isToday ? 'text-on-solid' : 'text-faint'
              }`}
            >
              {item.day}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
