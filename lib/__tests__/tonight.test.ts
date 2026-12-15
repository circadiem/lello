import { describe, expect, it } from 'vitest';
import {
  EVENING_CUTOFF_HOUR,
  morningAfterCue,
  selectTonight,
  watchShelfCue,
  type TonightSourceBook,
  type TonightSourceLog,
} from '@/lib/tonight';

const now = new Date(2026, 11, 15, 10, 0, 0);

const library: TonightSourceBook[] = [
  { id: 'robot', title: 'The Wild Robot', author: 'Peter Brown', ownership_status: 'owned' },
  { id: 'web', title: "Charlotte's Web", author: 'E. B. White', ownership_status: 'owned' },
  { id: 'gruffalo', title: 'The Gruffalo', author: 'Julia Donaldson', ownership_status: 'owned' },
  { id: 'moss', title: 'Moss and the Midnight Train', author: 'Ada Quinn', ownership_status: 'owned' },
  { id: 'stuart', title: 'Stuart Little', author: 'E. B. White', ownership_status: 'borrowed', due_date: '2026-12-16' },
  { id: 'wish', title: 'Matilda', author: 'Roald Dahl', in_wishlist: true, ownership_status: 'owned' },
];

const logs: TonightSourceLog[] = [
  { id: '1', book_title: "Charlotte's Web", reader_name: 'Rowan', timestamp: '2026-12-15T19:00:00' },
  { id: '2', book_title: "Charlotte's Web", reader_name: 'Rowan', timestamp: '2026-12-10T19:00:00' },
  { id: '3', book_title: 'The Gruffalo', reader_name: 'Rowan', timestamp: '2026-12-14T19:00:00' },
  { id: '4', book_title: 'Moss and the Midnight Train', reader_name: 'Rowan', timestamp: '2026-12-13T19:00:00' },
  { id: '5', book_title: 'The Wild Robot', reader_name: 'Rowan', timestamp: null, started_at: '2026-12-11T19:00:00' },
  { id: '6', book_title: "Charlotte's Web", reader_name: 'Nell', timestamp: '2026-12-14T18:00:00' },
];

describe('selectTonight', () => {
  it('keeps the in-progress book separate and fills three likely reads', () => {
    const pick = selectTonight('Rowan', library, logs, now);
    expect(pick.current?.title).toBe('The Wild Robot');
    expect(pick.current?.note).toBe('Still reading');
    expect(pick.likely.map((book) => book.title)).toEqual([
      'Stuart Little',
      "Charlotte's Web",
      'The Gruffalo',
    ]);
    expect(pick.likely[0].note).toBe('Due tomorrow');
    expect(pick.likely[1].note).toBe('Read 2 times');
  });

  it('ignores wish-list books and another reader’s finished logs', () => {
    const pick = selectTonight('Nell', library, logs, now);
    expect(pick.current).toBeNull();
    expect(pick.likely.map((book) => book.title)).toEqual(['Stuart Little', "Charlotte's Web"]);
    expect(pick.likely.some((book) => book.title === 'Matilda')).toBe(false);
  });
});

describe('morningAfterCue', () => {
  const matilda = {
    title: 'Matilda',
    finishedAt: '2026-12-14T16:00:00',
    hasUnwatchedAdaptation: true,
  };
  const today = {
    title: "Charlotte's Web",
    finishedAt: '2026-12-15T09:00:00',
    hasUnwatchedAdaptation: true,
  };

  it('waits for a later calendar day, and only before the evening cutoff', () => {
    expect(morningAfterCue([matilda, today], new Date(2026, 11, 15, 10, 0, 0))?.line).toBe(
      'You finished Matilda. The movie can wait.',
    );
    expect(morningAfterCue([today], new Date(2026, 11, 15, 10, 0, 0))).toBeNull();
    expect(morningAfterCue([matilda], new Date(2026, 11, 15, EVENING_CUTOFF_HOUR, 0, 0))).toBeNull();
    expect(morningAfterCue([matilda], new Date(2026, 11, 15, 20, 30, 0))).toBeNull();
  });

  it('skips a finish that is already watched and prefers the latest remaining one', () => {
    const older = { title: 'The Gruffalo', finishedAt: '2026-12-12T19:00:00', hasUnwatchedAdaptation: true };
    const watched = { title: 'Paddington', finishedAt: '2026-12-14T20:00:00', hasUnwatchedAdaptation: false };
    expect(morningAfterCue([older, watched, matilda], new Date(2026, 11, 15, 9, 0, 0))?.title).toBe('Matilda');
  });
});

describe('watchShelfCue', () => {
  it('does not invite a movie during the read', () => {
    expect(watchShelfCue(false, true, 'Also a movie')).toBe('Save for another night');
    expect(watchShelfCue(true, true, 'Also a movie')).toBe('Watched');
    expect(watchShelfCue(false, false, 'Also a movie')).toBe('Also a movie');
  });
});
