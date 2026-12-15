/** "1 book" / "2 books". Zero uses the plural. */
export function booksLabel(count: number): string {
  return `${count} ${count === 1 ? 'book' : 'books'}`;
}

/** "1 read" / "3 reads". Pass the irregular plural when it is not singular + s. */
export function countLabel(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}
