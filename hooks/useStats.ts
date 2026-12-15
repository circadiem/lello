import { useMemo } from 'react';
import { isToday, isYesterday, isEarlierThisWeek, isThisWeek } from '@/lib/helpers';
import { chosenGoals, type GoalPair } from '@/lib/goals';
import { computeStreak } from '@/lib/streak';
import type { Book, ReadingLog } from '@/lib/types';

export interface HistoryGroupItem {
  id: string;
  title: string;
  author: string;
  cover: string | null;
  dailyCount: number;
  timestamp: string;
  reader: string;
  notes?: string;
  read_mode?: string;
  ownershipStatus?: 'owned' | 'borrowed';
  shelves: string[];
}

function isCompleted(item: ReadingLog): item is ReadingLog & { timestamp: string } {
  return Boolean(item.timestamp);
}

// Derived reading stats for the active reader. Covers come from the library
// argument so this hook does not close over a fresh function each render.
export function useStats({
  logs, library, activeReader, readerGoals,
}: {
  logs: ReadingLog[];
  library: Book[];
  activeReader: string;
  readerGoals: Record<string, GoalPair | undefined>;
}) {
  const stats = useMemo(() => {
    const readerLog = logs.filter(item => item.reader_name === activeReader);
    // Completed reads have a timestamp; chapter books still in progress
    // (started_at set, timestamp null) are tracked separately and must not
    // inflate counts/streaks/history.
    const completed = readerLog.filter(isCompleted);
    const currentlyReading = readerLog.filter(item => item.started_at && !item.timestamp);
    const currentGoals = chosenGoals(readerGoals, activeReader);
    const dailyCount = completed.filter(item => isToday(item.timestamp)).length;
    const weeklyCount = completed.filter(item => isThisWeek(item.timestamp)).length;
    const lifetimeCount = completed.length;
    return { dailyCount, weeklyCount, lifetimeCount, readerLog, completed, currentlyReading, goals: currentGoals };
  }, [logs, activeReader, readerGoals]);

  // Reading streak for the active reader: consecutive calendar days with at
  // least one logged read. `current` counts back from today (still "alive" if
  // they read yesterday but not yet today); `longest` is their all-time best.
  const streak = useMemo(
    () => computeStreak(stats.completed.map((l) => l.timestamp), new Date()),
    [stats.completed]
  );

  const uniqueShelves = useMemo(() => {
      const shelves = new Set<string>();
      library.forEach(book => {
          if (book.shelves) book.shelves.forEach(s => shelves.add(s));
      });
      return Array.from(shelves).sort();
  }, [library]);

  const chartData = useMemo(() => {
      const days = [];
      const now = new Date();
      const currentDay = now.getDay();
      const diff = currentDay === 0 ? 6 : currentDay - 1;
      const monday = new Date(now);
      monday.setDate(now.getDate() - diff);
      for (let i = 0; i < 7; i++) {
          const d = new Date(monday);
          d.setDate(monday.getDate() + i);
          const dayName = new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(d);
          let count = 0;
          if (d <= now) {
              count = logs.filter(item => { if (!item.timestamp) return false; const itemDate = new Date(item.timestamp); return item.reader_name === activeReader && itemDate.getDate() === d.getDate() && itemDate.getMonth() === d.getMonth(); }).length;
          }
          days.push({ day: dayName, count, isToday: d.getDate() === now.getDate() && d.getMonth() === now.getMonth() });
      }
      return days;
  }, [logs, activeReader]);

  const groupedHistory = useMemo(() => {
      const groups: { today: HistoryGroupItem[]; yesterday: HistoryGroupItem[]; week: HistoryGroupItem[]; older: HistoryGroupItem[] } = { today: [], yesterday: [], week: [], older: [] };
      const sortedLog = [...stats.completed].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      const aggregated: Record<string, HistoryGroupItem> = {};

      const coverFor = (title: string) => {
          const exact = library.find((b) => b.title === title);
          if (exact) return exact.cover_url;
          const fuzzy = library.find((b) => b.title.toLowerCase().trim() === title.toLowerCase().trim());
          return fuzzy ? fuzzy.cover_url : null;
      };

      sortedLog.forEach(item => {
          const dateKey = new Date(item.timestamp).toLocaleDateString();
          const key = `${dateKey}-${item.book_title}`;
          if (!aggregated[key]) {
              const libBook = library.find(b => b.title === item.book_title);
              aggregated[key] = {
                  id: item.id,
                  title: item.book_title,
                  author: item.book_author,
                  cover: coverFor(item.book_title),
                  dailyCount: 0,
                  timestamp: item.timestamp,
                  reader: item.reader_name,
                  notes: item.notes,
                  read_mode: item.read_mode,
                  ownershipStatus: libBook?.ownership_status,
                  shelves: libBook?.shelves ?? []
              };
          }
          aggregated[key].dailyCount += 1;
      });

      Object.values(aggregated).forEach((item) => {
          if (isToday(item.timestamp)) groups.today.push(item);
          else if (isYesterday(item.timestamp)) groups.yesterday.push(item);
          else if (isEarlierThisWeek(item.timestamp)) groups.week.push(item);
          else groups.older.push(item);
      });
      return groups;
  }, [stats.completed, library]);

  return { stats, streak, chartData, uniqueShelves, groupedHistory };
}
