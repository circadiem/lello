import {
  findSeedAdaptations,
  isSameBookTitle,
  normalizeBookTitle,
  type SeedSuggestion,
} from '@/lib/adaptations-seed';
import type { Adaptation, AdaptationMediaType } from '@/lib/types';

export type ScreenKind = 'movie' | 'show' | 'movie/show';

export interface AdaptationOffer {
  bookTitle: string;
  bookAuthor: string | null;
  libraryId: string | null;
  suggestions: SeedSuggestion[];
}

export function screenKind(types: AdaptationMediaType[]): ScreenKind {
  const moving = types.some((type) => type === 'film' || type === 'short' || type === 'other');
  const tv = types.some((type) => type === 'tv');
  if (moving && tv) return 'movie/show';
  if (tv) return 'show';
  return 'movie';
}

export function alsoALabel(kind: ScreenKind): string {
  switch (kind) {
    case 'show':
      return 'Also a show';
    case 'movie/show':
      return 'Also a movie/show';
    case 'movie':
      return 'Also a movie';
    default: {
      const _exhaustive: never = kind;
      return _exhaustive;
    }
  }
}

export function unsavedSeedSuggestions(
  title: string,
  saved: Pick<Adaptation, 'book_title' | 'title' | 'release_year'>[]
): SeedSuggestion[] {
  return findSeedAdaptations(title).filter(
    (seed) =>
      !saved.some((row) => {
        const sameBook = isSameBookTitle(row.book_title, title);
        const sameTitle = normalizeBookTitle(row.title) === normalizeBookTitle(seed.title);
        const sameYear = row.release_year == null || row.release_year === seed.release_year;
        return sameBook && sameTitle && sameYear;
      })
  );
}

export function nudgeStorageKey(userId: string): string {
  return `lello:rtw-nudge:${userId}`;
}

export function readDismissedNudges(userId: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = JSON.parse(localStorage.getItem(nudgeStorageKey(userId)) || '[]') as unknown;
    return Array.isArray(raw) ? raw.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

export function isNudgeDismissed(userId: string, title: string): boolean {
  const key = normalizeBookTitle(title);
  if (!key) return false;
  return readDismissedNudges(userId).includes(key);
}

export function dismissNudge(userId: string, title: string) {
  const key = normalizeBookTitle(title);
  if (!key || typeof window === 'undefined') return;
  const next = readDismissedNudges(userId);
  if (!next.includes(key)) next.push(key);
  localStorage.setItem(nudgeStorageKey(userId), JSON.stringify(next));
}

/** Suggestions worth a one-time prompt. Empty when dismissed or already saved. */
export function adaptationOffer(
  title: string,
  saved: Pick<Adaptation, 'book_title' | 'title' | 'release_year'>[],
  dismissed: boolean
): SeedSuggestion[] {
  if (dismissed) return [];
  return unsavedSeedSuggestions(title, saved);
}
