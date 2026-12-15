'use client';

import React from 'react';
import { BookOpen, Clock, ChevronRight, Film } from 'lucide-react';
import StreakCard from '@/components/StreakCard';
import CoverImage from '@/components/CoverImage';
import { MILESTONES } from '@/lib/constants';
import { dueInDays } from '@/lib/helpers';
import { findSeedAdaptations, isSameBookTitle } from '@/lib/adaptations-seed';
import { alsoALabel, screenKind } from '@/lib/adaptationMatch';
import { morningAfterCue, selectTonight, watchShelfCue, type FinishCue } from '@/lib/tonight';
import type { Adaptation, Book, DisplayItem, ReadingLog } from '@/lib/types';

interface HomeViewProps {
  activeReader: string;
  stats: { lifetimeCount: number; currentlyReading: ReadingLog[]; completed: ReadingLog[] };
  streak: { current: number; longest: number };
  library: Book[];
  logs: ReadingLog[];
  adaptations: Adaptation[];
  getBookCover: (title: string) => string | null;
  onSelectBook: (item: DisplayItem) => void;
  onReadTonight: (book: { title: string; author: string }) => void;
  onSaveForLater: (title: string) => void;
  onViewBorrowed: () => void;
  firstReadLine?: string | null;
  setup?: {
    onDismiss: () => void;
    onInvite: () => void;
    onGoal: () => void;
    onWish: () => void;
  } | null;
}

export default function HomeView({
  activeReader, stats, streak, library, logs, adaptations, getBookCover, onSelectBook, onReadTonight, onSaveForLater, onViewBorrowed,
  firstReadLine, setup,
}: HomeViewProps) {
  // Borrowed books with an upcoming or past due date — the soonest first.
  const dueSoon = library
    .filter(b => b.ownership_status === 'borrowed' && b.due_date && dueInDays(b.due_date) !== null && (dueInDays(b.due_date) as number) <= 3)
    .sort((a, b) => (dueInDays(a.due_date) as number) - (dueInDays(b.due_date) as number));

  const watchShelf = library
    .filter((book) => !book.in_wishlist)
    .flatMap((book) => {
      const seeds = findSeedAdaptations(book.title);
      const saved = adaptations.filter(
        (row) => row.library_id === book.id || isSameBookTitle(row.book_title, book.title)
      );
      const types = saved.length > 0 ? saved.map((row) => row.media_type) : seeds.map((item) => item.media_type);
      if (types.length === 0) return [];
      const finished = logs.some((log) => Boolean(log.timestamp) && isSameBookTitle(log.book_title, book.title));
      const watched = saved.some((row) => row.status === 'watched');
      const savedForLater = saved.some((row) => row.status === 'want');
      const cue = savedForLater && !watched
        ? 'Saved for another night'
        : watchShelfCue(watched, finished, alsoALabel(screenKind(types)));
      return [{ book, cue, watched }];
    })
    .sort((a, b) => Number(b.cue === 'Save for another night') - Number(a.cue === 'Save for another night'))
    .slice(0, 4);

  const now = new Date();
  const tonight = selectTonight(activeReader, library, logs, now);
  const finishes: FinishCue[] = [];
  const latestByTitle = new Map<string, FinishCue>();
  for (const log of logs) {
    if (log.reader_name !== activeReader || !log.timestamp) continue;
    const key = log.book_title.trim().toLowerCase();
    const previous = latestByTitle.get(key);
    if (previous && previous.finishedAt >= log.timestamp) continue;
    const book = library.find((item) => isSameBookTitle(item.title, log.book_title));
    const saved = adaptations.filter(
      (row) => (book && row.library_id === book.id) || isSameBookTitle(row.book_title, log.book_title),
    );
    const hasAdaptation = saved.length > 0 || findSeedAdaptations(log.book_title).length > 0;
    const decided = saved.some((row) => row.status === 'want' || row.status === 'watched' || row.status === 'skipped');
    latestByTitle.set(key, {
      title: log.book_title,
      finishedAt: log.timestamp,
      hasUnwatchedAdaptation: hasAdaptation && !decided,
    });
  }
  latestByTitle.forEach((cue) => finishes.push(cue));
  const morningLine = morningAfterCue(finishes, now);

  const openBook = (book: Book) => onSelectBook({
    ...book,
    cover: book.cover_url || undefined,
    ownershipStatus: book.ownership_status,
    inWishlist: book.in_wishlist,
    rating: book.rating,
    memo: book.memo || undefined,
    shelves: book.shelves,
  });

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 pb-20">
      {firstReadLine && (
        <p className="pt-6 text-lg font-bold text-ink">{firstReadLine}</p>
      )}
      <section className={`${firstReadLine ? 'pt-4' : 'pt-6'} pb-2`}>
        <h2 className="text-3xl font-extrabold tracking-tight text-ink mb-4">Tonight</h2>
        <div className="space-y-3">
          {[tonight.current, ...tonight.likely].filter((book): book is NonNullable<typeof tonight.current> => Boolean(book)).map((book) => {
            const lib = library.find((item) => item.id === book.id) || library.find((item) => isSameBookTitle(item.title, book.title));
            const cover = book.cover || getBookCover(book.title);
            return (
              <div key={book.id} className="bg-surface p-3 rounded-[2rem] border border-line flex items-center gap-3 shadow-sm">
                <button
                  type="button"
                  onClick={() => lib && openBook(lib)}
                  className="flex items-center gap-3 flex-1 text-left min-w-0 min-h-14"
                  aria-label={book.title}
                >
                  <div className="w-12 h-16 rounded-xl bg-sunken overflow-hidden flex items-center justify-center text-muted shrink-0 border border-line">
                    {cover ? <CoverImage src={cover} alt="" className="w-full h-full object-cover" /> : <BookOpen size={18} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-ink line-clamp-2 leading-snug">{book.title}</p>
                    <p className="text-sm text-muted font-medium">{book.note}</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onReadTonight({ title: book.title, author: book.author })}
                  className="min-h-14 min-w-[5.5rem] px-4 rounded-2xl bg-fill text-on-fill text-base font-bold active:scale-95 transition-transform shrink-0"
                  aria-label={`Read ${book.title}`}
                >
                  Read
                </button>
              </div>
            );
          })}
          {!tonight.current && tonight.likely.length === 0 && (
            <p className="text-sm font-medium text-muted px-1">Nothing waiting yet. Add the book in your hand.</p>
          )}
        </div>
      </section>
      {morningLine && (
        <button
          type="button"
          onClick={() => onSaveForLater(morningLine.title)}
          className="mt-4 w-full min-h-12 px-1 text-left text-sm font-medium text-muted"
        >
          {morningLine.line}
        </button>
      )}
      <p className="mt-3 px-1 text-sm text-muted">
        <span className="font-mono-tabular font-bold text-ink">{stats.lifetimeCount}</span>
        {' '}{activeReader}&apos;s lifetime reads
      </p>
      {setup && (
        <section className="mt-6 p-4 rounded-[2rem] border border-line bg-surface">
          <h3 className="text-base font-bold text-ink">Finish setting up</h3>
          <p className="mt-1 text-sm text-muted">Invite another parent, choose a goal, or start a wish list. Tonight already counts.</p>
          <div className="mt-3 flex flex-col gap-2">
            <button type="button" onClick={setup.onInvite} className="min-h-12 px-4 rounded-2xl bg-sunken text-ink font-semibold text-left">Invite a parent</button>
            <button type="button" onClick={setup.onGoal} className="min-h-12 px-4 rounded-2xl bg-sunken text-ink font-semibold text-left">Set a goal</button>
            <button type="button" onClick={setup.onWish} className="min-h-12 px-4 rounded-2xl bg-sunken text-ink font-semibold text-left">Add a wish</button>
            <button type="button" onClick={setup.onDismiss} className="min-h-12 px-4 text-sm font-medium text-muted text-left">Not now</button>
          </div>
        </section>
      )}
      <section className="space-y-8 mt-8">
        {dueSoon.length > 0 && (() => {
          const overdue = dueSoon.filter(b => (dueInDays(b.due_date) as number) < 0).length;
          const tone = overdue > 0 ? 'bg-danger-soft border-danger-line' : 'bg-accent-soft border-accent-line';
          const iconTone = overdue > 0 ? 'text-danger' : 'text-accent';
          return (
            <button onClick={onViewBorrowed} className={`w-full text-left p-4 rounded-[2rem] border flex items-center gap-4 shadow-sm active:scale-[0.99] transition-transform ${tone}`}>
              <div className={`w-11 h-11 rounded-2xl bg-surface flex items-center justify-center shrink-0 ${iconTone}`}><Clock size={20} /></div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-ink text-sm">
                  {overdue > 0
                    ? `${overdue} borrowed book${overdue > 1 ? 's' : ''} overdue`
                    : `${dueSoon.length} borrowed book${dueSoon.length > 1 ? 's' : ''} due soon`}
                </p>
                <p className="text-xs text-muted font-medium truncate">{dueSoon.map(b => b.title).join(' · ')}</p>
              </div>
              <ChevronRight size={20} className="text-faint shrink-0" />
            </button>
          );
        })()}
        <StreakCard current={streak.current} longest={streak.longest} readerName={activeReader} />
        {(() => {
          const earned = MILESTONES.filter(m => m.test({ lifetime: stats.lifetimeCount, streak: streak.current }));
          if (earned.length === 0) return null;
          return (
            <div>
              <h3 className="text-[10px] font-extrabold tracking-widest text-faint uppercase mb-4">Achievements</h3>
              <div className="flex flex-wrap gap-2">
                {earned.map(m => (
                  <div key={m.id} className="flex items-center gap-1.5 bg-surface border border-line rounded-full pl-2 pr-3 py-1.5 shadow-sm">
                    <span className="text-base leading-none">{m.emoji}</span>
                    <span className="text-xs font-bold text-ink-soft">{m.label}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}
        {watchShelf.length > 0 && (
          <div>
            <h3 className="text-[10px] font-extrabold tracking-widest text-faint uppercase mb-4">Read then watch</h3>
            <div className="space-y-3">
              {watchShelf.map(({ book, cue, watched }) => (
                <button
                  key={book.id}
                  onClick={() => openBook(book)}
                  className="flex w-full items-center gap-4 rounded-[2rem] border border-line bg-surface p-4 text-left shadow-sm active:scale-[0.99]"
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent-ink">
                    <Film size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-ink">{book.title}</p>
                    <p className={`text-xs font-bold ${watched ? 'text-accent-ink' : 'text-muted'}`}>{cue}</p>
                  </div>
                  <ChevronRight size={18} className="shrink-0 text-faint" />
                </button>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
