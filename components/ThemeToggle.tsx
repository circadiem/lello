'use client';

import React, { useEffect, useState } from 'react';
import {
  THEME_EVENT,
  type ThemePreference,
  readThemePreference,
  setThemePreference,
} from '@/lib/theme';

const OPTIONS: { id: ThemePreference; label: string }[] = [
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
  { id: 'auto', label: 'Auto' },
];

export default function ThemeToggle({ className = '' }: { className?: string }) {
  const [preference, setPreference] = useState<ThemePreference>('auto');

  useEffect(() => {
    const sync = () => setPreference(readThemePreference());
    sync();
    window.addEventListener(THEME_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(THEME_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return (
    <div
      role="radiogroup"
      aria-label="Color theme"
      className={`grid grid-cols-3 gap-1 rounded-2xl bg-sunken p-1 ${className}`}
    >
      {OPTIONS.map((option) => {
        const selected = preference === option.id;
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => setThemePreference(option.id)}
            className={`rounded-xl py-2 text-xs font-bold transition-all ${
              selected ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
