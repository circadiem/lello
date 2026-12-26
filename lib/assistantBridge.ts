// Assistant Bridge: token format, hashing, request validation, and the
// reading snapshot shape used by GET /api/bridge/reading.
//
// Tokens are high-entropy household secrets. The database stores only a
// SHA-256 hex digest. The plaintext is shown once at creation.

import type { Book } from '@/lib/types';

export const ASSISTANT_TOKEN_PREFIX = 'lello_asst_';
export const ASSISTANT_TOKEN_PATTERN = /^lello_asst_[0-9a-f]{64}$/;
export const ASSISTANT_TOKEN_ACTIVE_LIMIT = 5;

export const BRIDGE_DEFAULT_LIMIT = 20;
export const BRIDGE_MAX_LIMIT = 50;
export const BRIDGE_TITLE_MAX = 200;
export const BRIDGE_AUTHOR_MAX = 200;
export const BRIDGE_NOTES_MAX = 500;

export type BridgeBookStatus = 'owned' | 'borrowed' | 'wishlist' | 'reading' | 'finished';

export interface BridgeCurrentlyReading {
  title: string;
  author: string;
  reader_name: string;
  started_at: string | null;
}

export interface BridgeFinishedBook {
  title: string;
  author: string;
  reader_name: string;
  finished_at: string;
}

export interface BridgeWatchItem {
  book_title: string;
  title: string;
  media_type: string;
  status: string;
  watched_at: string | null;
}

export interface BridgeReadingSnapshot {
  readers: string[];
  currently_reading: BridgeCurrentlyReading[];
  recently_finished: BridgeFinishedBook[];
  watch: {
    queued: BridgeWatchItem[];
    watched: BridgeWatchItem[];
  };
  summary: {
    currently_reading: string;
    recently_finished: string;
    watch: string;
    theme_titles: string[];
  };
}

export interface BridgeBookRecord {
  id: string;
  title: string;
  author: string;
  ownership_status: 'owned' | 'borrowed';
  in_wishlist: boolean;
  memo: string | null;
}

export interface BridgeLogResult {
  created: boolean;
  book: BridgeBookRecord;
}

export interface ParsedBookLog {
  title: string;
  author: string;
  notes: string | null;
  date: string | null;
  status: BridgeBookStatus;
}

export interface ReadingQuery {
  since: string | null;
  limit: number;
}

const BOOK_STATUSES: readonly BridgeBookStatus[] = [
  'owned',
  'borrowed',
  'wishlist',
  'reading',
  'finished',
];

export function isAssistantToken(value: string): boolean {
  return ASSISTANT_TOKEN_PATTERN.test(value);
}

export function assistantTokenPrefix(token: string): string {
  return token.slice(0, ASSISTANT_TOKEN_PREFIX.length + 8);
}

export function parseAssistantBearer(header: string | null): string | null {
  if (!header) return null;
  const match = header.match(/^Bearer\s+(\S+)\s*$/i);
  if (!match) return null;
  const token = match[1];
  return isAssistantToken(token) ? token : null;
}

export async function hashAssistantToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

export function hashesEqual(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  let mismatch = 0;
  for (let i = 0; i < left.length; i += 1) {
    mismatch |= left.charCodeAt(i) ^ right.charCodeAt(i);
  }
  return mismatch === 0;
}

export function normalizeBookTitle(title: string): string {
  return title.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function titlesMatch(left: string, right: string): boolean {
  return normalizeBookTitle(left) === normalizeBookTitle(right);
}

function clampLimit(raw: string | null): number | { error: string } {
  if (raw == null || raw === '') return BRIDGE_DEFAULT_LIMIT;
  if (!/^\d+$/.test(raw)) return { error: 'limit must be a positive integer' };
  const value = Number(raw);
  if (value < 1 || value > BRIDGE_MAX_LIMIT) {
    return { error: `limit must be between 1 and ${BRIDGE_MAX_LIMIT}` };
  }
  return value;
}

function parseSince(raw: string | null): string | null | { error: string } {
  if (raw == null || raw === '') return null;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return { error: 'since must be an ISO date or timestamp' };
  return parsed.toISOString();
}

export function parseReadingQuery(url: URL): ReadingQuery | { error: string } {
  const since = parseSince(url.searchParams.get('since'));
  if (since && typeof since === 'object') return since;
  const limit = clampLimit(url.searchParams.get('limit'));
  if (typeof limit === 'object') return limit;
  return { since, limit };
}

function asTrimmedString(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  return value.trim();
}

function isBookStatus(value: string): value is BridgeBookStatus {
  return (BOOK_STATUSES as readonly string[]).includes(value);
}

export function parseBookLogBody(body: unknown): ParsedBookLog | { error: string } {
  if (body == null || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'JSON object required' };
  }
  const record = body as Record<string, unknown>;
  const title = asTrimmedString(record.title);
  if (!title) return { error: 'title is required' };
  if (title.length > BRIDGE_TITLE_MAX) return { error: `title must be at most ${BRIDGE_TITLE_MAX} characters` };

  let author = '';
  if (record.author != null) {
    const parsedAuthor = asTrimmedString(record.author);
    if (parsedAuthor == null) return { error: 'author must be a string' };
    if (parsedAuthor.length > BRIDGE_AUTHOR_MAX) {
      return { error: `author must be at most ${BRIDGE_AUTHOR_MAX} characters` };
    }
    author = parsedAuthor;
  }

  let notes: string | null = null;
  if (record.notes != null) {
    const parsedNotes = asTrimmedString(record.notes);
    if (parsedNotes == null) return { error: 'notes must be a string' };
    if (parsedNotes.length > BRIDGE_NOTES_MAX) {
      return { error: `notes must be at most ${BRIDGE_NOTES_MAX} characters` };
    }
    notes = parsedNotes || null;
  }

  let date: string | null = null;
  if (record.date != null) {
    const parsedDate = asTrimmedString(record.date);
    if (!parsedDate) return { error: 'date must be an ISO date or timestamp' };
    const instant = new Date(parsedDate);
    if (Number.isNaN(instant.getTime())) return { error: 'date must be an ISO date or timestamp' };
    date = instant.toISOString();
  }

  let status: BridgeBookStatus = 'owned';
  if (record.status != null) {
    const parsedStatus = asTrimmedString(record.status);
    if (!parsedStatus || !isBookStatus(parsedStatus)) {
      return { error: 'status must be owned, borrowed, wishlist, reading, or finished' };
    }
    status = parsedStatus;
  }

  return { title, author, notes, date, status };
}

export function libraryFieldsForStatus(status: BridgeBookStatus): {
  ownership_status: 'owned' | 'borrowed';
  in_wishlist: boolean;
} {
  switch (status) {
    case 'borrowed':
      return { ownership_status: 'borrowed', in_wishlist: false };
    case 'wishlist':
      return { ownership_status: 'owned', in_wishlist: true };
    case 'owned':
    case 'reading':
    case 'finished':
      return { ownership_status: 'owned', in_wishlist: false };
    default: {
      const unexpected: never = status;
      return unexpected;
    }
  }
}

function authorOf(book: { author?: string | null }, fallback = ''): string {
  return (book.author || fallback).trim();
}

function afterSince(iso: string | null | undefined, since: string | null): boolean {
  if (!since) return true;
  if (!iso) return false;
  return new Date(iso).getTime() >= new Date(since).getTime();
}

function uniqueTitles(titles: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const title of titles) {
    const key = normalizeBookTitle(title);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(title);
  }
  return out;
}

function listPhrase(titles: string[], empty: string): string {
  if (titles.length === 0) return empty;
  if (titles.length === 1) return titles[0];
  if (titles.length === 2) return `${titles[0]} and ${titles[1]}`;
  return `${titles.slice(0, -1).join(', ')}, and ${titles[titles.length - 1]}`;
}

export function buildReadingSnapshot(input: {
  readers: string[];
  library: Array<Pick<Book, 'title' | 'author' | 'in_wishlist'>>;
  logs: Array<{
    book_title: string;
    book_author?: string | null;
    reader_name: string;
    timestamp?: string | null;
    started_at?: string | null;
  }>;
  adaptations: Array<{
    book_title: string;
    title: string;
    media_type: string;
    status: string;
    watched_at?: string | null;
  }>;
  since: string | null;
  limit: number;
}): BridgeReadingSnapshot {
  const libraryByTitle = new Map(
    input.library.map((book) => [normalizeBookTitle(book.title), book] as const),
  );

  const currently_reading = input.logs
    .filter((log) => log.started_at && !log.timestamp)
    .sort((a, b) => new Date(b.started_at || 0).getTime() - new Date(a.started_at || 0).getTime())
    .slice(0, input.limit)
    .map((log) => {
      const book = libraryByTitle.get(normalizeBookTitle(log.book_title));
      return {
        title: log.book_title,
        author: authorOf({ author: book?.author || log.book_author }),
        reader_name: log.reader_name,
        started_at: log.started_at ?? null,
      };
    });

  const recently_finished = input.logs
    .filter((log) => Boolean(log.timestamp) && afterSince(log.timestamp, input.since))
    .sort((a, b) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime())
    .slice(0, input.limit)
    .map((log) => {
      const book = libraryByTitle.get(normalizeBookTitle(log.book_title));
      return {
        title: log.book_title,
        author: authorOf({ author: book?.author || log.book_author }),
        reader_name: log.reader_name,
        finished_at: log.timestamp as string,
      };
    });

  const watchItems = input.adaptations
    .filter((item) => item.status === 'want' || item.status === 'watched')
    .filter((item) => item.status !== 'watched' || afterSince(item.watched_at, input.since))
    .map((item) => ({
      book_title: item.book_title,
      title: item.title,
      media_type: item.media_type,
      status: item.status,
      watched_at: item.watched_at ?? null,
    }));

  const queued = watchItems.filter((item) => item.status === 'want').slice(0, input.limit);
  const watched = watchItems
    .filter((item) => item.status === 'watched')
    .sort((a, b) => new Date(b.watched_at || 0).getTime() - new Date(a.watched_at || 0).getTime())
    .slice(0, input.limit);

  const readingTitles = uniqueTitles(currently_reading.map((item) => item.title));
  const finishedTitles = uniqueTitles(recently_finished.map((item) => item.title));
  const queuedTitles = uniqueTitles(queued.map((item) => item.book_title));
  const theme_titles = uniqueTitles([...readingTitles, ...finishedTitles, ...queuedTitles]);

  return {
    readers: input.readers.filter((name) => name.trim().length > 0),
    currently_reading,
    recently_finished,
    watch: { queued, watched },
    summary: {
      currently_reading: readingTitles.length
        ? `Currently reading ${listPhrase(readingTitles, '')}.`
        : 'No chapter book is in progress.',
      recently_finished: finishedTitles.length
        ? `Recently finished ${listPhrase(finishedTitles, '')}.`
        : 'No recently finished books in this window.',
      watch: queuedTitles.length
        ? `Queued to watch ${listPhrase(queuedTitles, '')}.`
        : 'Nothing is queued to watch.',
      theme_titles,
    },
  };
}

export function findLibraryDuplicate<T extends { title: string }>(
  library: T[],
  title: string,
): T | undefined {
  return library.find((book) => titlesMatch(book.title, title));
}

export function toBridgeBookRecord(book: {
  id: string;
  title: string;
  author?: string | null;
  ownership_status?: string | null;
  in_wishlist?: boolean | null;
  memo?: string | null;
}): BridgeBookRecord {
  return {
    id: book.id,
    title: book.title,
    author: book.author || '',
    ownership_status: book.ownership_status === 'borrowed' ? 'borrowed' : 'owned',
    in_wishlist: Boolean(book.in_wishlist),
    memo: book.memo ?? null,
  };
}
