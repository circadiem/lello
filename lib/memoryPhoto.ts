// Memory photos are stored in the private `memories` bucket.
// `reading_logs.photo_url` may be a storage path (`{userId}/{file}`)
// or a legacy public URL from before migration 08. Rendering always
// turns that into a signed URL. This module is the pure half of that.

export const MEMORY_SIGN_SECONDS = 10 * 60;
export const MEMORY_REFRESH_MS = 8 * 60 * 1000;

const STORAGE_MARKS = [
  '/storage/v1/object/public/memories/',
  '/storage/v1/object/sign/memories/',
  '/storage/v1/object/authenticated/memories/',
];

/** Object path inside the memories bucket, or null when this is not one. */
export function memoryObjectPath(stored: string | null | undefined): string | null {
  if (!stored) return null;
  const trimmed = stored.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('data:') || trimmed.startsWith('blob:')) return null;

  for (const mark of STORAGE_MARKS) {
    const index = trimmed.indexOf(mark);
    if (index === -1) continue;
    const rest = trimmed.slice(index + mark.length).split('?')[0];
    if (!rest) return null;
    try {
      return decodeURIComponent(rest);
    } catch {
      return rest;
    }
  }

  if (/^https?:/i.test(trimmed) || trimmed.startsWith('/')) return null;
  return trimmed.replace(/^\/+/, '');
}

/** Local preview src (a file the parent just picked, or a site asset). */
export function directImageSrc(stored: string | null | undefined): string | null {
  if (!stored) return null;
  if (memoryObjectPath(stored)) return null;
  if (stored.startsWith('/') || stored.startsWith('data:') || stored.startsWith('blob:')) return stored;
  return null;
}

const DEMO_PREFIX = 'demo-household/';

/**
 * Demo mode has no Supabase project. A demo storage path signs to the
 * bundled illustration with a token query, the same shape the screen
 * walk looks for. Real accounts use createSignedUrl instead.
 */
export function demoSignedMemoryUrl(path: string): string | null {
  if (!path.startsWith(DEMO_PREFIX)) return null;
  return `/demo-memory.svg?token=demo`;
}
