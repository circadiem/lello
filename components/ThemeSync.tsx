'use client';

import { useEffect } from 'react';
import { applyTheme, readThemePreference } from '@/lib/theme';

// Keeps Auto in step with the device, including a change while the app is open.
export default function ThemeSync() {
  useEffect(() => {
    const sync = () => applyTheme(readThemePreference());
    sync();
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);

  return null;
}
