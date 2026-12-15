export type ThemePreference = 'light' | 'dark' | 'auto';
export type ResolvedTheme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'lello-theme';
export const THEME_EVENT = 'lello-theme-change';

export const THEME_COLORS: Record<ResolvedTheme, string> = {
  light: '#f8fafc',
  dark: '#1c1814',
};

export function resolveTheme(preference: ThemePreference, systemDark: boolean): ResolvedTheme {
  switch (preference) {
    case 'light':
    case 'dark':
      return preference;
    case 'auto':
      return systemDark ? 'dark' : 'light';
    default: {
      const _exhaustive: never = preference;
      return _exhaustive;
    }
  }
}

export function readThemePreference(): ThemePreference {
  if (typeof window === 'undefined') return 'auto';
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'light' || stored === 'dark' || stored === 'auto') return stored;
  } catch {
    /* private mode */
  }
  return 'auto';
}

export function applyTheme(preference: ThemePreference): ResolvedTheme {
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const resolved = resolveTheme(preference, systemDark);
  const root = document.documentElement;
  root.dataset.theme = resolved;
  root.style.colorScheme = resolved;
  const color = THEME_COLORS[resolved];
  const metas = document.querySelectorAll('meta[name="theme-color"]');
  if (metas.length === 0) {
    const meta = document.createElement('meta');
    meta.name = 'theme-color';
    meta.content = color;
    document.head.appendChild(meta);
  } else {
    metas.forEach((meta) => meta.setAttribute('content', color));
  }
  return resolved;
}

export function setThemePreference(preference: ThemePreference) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    /* ignore */
  }
  applyTheme(preference);
  window.dispatchEvent(new Event(THEME_EVENT));
}

export const THEME_BOOT = `(function(){try{var p=localStorage.getItem('${THEME_STORAGE_KEY}')||'auto';var dark=p==='dark'||(p!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);var t=dark?'dark':'light';var e=document.documentElement;e.dataset.theme=t;e.style.colorScheme=t;var c=dark?'${THEME_COLORS.dark}':'${THEME_COLORS.light}';var m=document.querySelectorAll('meta[name="theme-color"]');if(!m.length){var x=document.createElement('meta');x.setAttribute('name','theme-color');x.setAttribute('content',c);document.head.appendChild(x);}else{for(var i=0;i<m.length;i++){m[i].setAttribute('content',c);}}}catch(err){}})();`;
