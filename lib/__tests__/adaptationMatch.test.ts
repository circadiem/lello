import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  adaptationOffer,
  alsoALabel,
  dismissNudge,
  isNudgeDismissed,
  screenKind,
  unsavedSeedSuggestions,
} from '@/lib/adaptationMatch';

describe('adaptation matching', () => {
  it('names movies, shows, and mixed adaptations', () => {
    expect(alsoALabel(screenKind(['film']))).toBe('Also a movie');
    expect(alsoALabel(screenKind(['short']))).toBe('Also a movie');
    expect(alsoALabel(screenKind(['tv']))).toBe('Also a show');
    expect(alsoALabel(screenKind(['film', 'tv']))).toBe('Also a movie/show');
  });

  it('offers starter-catalog matches that are not already saved', () => {
    const pending = unsavedSeedSuggestions("Charlotte's Web", []);
    expect(pending.map((item) => item.release_year)).toEqual([1973, 2006]);

    const oneLeft = unsavedSeedSuggestions("Charlotte's Web", [
      { book_title: 'Charlottes Web', title: "Charlotte's Web", release_year: 1973 },
    ]);
    expect(oneLeft.map((item) => item.release_year)).toEqual([2006]);

    const saved = unsavedSeedSuggestions("Charlotte's Web", [
      { book_title: "Charlotte's Web", title: "Charlotte's Web", release_year: null },
    ]);
    expect(saved).toEqual([]);
    expect(unsavedSeedSuggestions('Moss and the Midnight Train', [])).toEqual([]);
  });

  it('skips a prompt after it has been dismissed for that title', () => {
    expect(adaptationOffer('The Gruffalo', [], true)).toEqual([]);
    expect(adaptationOffer('The Gruffalo', [], false).length).toBeGreaterThan(0);
  });

  it('remembers a dismissal on this device', () => {
    const store = new Map<string, string>();
    vi.stubGlobal('window', {});
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
    });
    expect(isNudgeDismissed('demo-household', "Charlotte's Web")).toBe(false);
    dismissNudge('demo-household', "Charlotte's Web");
    expect(isNudgeDismissed('demo-household', 'charlottes web')).toBe(true);
    dismissNudge('demo-household', "Charlotte's Web");
    const raw = store.get('lello:rtw-nudge:demo-household') ?? '[]';
    expect(JSON.parse(raw)).toEqual(['charlottes web']);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });
});
