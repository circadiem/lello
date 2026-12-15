// Detect a raw ISBN (10 or 13 digits, possibly hyphen/space separated,
// ISBN-10 may end in 'X'). If so, use Google Books' exact isbn: match
// instead of a fuzzy title search — this is what makes scanning reliable.
export function toGoogleQuery(raw: string): string {
  const q = raw.trim();
  const compact = q.replace(/[-\s]/g, '');
  const isIsbn13 = /^\d{13}$/.test(compact);
  const isIsbn10 = /^\d{9}[\dXx]$/.test(compact);
  if (isIsbn13 || isIsbn10) return `isbn:${compact}`;
  // Allow the client to pass an explicit "isbn:..." through untouched.
  if (/^isbn:/i.test(q)) return q;
  return q;
}
