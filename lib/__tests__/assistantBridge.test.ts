import { describe, expect, it } from 'vitest';
import {
  assistantTokenPrefix,
  buildReadingSnapshot,
  findLibraryDuplicate,
  hashAssistantToken,
  hashesEqual,
  isAssistantToken,
  libraryFieldsForStatus,
  parseAssistantBearer,
  parseBookLogBody,
  parseReadingQuery,
} from '@/lib/assistantBridge';
import {
  handleBridgeLogBook,
  handleBridgeReading,
  type AssistantBridgeRpc,
} from '@/lib/assistantBridgeHttp';

const TOKEN_A = `lello_asst_${'a'.repeat(64)}`;
const TOKEN_B = `lello_asst_${'b'.repeat(64)}`;
const TOKEN_REVOKED = `lello_asst_${'c'.repeat(64)}`;

const householdA = {
  readers: ['Rowan', 'Nell', 'Grown-ups'],
  library: [
    { title: "Charlotte's Web", author: 'E. B. White', in_wishlist: false },
    { title: 'The Wild Robot', author: 'Peter Brown', in_wishlist: false },
    { title: 'Matilda', author: 'Roald Dahl', in_wishlist: true },
  ],
  logs: [
    {
      book_title: 'The Wild Robot',
      book_author: 'Peter Brown',
      reader_name: 'Rowan',
      timestamp: null,
      started_at: '2026-12-11T19:00:00.000Z',
    },
    {
      book_title: "Charlotte's Web",
      book_author: 'E. B. White',
      reader_name: 'Rowan',
      timestamp: '2026-12-15T19:00:00.000Z',
      started_at: null,
    },
    {
      book_title: 'The Gruffalo',
      book_author: 'Julia Donaldson',
      reader_name: 'Nell',
      timestamp: '2026-12-10T19:00:00.000Z',
      started_at: null,
    },
  ],
  adaptations: [
    {
      book_title: "Charlotte's Web",
      title: "Charlotte's Web",
      media_type: 'film',
      status: 'want',
      watched_at: null,
    },
    {
      book_title: 'The Gruffalo',
      title: 'The Gruffalo',
      media_type: 'short',
      status: 'watched',
      watched_at: '2026-12-14T20:00:00.000Z',
    },
  ],
};

const householdB = {
  readers: ['Pip', 'Grown-ups'],
  library: [{ title: 'Secret Garden Notes', author: 'Hidden', in_wishlist: false }],
  logs: [
    {
      book_title: 'Secret Garden Notes',
      book_author: 'Hidden',
      reader_name: 'Pip',
      timestamp: '2026-12-16T19:00:00.000Z',
      started_at: null,
    },
  ],
  adaptations: [],
};

function memoryRpc(): AssistantBridgeRpc {
  const booksByHousehold = new Map<string, Array<{
    id: string;
    title: string;
    author: string;
    ownership_status: 'owned' | 'borrowed';
    in_wishlist: boolean;
    memo: string | null;
  }>>([
    ['house-a', householdA.library.map((book, index) => ({
      id: `a-${index}`,
      title: book.title,
      author: book.author,
      ownership_status: 'owned',
      in_wishlist: book.in_wishlist,
      memo: null,
    }))],
    ['house-b', householdB.library.map((book, index) => ({
      id: `b-${index}`,
      title: book.title,
      author: book.author,
      ownership_status: 'owned',
      in_wishlist: false,
      memo: null,
    }))],
  ]);

  const householdFor = (token: string): 'house-a' | 'house-b' | null => {
    if (token === TOKEN_A) return 'house-a';
    if (token === TOKEN_B) return 'house-b';
    return null;
  };

  return {
    async reading(token, query) {
      if (token === TOKEN_REVOKED || !householdFor(token)) {
        return { ok: false, status: 401, error: 'unauthorized' };
      }
      const household = householdFor(token) === 'house-a' ? householdA : householdB;
      return {
        ok: true,
        data: buildReadingSnapshot({
          ...household,
          since: query.since,
          limit: query.limit,
        }),
      };
    },
    async logBook(token, body) {
      const householdId = householdFor(token);
      if (!householdId || token === TOKEN_REVOKED) {
        return { ok: false, status: 401, error: 'unauthorized' };
      }
      const library = booksByHousehold.get(householdId) ?? [];
      const existing = findLibraryDuplicate(library, body.title);
      if (existing) return { ok: true, data: { created: false, book: existing } };
      const fields = libraryFieldsForStatus(body.status);
      const book = {
        id: `${householdId}-${library.length + 1}`,
        title: body.title,
        author: body.author,
        ownership_status: fields.ownership_status,
        in_wishlist: fields.in_wishlist,
        memo: body.notes,
      };
      library.push(book);
      booksByHousehold.set(householdId, library);
      return { ok: true, data: { created: true, book } };
    },
  };
}

describe('assistant token hashing', () => {
  it('hashes deterministically and never stores the raw token shape', async () => {
    const first = await hashAssistantToken(TOKEN_A);
    const second = await hashAssistantToken(TOKEN_A);
    expect(first).toBe(second);
    expect(first).toMatch(/^[0-9a-f]{64}$/);
    expect(first).not.toBe(TOKEN_A);
    expect(hashesEqual(first, second)).toBe(true);
    expect(hashesEqual(first, await hashAssistantToken(TOKEN_B))).toBe(false);
  });

  it('accepts only the Assistant Bridge bearer shape', () => {
    expect(isAssistantToken(TOKEN_A)).toBe(true);
    expect(parseAssistantBearer(`Bearer ${TOKEN_A}`)).toBe(TOKEN_A);
    expect(parseAssistantBearer(`bearer ${TOKEN_A}`)).toBe(TOKEN_A);
    expect(parseAssistantBearer(null)).toBeNull();
    expect(parseAssistantBearer('Bearer not-a-token')).toBeNull();
    expect(parseAssistantBearer('Bearer session-jwt')).toBeNull();
    expect(assistantTokenPrefix(TOKEN_A)).toBe('lello_asst_aaaaaaaa');
  });
});

describe('bridge request validation', () => {
  it('parses since and limit and rejects bad filters', () => {
    expect(parseReadingQuery(new URL('https://lello.test/api/bridge/reading'))).toEqual({
      since: null,
      limit: 20,
    });
    const parsed = parseReadingQuery(new URL('https://lello.test/api/bridge/reading?since=2026-12-01&limit=5'));
    expect(parsed).toMatchObject({ limit: 5 });
    if ('error' in parsed) throw new Error('expected a valid query');
    expect(parsed.since).toBe(new Date('2026-12-01').toISOString());
    expect(parseReadingQuery(new URL('https://lello.test/api/bridge/reading?limit=0'))).toEqual({
      error: 'limit must be between 1 and 50',
    });
    expect(parseReadingQuery(new URL('https://lello.test/api/bridge/reading?since=nope'))).toEqual({
      error: 'since must be an ISO date or timestamp',
    });
  });

  it('requires a title and rejects oversized or unknown fields by type', () => {
    expect(parseBookLogBody({ title: '  The Hobbit  ', author: 'Tolkien' })).toMatchObject({
      title: 'The Hobbit',
      author: 'Tolkien',
      status: 'owned',
    });
    expect(parseBookLogBody({})).toEqual({ error: 'title is required' });
    expect(parseBookLogBody({ title: 'x', status: 'movie' })).toEqual({
      error: 'status must be owned, borrowed, wishlist, reading, or finished',
    });
  });
});

describe('reading snapshot', () => {
  it('returns current reads, recent finishes, watch items, and theme summary lines', () => {
    const snapshot = buildReadingSnapshot({
      ...householdA,
      since: null,
      limit: 20,
    });
    expect(snapshot.currently_reading.map((item) => item.title)).toEqual(['The Wild Robot']);
    expect(snapshot.recently_finished.map((item) => item.title)).toEqual([
      "Charlotte's Web",
      'The Gruffalo',
    ]);
    expect(snapshot.watch.queued[0]?.book_title).toBe("Charlotte's Web");
    expect(snapshot.watch.watched[0]?.book_title).toBe('The Gruffalo');
    expect(snapshot.summary.currently_reading).toBe('Currently reading The Wild Robot.');
    expect(snapshot.summary.theme_titles).toEqual([
      'The Wild Robot',
      "Charlotte's Web",
      'The Gruffalo',
    ]);
  });

  it('applies the since filter to finished books', () => {
    const snapshot = buildReadingSnapshot({
      ...householdA,
      since: '2026-12-12T00:00:00.000Z',
      limit: 20,
    });
    expect(snapshot.recently_finished.map((item) => item.title)).toEqual(["Charlotte's Web"]);
  });
});

describe('bridge HTTP handlers', () => {
  it('rejects missing, malformed, unknown, and revoked tokens with 401', async () => {
    const rpc = memoryRpc();
    const missing = await handleBridgeReading(new Request('https://lello.test/api/bridge/reading'), rpc);
    const malformed = await handleBridgeReading(
      new Request('https://lello.test/api/bridge/reading', { headers: { Authorization: 'Bearer nope' } }),
      rpc,
    );
    const unknown = await handleBridgeReading(
      new Request('https://lello.test/api/bridge/reading', {
        headers: { Authorization: `Bearer lello_asst_${'d'.repeat(64)}` },
      }),
      rpc,
    );
    const revoked = await handleBridgeReading(
      new Request('https://lello.test/api/bridge/reading', {
        headers: { Authorization: `Bearer ${TOKEN_REVOKED}` },
      }),
      rpc,
    );
    const revokedLog = await handleBridgeLogBook(
      new Request('https://lello.test/api/bridge/books', {
        method: 'POST',
        headers: { Authorization: `Bearer ${TOKEN_REVOKED}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'The Hobbit' }),
      }),
      rpc,
    );
    expect(missing.status).toBe(401);
    expect(malformed.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(revoked.status).toBe(401);
    expect(revokedLog.status).toBe(401);
  });

  it('scopes the reading payload to the token household', async () => {
    const rpc = memoryRpc();
    const response = await handleBridgeReading(
      new Request('https://lello.test/api/bridge/reading', {
        headers: { Authorization: `Bearer ${TOKEN_A}` },
      }),
      rpc,
    );
    expect(response.status).toBe(200);
    const body = await response.json() as { readers: string[]; recently_finished: Array<{ title: string }> };
    expect(body.readers).toEqual(['Rowan', 'Nell', 'Grown-ups']);
    expect(body.recently_finished.map((item) => item.title)).not.toContain('Secret Garden Notes');

    const other = await handleBridgeReading(
      new Request('https://lello.test/api/bridge/reading', {
        headers: { Authorization: `Bearer ${TOKEN_B}` },
      }),
      rpc,
    );
    const otherBody = await other.json() as { readers: string[]; recently_finished: Array<{ title: string }> };
    expect(otherBody.readers).toEqual(['Pip', 'Grown-ups']);
    expect(otherBody.recently_finished.map((item) => item.title)).toEqual(['Secret Garden Notes']);
  });

  it('logs a book once and returns the existing row on a duplicate title', async () => {
    const rpc = memoryRpc();
    const headers = { Authorization: `Bearer ${TOKEN_A}`, 'Content-Type': 'application/json' };
    const first = await handleBridgeLogBook(
      new Request('https://lello.test/api/bridge/books', {
        method: 'POST',
        headers,
        body: JSON.stringify({ title: 'The Hobbit', author: 'J. R. R. Tolkien', notes: 'Named at supper.' }),
      }),
      rpc,
    );
    expect(first.status).toBe(201);
    const created = await first.json() as { created: boolean; book: { id: string; title: string } };
    expect(created.created).toBe(true);
    expect(created.book.title).toBe('The Hobbit');

    const second = await handleBridgeLogBook(
      new Request('https://lello.test/api/bridge/books', {
        method: 'POST',
        headers,
        body: JSON.stringify({ title: 'the hobbit' }),
      }),
      rpc,
    );
    expect(second.status).toBe(200);
    const again = await second.json() as { created: boolean; book: { id: string } };
    expect(again.created).toBe(false);
    expect(again.book.id).toBe(created.book.id);

    const otherHousehold = await handleBridgeLogBook(
      new Request('https://lello.test/api/bridge/books', {
        method: 'POST',
        headers: { Authorization: `Bearer ${TOKEN_B}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'The Hobbit' }),
      }),
      rpc,
    );
    const otherCreated = await otherHousehold.json() as { created: boolean };
    expect(otherHousehold.status).toBe(201);
    expect(otherCreated.created).toBe(true);
  });
});
