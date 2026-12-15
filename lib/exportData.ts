// Plain-text copies of the library and the reading log.
// The delete flow offers these before anything is removed.

export interface ExportBook {
  title: string;
  author: string;
  ownership_status?: string | null;
  in_wishlist?: boolean;
  isbn?: string | null;
  shelves?: string[] | null;
  memo?: string | null;
  rating?: number | null;
  due_date?: string | null;
  occasion?: string | null;
}

export interface ExportLog {
  book_title: string;
  book_author: string;
  reader_name: string;
  timestamp?: string | null;
  started_at?: string | null;
  read_mode?: string | null;
  notes?: string | null;
  quote?: string | null;
}

export interface ExportFile {
  exportedAt: string;
  books: ExportBook[];
  logs: ExportLog[];
}

const BOOK_COLUMNS = [
  'title',
  'author',
  'ownership_status',
  'in_wishlist',
  'isbn',
  'shelves',
  'memo',
  'rating',
  'due_date',
  'occasion',
] as const;

const LOG_COLUMNS = [
  'book_title',
  'book_author',
  'reader_name',
  'timestamp',
  'started_at',
  'read_mode',
  'notes',
  'quote',
] as const;

export function csvCell(value: string | number | boolean | null | undefined): string {
  if (value == null) return '';
  const text = String(value);
  if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

function bookRow(book: ExportBook): string {
  return [
    book.title,
    book.author,
    book.ownership_status ?? '',
    book.in_wishlist ? 'true' : 'false',
    book.isbn ?? '',
    (book.shelves ?? []).join('; '),
    book.memo ?? '',
    book.rating ?? '',
    book.due_date ?? '',
    book.occasion ?? '',
  ].map(csvCell).join(',');
}

function logRow(log: ExportLog): string {
  return [
    log.book_title,
    log.book_author,
    log.reader_name,
    log.timestamp ?? '',
    log.started_at ?? '',
    log.read_mode ?? '',
    log.notes ?? '',
    log.quote ?? '',
  ].map(csvCell).join(',');
}

export function booksToCsv(books: ExportBook[]): string {
  return [BOOK_COLUMNS.join(','), ...books.map(bookRow)].join('\n');
}

export function logsToCsv(logs: ExportLog[]): string {
  return [LOG_COLUMNS.join(','), ...logs.map(logRow)].join('\n');
}

export function exportJson(books: ExportBook[], logs: ExportLog[], exportedAt: string): string {
  const file: ExportFile = {
    exportedAt,
    books: books.map((book) => ({
      title: book.title,
      author: book.author,
      ownership_status: book.ownership_status ?? null,
      in_wishlist: Boolean(book.in_wishlist),
      isbn: book.isbn ?? null,
      shelves: book.shelves ?? [],
      memo: book.memo ?? null,
      rating: book.rating ?? null,
      due_date: book.due_date ?? null,
      occasion: book.occasion ?? null,
    })),
    logs: logs.map((log) => ({
      book_title: log.book_title,
      book_author: log.book_author,
      reader_name: log.reader_name,
      timestamp: log.timestamp ?? null,
      started_at: log.started_at ?? null,
      read_mode: log.read_mode ?? null,
      notes: log.notes ?? null,
      quote: log.quote ?? null,
    })),
  };
  return JSON.stringify(file, null, 2);
}

export const DELETE_CONFIRMATION = 'DELETE';

export function canConfirmDelete(typed: string): boolean {
  return typed === DELETE_CONFIRMATION;
}
