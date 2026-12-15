import { describe, expect, it } from 'vitest';
import { booksLabel, countLabel } from '@/lib/plurals';

describe('booksLabel', () => {
  it('uses the singular only for one', () => {
    expect(booksLabel(0)).toBe('0 books');
    expect(booksLabel(1)).toBe('1 book');
    expect(booksLabel(2)).toBe('2 books');
  });
});

describe('countLabel', () => {
  it('pluralizes a custom noun', () => {
    expect(countLabel(1, 'read')).toBe('1 read');
    expect(countLabel(4, 'read')).toBe('4 reads');
  });
});
