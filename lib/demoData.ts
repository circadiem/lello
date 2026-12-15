import type { Adaptation, Book, ReadingLog } from '@/lib/types';

// Invented preview family for local review (`/?demo=1`). No network writes.
// Names, titles outside the starter catalog, and dates are fictional.

export const DEMO_USER_ID = 'demo-household';

export function isDemoRequest(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('demo') === '1';
}

export function demoWantsFirstRun(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('first') === '1';
}

export function demoWantsParent(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('as') === 'parent';
}

function atHour(daysAgo: number, hour = 19): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, 15, 0, 0);
  return d.toISOString();
}

function dateOnly(daysFromToday: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export interface DemoState {
  session: { user: { id: string; email: string } };
  readers: string[];
  goals: Record<string, { daily: number; weekly: number }>;
  avatars: Record<string, string>;
  library: Book[];
  logs: ReadingLog[];
  adaptations: Adaptation[];
}

export function buildDemoState(): DemoState {
  const readers = ['Rowan', 'Nell', 'Grown-ups'];
  const library: Book[] = [
    {
      id: 'demo-charlotte',
      user_id: DEMO_USER_ID,
      title: "Charlotte's Web",
      author: 'E. B. White',
      cover_url: null,
      ownership_status: 'owned',
      in_wishlist: false,
      rating: 5,
      memo: 'The chapter about friendship is the one we reread.',
      shelves: ['Bedtime'],
      created_at: atHour(40),
    },
    {
      id: 'demo-gruffalo',
      user_id: DEMO_USER_ID,
      title: 'The Gruffalo',
      author: 'Julia Donaldson',
      cover_url: null,
      ownership_status: 'owned',
      in_wishlist: false,
      rating: 4,
      memo: null,
      shelves: ['Bedtime'],
      created_at: atHour(30),
    },
    {
      id: 'demo-peter',
      user_id: DEMO_USER_ID,
      title: 'The Tale of Peter Rabbit',
      author: 'Beatrix Potter',
      cover_url: null,
      ownership_status: 'owned',
      in_wishlist: false,
      rating: 0,
      memo: null,
      shelves: [],
      created_at: atHour(12),
    },
    {
      id: 'demo-robot',
      user_id: DEMO_USER_ID,
      title: 'The Wild Robot',
      author: 'Peter Brown',
      cover_url: null,
      ownership_status: 'owned',
      in_wishlist: false,
      rating: 0,
      memo: null,
      shelves: ['Chapter books'],
      created_at: atHour(6),
    },
    {
      id: 'demo-stuart',
      user_id: DEMO_USER_ID,
      title: 'Stuart Little',
      author: 'E. B. White',
      cover_url: null,
      ownership_status: 'borrowed',
      in_wishlist: false,
      rating: 0,
      memo: null,
      shelves: [],
      due_date: dateOnly(2),
      created_at: atHour(4),
    },
    {
      id: 'demo-moss',
      user_id: DEMO_USER_ID,
      title: 'Moss and the Midnight Train',
      author: 'Ada Quinn',
      cover_url: null,
      ownership_status: 'owned',
      in_wishlist: false,
      rating: 3,
      memo: null,
      shelves: [],
      created_at: atHour(8),
    },
    {
      id: 'demo-matilda',
      user_id: DEMO_USER_ID,
      title: 'Matilda',
      author: 'Roald Dahl',
      cover_url: null,
      ownership_status: 'owned',
      in_wishlist: true,
      rating: 0,
      memo: null,
      shelves: [],
      occasion: 'Birthday',
      created_at: atHour(2),
    },
  ];

  const logs: ReadingLog[] = [
    {
      id: 'demo-log-1',
      user_id: DEMO_USER_ID,
      book_title: "Charlotte's Web",
      book_author: 'E. B. White',
      reader_name: 'Rowan',
      timestamp: atHour(0),
      read_mode: 'to_child',
      notes: 'Asked to keep the light on one more chapter.',
    },
    {
      id: 'demo-log-2',
      user_id: DEMO_USER_ID,
      book_title: 'The Gruffalo',
      book_author: 'Julia Donaldson',
      reader_name: 'Rowan',
      timestamp: atHour(1),
      read_mode: 'together',
    },
    {
      id: 'demo-log-3',
      user_id: DEMO_USER_ID,
      book_title: 'Moss and the Midnight Train',
      book_author: 'Ada Quinn',
      reader_name: 'Rowan',
      timestamp: atHour(2),
      read_mode: 'to_child',
      quote: 'The train was made of moonlight.',
      photo_url: 'demo-household/bedtime-note.jpg',
    },
    {
      id: 'demo-log-4',
      user_id: DEMO_USER_ID,
      book_title: "Charlotte's Web",
      book_author: 'E. B. White',
      reader_name: 'Nell',
      timestamp: atHour(1, 18),
      read_mode: 'to_child',
    },
    {
      id: 'demo-log-matilda',
      user_id: DEMO_USER_ID,
      book_title: 'Matilda',
      book_author: 'Roald Dahl',
      reader_name: 'Rowan',
      timestamp: atHour(1, 16),
      read_mode: 'to_child',
    },
    {
      id: 'demo-log-5',
      user_id: DEMO_USER_ID,
      book_title: 'The Wild Robot',
      book_author: 'Peter Brown',
      reader_name: 'Rowan',
      timestamp: null as unknown as string,
      started_at: atHour(4),
      read_mode: 'together',
    },
  ];

  const adaptations: Adaptation[] = [
    {
      id: 'demo-adapt-gruffalo',
      user_id: DEMO_USER_ID,
      book_title: 'The Gruffalo',
      book_author: 'Julia Donaldson',
      library_id: 'demo-gruffalo',
      title: 'The Gruffalo',
      media_type: 'short',
      release_year: 2009,
      status: 'watched',
      watched_at: atHour(1, 20),
      rating: 4,
      notes: null,
    },
  ];

  return {
    session: { user: { id: DEMO_USER_ID, email: 'demo@example.com' } },
    readers,
    goals: {
      Rowan: { daily: 2, weekly: 8 },
      Nell: { daily: 1, weekly: 5 },
    },
    avatars: { Rowan: '1.png', Nell: '3.png', 'Grown-ups': '5.png' },
    library,
    logs,
    adaptations,
  };
}
