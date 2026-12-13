import { describe, expect, it } from 'vitest';
import {
  ENCOURAGEMENT_MESSAGES,
  QUIZ_TEMPLATE_PACKS,
  getDefaultQuizQuestions,
  getEncouragementMessage,
} from '@/lib/quizTemplates';

describe('lib/quizTemplates', () => {
  it('provides story chat and book-vs-screen templates', () => {
    expect(QUIZ_TEMPLATE_PACKS.length).toBeGreaterThanOrEqual(2);
    const bookOnly = getDefaultQuizQuestions(false);
    const withAdaptation = getDefaultQuizQuestions(true);

    expect(bookOnly.length).toBeGreaterThan(0);
    expect(withAdaptation.length).toBeGreaterThan(0);
    expect(bookOnly[0].prompt).not.toBe(withAdaptation[0].prompt);
  });

  it('returns fresh clones so callers can edit questions safely', () => {
    const first = getDefaultQuizQuestions(false);
    const second = getDefaultQuizQuestions(false);
    first[0].prompt = 'Edited prompt';
    expect(second[0].prompt).not.toBe('Edited prompt');
  });

  it('always returns a non-empty encouragement message', () => {
    for (const seed of [-5, 0, 1, 7, 42]) {
      const msg = getEncouragementMessage(seed);
      expect(ENCOURAGEMENT_MESSAGES).toContain(msg);
    }
  });
});
