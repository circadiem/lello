// What Home offers at story time, and when a finished book may mention a movie.
//
// Evening cutoff is 5:00pm local time. Before that, a book finished on an
// earlier calendar day can show "The movie can wait." From 5:00pm onward that
// line stays off Home so it is not on the pillow during the read. The Read
// then watch shelf can still sit lower on the page; it does not say "watch next".

export const EVENING_CUTOFF_HOUR = 17;

export interface TonightSourceBook {
  id: string;
  title: string;
  author: string;
  cover_url?: string | null;
  in_wishlist?: boolean;
  ownership_status?: string | null;
  due_date?: string | null;
}

export interface TonightSourceLog {
  id: string;
  book_title: string;
  book_author?: string | null;
  reader_name: string;
  timestamp?: string | null;
  started_at?: string | null;
}

export interface TonightBook {
  id: string;
  title: string;
  author: string;
  cover: string | null;
  note: string;
}

export interface TonightPick {
  current: TonightBook | null;
  likely: TonightBook[];
}

export interface FinishCue {
  title: string;
  finishedAt: string;
  hasUnwatchedAdaptation: boolean;
}

const LIKELY_LIMIT = 3;
const DUE_SOON_DAYS = 3;

export function localDayKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function dueInDaysFrom(due: string | null | undefined, now: Date): number | null {
  if (!due) return null;
  const [year, month, day] = due.slice(0, 10).split('-').map(Number);
  if (!year || !month || !day) return null;
  const dueDay = new Date(year, month - 1, day);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((dueDay.getTime() - today.getTime()) / 86400000);
}

function sameTitle(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

function readCount(title: string, logs: TonightSourceLog[]): number {
  return logs.filter((log) => log.timestamp && sameTitle(log.book_title, title)).length;
}

function latestFinish(title: string, logs: TonightSourceLog[]): number {
  return logs.reduce((latest, log) => {
    if (!log.timestamp || !sameTitle(log.book_title, title)) return latest;
    return Math.max(latest, new Date(log.timestamp).getTime());
  }, 0);
}

function dueNote(days: number): string {
  if (days < 0) return days === -1 ? 'Due yesterday' : `${Math.abs(days)} days overdue`;
  if (days === 0) return 'Due today';
  if (days === 1) return 'Due tomorrow';
  return `Due in ${days} days`;
}

/**
 * The in-progress chapter book, plus up to three likely reads.
 * Likely books are not the chapter book and not wish-list-only.
 * Due-soon borrowed books come first, then the titles this reader has
 * finished most often (most recent finish breaks a tie).
 */
export function selectTonight(
  reader: string,
  library: TonightSourceBook[],
  logs: TonightSourceLog[],
  now: Date,
): TonightPick {
  const mine = logs.filter((log) => log.reader_name === reader);
  const currentLog = mine
    .filter((log) => log.started_at && !log.timestamp)
    .sort((a, b) => new Date(b.started_at || 0).getTime() - new Date(a.started_at || 0).getTime())[0];

  const currentBook = currentLog
    ? library.find((book) => sameTitle(book.title, currentLog.book_title))
    : undefined;

  const current: TonightBook | null = currentLog
    ? {
        id: currentBook?.id || currentLog.id,
        title: currentLog.book_title,
        author: currentBook?.author || currentLog.book_author || '',
        cover: currentBook?.cover_url ?? null,
        note: 'Still reading',
      }
    : null;

  const likely = library
    .filter((book) => !book.in_wishlist)
    .filter((book) => !current || !sameTitle(book.title, current.title))
    .map((book) => {
      const due = book.ownership_status === 'borrowed' ? dueInDaysFrom(book.due_date, now) : null;
      const count = readCount(book.title, mine);
      const dueSoon = due !== null && due <= DUE_SOON_DAYS;
      return { book, due, dueSoon, count, recent: latestFinish(book.title, mine) };
    })
    .filter((row) => row.dueSoon || row.count > 0)
    .sort((a, b) => {
      if (a.dueSoon !== b.dueSoon) return a.dueSoon ? -1 : 1;
      if (a.dueSoon && b.dueSoon && a.due !== b.due) return (a.due ?? 0) - (b.due ?? 0);
      if (a.count !== b.count) return b.count - a.count;
      return b.recent - a.recent;
    })
    .slice(0, LIKELY_LIMIT)
    .map((row): TonightBook => ({
      id: row.book.id,
      title: row.book.title,
      author: row.book.author,
      cover: row.book.cover_url ?? null,
      note: row.dueSoon && row.due !== null
        ? dueNote(row.due)
        : row.count === 1
          ? 'Read once'
          : `Read ${row.count} times`,
    }));

  return { current, likely };
}

/**
 * One morning line, or nothing.
 * Same calendar day as the finish: hidden.
 * A later calendar day, before the evening cutoff: the latest such finish
 * that still has an adaptation the family has not saved, watched, or skipped.
 * Evening cutoff and later: hidden.
 * The caller clears `hasUnwatchedAdaptation` once that decision is stored.
 */
export function morningAfterCue(
  finishes: FinishCue[],
  now: Date,
  cutoffHour = EVENING_CUTOFF_HOUR,
): { title: string; line: string } | null {
  if (now.getHours() >= cutoffHour) return null;
  const today = localDayKey(now);
  const eligible = finishes
    .filter((finish) => finish.hasUnwatchedAdaptation)
    .filter((finish) => localDayKey(new Date(finish.finishedAt)) < today)
    .sort((a, b) => new Date(b.finishedAt).getTime() - new Date(a.finishedAt).getTime());
  const pick = eligible[0];
  if (!pick) return null;
  return { title: pick.title, line: `You finished ${pick.title}. The movie can wait.` };
}

/** Shelf copy. A finished book is saved for later, not offered as a movie now. */
export function watchShelfCue(watched: boolean, finished: boolean, alsoLabel: string): string {
  if (watched) return 'Watched';
  if (finished) return 'Save for another night';
  return alsoLabel;
}
