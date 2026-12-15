import { describe, expect, it } from 'vitest';
import { ADAPTATIONS_SEED_CATALOG } from '@/lib/adaptations-seed';
import {
  DEFAULT_PARENT_NAME,
  firstReadLine,
  householdFromFirstRun,
  needsFirstRun,
  sampleStarterBooks,
  shouldOfferSetup,
} from '@/lib/firstRun';

describe('needsFirstRun', () => {
  it('starts a new account and skips a household that already has readers', () => {
    expect(needsFirstRun(null)).toBe(true);
    expect(needsFirstRun(undefined)).toBe(true);
    expect(needsFirstRun({ readers: [] })).toBe(true);
    expect(needsFirstRun({ readers: ['', '  '] })).toBe(true);
    expect(needsFirstRun({ readers: ['Rowan', 'Grown-ups'] })).toBe(false);
    expect(needsFirstRun({ readers: ['Parents'] })).toBe(false);
  });
});

describe('householdFromFirstRun', () => {
  it('names the child, defaults the parent, and does not invent goals', () => {
    expect(householdFromFirstRun('  Pip ')).toEqual({
      readers: ['Pip', DEFAULT_PARENT_NAME],
      goals: {},
      avatars: {},
    });
    expect(householdFromFirstRun('   ')).toBeNull();
  });
});

describe('sampleStarterBooks', () => {
  it('offers three catalog titles and marks every one as a sample', () => {
    const samples = sampleStarterBooks();
    expect(samples).toHaveLength(3);
    expect(samples.every((book) => book.sample)).toBe(true);
    for (const book of samples) {
      expect(ADAPTATIONS_SEED_CATALOG.some((entry) => entry.book_title === book.title)).toBe(true);
    }
    expect(samples.map((book) => book.title)).toEqual([
      'The Gruffalo',
      'Winnie-the-Pooh',
      "Charlotte's Web",
    ]);
  });
});

describe('first run copy', () => {
  it('celebrates the saved read and only reopens setup when asked', () => {
    expect(firstReadLine('Pip', 'The Gruffalo')).toBe("Pip read The Gruffalo. That's one.");
    expect(shouldOfferSetup(null)).toBe(false);
    expect(shouldOfferSetup('dismissed')).toBe(false);
    expect(shouldOfferSetup('open')).toBe(true);
  });
});
