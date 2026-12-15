import { describe, expect, it } from 'vitest';
import { toGoogleQuery } from '@/lib/googleQuery';

describe('toGoogleQuery', () => {
  it('converts compact and formatted ISBN-13 inputs to exact isbn queries', () => {
    expect(toGoogleQuery('9780064400558')).toBe('isbn:9780064400558');
    expect(toGoogleQuery('978-0-06-440055-8')).toBe('isbn:9780064400558');
    expect(toGoogleQuery(' 978 0 06 440055 8 ')).toBe('isbn:9780064400558');
  });

  it('converts ISBN-10 inputs including trailing X to exact isbn queries', () => {
    expect(toGoogleQuery('0064400557')).toBe('isbn:0064400557');
    expect(toGoogleQuery('0-439-42089-X')).toBe('isbn:043942089X');
    expect(toGoogleQuery('043942089x')).toBe('isbn:043942089x');
  });

  it('preserves explicit isbn: prefixes', () => {
    expect(toGoogleQuery('isbn:9780064400558')).toBe('isbn:9780064400558');
    expect(toGoogleQuery('ISBN:0064400557')).toBe('ISBN:0064400557');
  });

  it('leaves normal title and author queries trimmed and unmodified', () => {
    expect(toGoogleQuery('  Charlotte\'s Web  ')).toBe('Charlotte\'s Web');
    expect(toGoogleQuery('101 Dalmatians')).toBe('101 Dalmatians');
  });
});
