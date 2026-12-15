import { describe, expect, it } from 'vitest';
import {
  MEMORY_SIGN_SECONDS,
  demoSignedMemoryUrl,
  directImageSrc,
  memoryObjectPath,
} from '@/lib/memoryPhoto';

const user = '11111111-1111-1111-1111-111111111111';
const file = `${user}/note.jpg`;

describe('memoryObjectPath', () => {
  it('keeps a stored storage path', () => {
    expect(memoryObjectPath(file)).toBe(file);
  });

  it('pulls the path out of a legacy public url', () => {
    const url = `https://example.supabase.co/storage/v1/object/public/memories/${file}`;
    expect(memoryObjectPath(url)).toBe(file);
  });

  it('strips the token from an existing signed url', () => {
    const url = `https://example.supabase.co/storage/v1/object/sign/memories/${file}?token=abc`;
    expect(memoryObjectPath(url)).toBe(file);
  });

  it('leaves local previews alone', () => {
    expect(memoryObjectPath('/avatars/1.png')).toBeNull();
    expect(memoryObjectPath('blob:http://localhost/1')).toBeNull();
    expect(directImageSrc('/avatars/1.png')).toBe('/avatars/1.png');
  });
});

describe('demoSignedMemoryUrl', () => {
  it('signs a demo path to the bundled illustration', () => {
    expect(demoSignedMemoryUrl('demo-household/bedtime-note.jpg')).toBe('/demo-memory.svg?token=demo');
    expect(demoSignedMemoryUrl(file)).toBeNull();
  });
});

describe('MEMORY_SIGN_SECONDS', () => {
  it('stays a short expiry', () => {
    expect(MEMORY_SIGN_SECONDS).toBeGreaterThanOrEqual(60);
    expect(MEMORY_SIGN_SECONDS).toBeLessThanOrEqual(15 * 60);
  });
});
