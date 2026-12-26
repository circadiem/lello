export type ReadMode = 'to_child' | 'together' | 'by_child';

export function parseReadMode(value: string | undefined): ReadMode {
  if (value === 'together' || value === 'by_child' || value === 'to_child') return value;
  return 'to_child';
}

/** Giant tap after Finish. Solo reads say "I read it"; every other mode is heard. */
export function finishBeatAction(readMode: string | undefined): 'I read it' | 'I heard it' {
  const mode = parseReadMode(readMode);
  switch (mode) {
    case 'by_child':
      return 'I read it';
    case 'to_child':
    case 'together':
      return 'I heard it';
    default: {
      const unexpected: never = mode;
      return unexpected;
    }
  }
}

/** One sentence in the child's name. The cover and the giant tap sit around it. */
export function finishBeatSentence(
  readerName: string,
  bookTitle: string,
  readMode?: string,
): string {
  const name = readerName.trim() || 'You';
  const title = bookTitle.trim() || 'this book';
  const mode = parseReadMode(readMode);
  switch (mode) {
    case 'by_child':
      return `${name} read ${title}.`;
    case 'together':
      return `${name} finished ${title} together.`;
    case 'to_child':
      return `${name} finished ${title}.`;
    default: {
      const unexpected: never = mode;
      return unexpected;
    }
  }
}
