import { describe, expect, it } from 'vitest';
import { booksToCsv, canConfirmDelete, exportJson, logsToCsv } from '@/lib/exportData';

const books = [
  {
    title: 'Moss, and the "Midnight" Train',
    author: 'Ada Quinn',
    ownership_status: 'owned',
    in_wishlist: false,
    isbn: null,
    shelves: ['Bedtime', 'Chapter books'],
    memo: 'Line one\nLine two',
    rating: 3,
    due_date: null,
    occasion: null,
  },
];

const logs = [
  {
    book_title: 'The Gruffalo',
    book_author: 'Julia Donaldson',
    reader_name: 'Rowan',
    timestamp: '2026-01-02T19:00:00.000Z',
    read_mode: 'together',
    notes: null,
    quote: 'He has terrible tusks',
  },
];

describe('export formatting', () => {
  it('quotes csv cells that contain commas, quotes, or newlines', () => {
    const csv = booksToCsv(books);
    expect(csv.split('\n')[0]).toBe('title,author,ownership_status,in_wishlist,isbn,shelves,memo,rating,due_date,occasion');
    expect(csv).toContain('"Moss, and the ""Midnight"" Train"');
    expect(csv).toContain('"Line one\nLine two"');
    expect(csv).toContain('Bedtime; Chapter books');
  });

  it('writes one reading-log row per entry', () => {
    const csv = logsToCsv(logs);
    expect(csv).toContain('book_title,book_author,reader_name');
    expect(csv).toContain('The Gruffalo,Julia Donaldson,Rowan,2026-01-02T19:00:00.000Z,,together,,He has terrible tusks');
  });

  it('puts books and logs in one json document', () => {
    const parsed = JSON.parse(exportJson(books, logs, '2026-12-15T00:00:00.000Z')) as {
      exportedAt: string;
      books: { title: string; shelves: string[] }[];
      logs: { reader_name: string }[];
    };
    expect(parsed.exportedAt).toBe('2026-12-15T00:00:00.000Z');
    expect(parsed.books).toHaveLength(1);
    expect(parsed.books[0].title).toBe('Moss, and the "Midnight" Train');
    expect(parsed.books[0].shelves).toEqual(['Bedtime', 'Chapter books']);
    expect(parsed.logs[0].reader_name).toBe('Rowan');
  });
});

describe('canConfirmDelete', () => {
  it('accepts only the exact word', () => {
    expect(canConfirmDelete('DELETE')).toBe(true);
    expect(canConfirmDelete('delete')).toBe(false);
    expect(canConfirmDelete('DELETE ')).toBe(false);
  });
});
