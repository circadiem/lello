import { describe, expect, it } from 'vitest';
import { finishBeatAction, finishBeatSentence, parseReadMode } from '@/lib/finishBeat';

describe('parseReadMode', () => {
  it('keeps the three known modes and falls back to read-to', () => {
    expect(parseReadMode('to_child')).toBe('to_child');
    expect(parseReadMode('together')).toBe('together');
    expect(parseReadMode('by_child')).toBe('by_child');
    expect(parseReadMode(undefined)).toBe('to_child');
    expect(parseReadMode('solo')).toBe('to_child');
  });
});

describe('finishBeatAction', () => {
  it('asks a solo reader to claim the book, and everyone else to say they heard it', () => {
    expect(finishBeatAction('by_child')).toBe('I read it');
    expect(finishBeatAction('to_child')).toBe('I heard it');
    expect(finishBeatAction('together')).toBe('I heard it');
    expect(finishBeatAction(undefined)).toBe('I heard it');
  });
});

describe('finishBeatSentence', () => {
  it('puts the child in the sentence and names the book', () => {
    expect(finishBeatSentence('Rowan', 'The Wild Robot', 'to_child')).toBe(
      'Rowan finished The Wild Robot.',
    );
    expect(finishBeatSentence('Rowan', 'The Wild Robot', 'together')).toBe(
      'Rowan finished The Wild Robot together.',
    );
    expect(finishBeatSentence('Nell', 'The Wild Robot', 'by_child')).toBe(
      'Nell read The Wild Robot.',
    );
  });

  it('does not invent a family name when the reader is blank', () => {
    expect(finishBeatSentence('  ', 'Matilda')).toBe('You finished Matilda.');
  });
});
