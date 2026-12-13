import type { QuizQuestion } from '@/lib/types';

export interface QuizTemplatePack {
  id: string;
  label: string;
  description: string;
  requiresAdaptation?: boolean;
  questions: QuizQuestion[];
}

export const QUIZ_TEMPLATE_PACKS: QuizTemplatePack[] = [
  {
    id: 'story-chat',
    label: 'Story Chat',
    description: 'Warm, open-ended questions after finishing a book together.',
    questions: [
      { prompt: 'Who was your favorite character, and why?' },
      { prompt: 'What happened at the end of the story?' },
      { prompt: 'What was the funniest or most exciting part?' },
      {
        prompt: 'Would you want to visit the world of this book?',
        choices: ['Yes, right away!', 'Maybe for a day', 'I prefer watching from home'],
      },
    ],
  },
  {
    id: 'book-vs-screen',
    label: 'Book vs. Screen',
    description: 'Compare the book with the movie, show, or short you watched.',
    requiresAdaptation: true,
    questions: [
      { prompt: 'How was the movie or show different from the book?' },
      { prompt: 'Did the characters look the way you pictured them?' },
      { prompt: 'Which scene did you like seeing on screen the most?' },
      {
        prompt: 'Which did you like more this time?',
        choices: ['The book', 'The screen version', 'Both equally!'],
      },
    ],
  },
  {
    id: 'quick-three',
    label: 'Quick 3-Question Check-In',
    description: 'Short bedtime-friendly recap.',
    questions: [
      { prompt: 'Who was the story mostly about?' },
      { prompt: 'What big problem did they have to solve?' },
      { prompt: 'If you could add one new scene, what would happen?' },
    ],
  },
];

export const ENCOURAGEMENT_MESSAGES = [
  'Awesome story talk!',
  'What a thoughtful reader!',
  'You remembered so much!',
  'Great imagination and great listening!',
];

export function getEncouragementMessage(seed: number): string {
  const index = Math.abs(seed) % ENCOURAGEMENT_MESSAGES.length;
  return ENCOURAGEMENT_MESSAGES[index];
}

export function getDefaultQuizQuestions(hasAdaptation: boolean): QuizQuestion[] {
  const pack = hasAdaptation
    ? QUIZ_TEMPLATE_PACKS.find((p) => p.id === 'book-vs-screen')
    : QUIZ_TEMPLATE_PACKS.find((p) => p.id === 'story-chat');
  return (pack?.questions || QUIZ_TEMPLATE_PACKS[0].questions).map((q) => ({
    ...q,
    choices: q.choices ? [...q.choices] : undefined,
  }));
}
