'use client';

import React from 'react';
import { BookOpen, BookMarked, Clock, ChevronRight, Film } from 'lucide-react';
import StreakCard from '@/components/StreakCard';
import CoverImage from '@/components/CoverImage';
import { MILESTONES } from '@/lib/constants';
import { daysBetween, dueInDays } from '@/lib/helpers';
import { findSeedAdaptations, isSameBookTitle } from '@/lib/adaptations-seed';
import { alsoALabel, screenKind } from '@/lib/adaptationMatch';
import type { Adaptation, Book, DisplayItem, ReadingLog } from '@/lib/types';

interface RotationItem {
  id: string;
  title: string;
  author: string;
  count: number;
  cover: string | null;
}

interface HomeViewProps {
  activeReader: string;
  stats: { lifetimeCount: number; currentlyReading: ReadingLog[]; completed: ReadingLog[] };
  streak: { current: number; longest: number };
  library: Book[];
  logs: { book_title: string; timestamp?: string | null }[];
  adaptations: Adaptation[];
  getBookCover: (title: string) => string | null;
  onSelectBook: (item: DisplayItem) => void;
  onFinishReading: (logId: string | number, finishIso: string) => void;
  onViewBorrowed: () => void;
}

export default function HomeView({
  activeReader, stats, streak, library, logs, adaptations, getBookCover, onSelectBook, onFinishReading, onViewBorrowed,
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
      const watchNext = finished && !watched;
      const cue = watched ? 'Watched' : watchNext ? 'Finished the book? Watch next' : alsoALabel(screenKind(types));
      return [{ book, cue, watchNext, watched }];
    })
    .sort((a, b) => Number(b.watchNext) - Number(a.watchNext))
    .slice(0, 4);

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 pb-20">
      <section className="flex flex-col items-center justify-center py-12">
          {/* CHANGED: Label and Value for Lifetime Reads */}
          <h2 className="text-[10px] font-extrabold tracking-[0.2em] text-faint uppercase mb-2">{activeReader}&apos;s Lifetime Reads</h2>
          <div className="font-mono-tabular text-9xl font-extrabold text-ink tracking-tighter transition-all">{stats.lifetimeCount}</div>
      </section>
      <section className="space-y-8">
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
        {stats.currentlyReading.length > 0 && (
          <div>
            <h3 className="text-[10px] font-extrabold tracking-widest text-faint uppercase mb-4">Currently Reading</h3>
            <div className="space-y-3">
              {stats.currentlyReading.map((l) => {
                const lib = library.find(b => b.title === l.book_title);
                const cover = getBookCover(l.book_title);
                const day = daysBetween(l.started_at, new Date().toISOString());
                return (
                  <div key={l.id} className="bg-surface p-4 rounded-[2rem] border border-line flex items-center gap-4 shadow-sm">
                    <button
                      onClick={() => lib && onSelectBook({ ...lib, cover: lib.cover_url || undefined, ownershipStatus: lib.ownership_status, inWishlist: lib.in_wishlist, rating: lib.rating, memo: lib.memo || undefined, shelves: lib.shelves })}
                      className="flex items-center gap-4 flex-1 text-left min-w-0"
                    >
                      <div className="w-12 h-16 rounded-xl bg-accent-soft overflow-hidden flex items-center justify-center text-accent shrink-0 border border-accent-line">
                        {cover ? <CoverImage src={cover} alt="" className="w-full h-full object-cover" /> : <BookMarked size={18} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-ink line-clamp-1">{l.book_title}</p>
                        <p className="text-xs text-accent-ink font-bold">Day {day} · since {l.started_at ? new Date(l.started_at).toLocaleDateString() : ''}</p>
                      </div>
                    </button>
                    <button
                      onClick={() => onFinishReading(l.id, new Date().toISOString())}
                      className="px-4 py-2.5 rounded-full bg-fill text-on-fill text-xs font-bold active:scale-95 transition-transform shrink-0"
                    >
                      Finish
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
        {watchShelf.length > 0 && (
          <div>
            <h3 className="text-[10px] font-extrabold tracking-widest text-faint uppercase mb-4">Read then watch</h3>
            <div className="space-y-3">
              {watchShelf.map(({ book, cue, watchNext, watched }) => (
                <button
                  key={book.id}
                  onClick={() => onSelectBook({ ...book, cover: book.cover_url || undefined, ownershipStatus: book.ownership_status, inWishlist: book.in_wishlist, rating: book.rating, memo: book.memo || undefined, shelves: book.shelves })}
                  className="flex w-full items-center gap-4 rounded-[2rem] border border-line bg-surface p-4 text-left shadow-sm active:scale-[0.99]"
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent-ink">
                    <Film size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-ink">{book.title}</p>
                    <p className={`text-xs font-bold ${watchNext || watched ? 'text-accent-ink' : 'text-muted'}`}>{cue}</p>
                  </div>
                  <ChevronRight size={18} className="shrink-0 text-faint" />
                </button>
              ))}
            </div>
          </div>
        )}
        <div>
          <h3 className="text-[10px] font-extrabold tracking-widest text-faint uppercase mb-4">Heavy Rotation</h3>
          <div className="grid grid-cols-3 gap-3">
             {Object.values(stats.completed.reduce<Record<string, RotationItem>>((acc, item) => {
                 const key = item.book_title;
                 if (!acc[key]) {
                     acc[key] = {
                         id: item.id,
                         title: item.book_title,
                         author: item.book_author,
                         count: 0,
                         cover: getBookCover(item.book_title)
                     };
                 }
                 acc[key].count++;
                 return acc;
             }, {})).sort((a, b) => b.count - a.count).slice(0, 3).map((item) => (
               <button key={item.id} onClick={() => onSelectBook(item)} className="relative aspect-[3/4] bg-sunken rounded-3xl overflow-hidden border border-line-strong transition-transform active:scale-[0.98] group">
                 {item.cover ? <CoverImage src={item.cover} alt="" className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-opacity" /> : <div className="w-full h-full flex items-center justify-center text-faint"><BookOpen size={24} /></div>}
                 <div className="absolute top-2 right-2 w-6 h-6 bg-surface rounded-full flex items-center justify-center text-[10px] font-bold shadow-sm">{item.count}</div>
               </button>
             ))}
             {stats.completed.length === 0 && (<div className="col-span-3 py-8 text-center border-2 border-dashed border-line-strong rounded-3xl text-faint text-xs font-bold">No reading history yet.</div>)}
          </div>
        </div>
      </section>
    </div>
  );
}
