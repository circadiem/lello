'use client';

import React, { useState } from 'react';
import {
  X,
  Sparkles,
  Plus,
  Trash2,
  ChevronRight,
  ChevronLeft,
  Check,
  MessageCircleHeart,
} from 'lucide-react';
import type { Adaptation, QuizAnswerEntry, QuizQuestion } from '@/lib/types';
import {
  QUIZ_TEMPLATE_PACKS,
  getDefaultQuizQuestions,
  getEncouragementMessage,
} from '@/lib/quizTemplates';

export interface QuizSavePayload {
  bookTitle: string;
  readerName: string;
  adaptationId: string | null;
  readingLogId: string | null;
  questions: QuizQuestion[];
  answers: QuizAnswerEntry[];
}

interface QuizModalProps {
  bookTitle: string;
  readers: string[];
  activeReader: string;
  adaptations: Adaptation[];
  initialAdaptationId?: string | null;
  readingLogId?: string | null;
  onClose: () => void;
  onComplete: (payload: QuizSavePayload) => Promise<void> | void;
}

type QuizStage = 'setup' | 'play' | 'done';

export default function QuizModal({
  bookTitle,
  readers,
  activeReader,
  adaptations,
  initialAdaptationId = null,
  readingLogId = null,
  onClose,
  onComplete,
}: QuizModalProps) {
  const childReaders = readers.length > 1 ? readers.slice(0, -1) : readers;
  const defaultReader = childReaders.includes(activeReader)
    ? activeReader
    : childReaders[0] || activeReader || 'Reader';

  const [stage, setStage] = useState<QuizStage>('setup');
  const [readerName, setReaderName] = useState(defaultReader);
  const [selectedAdaptationId, setSelectedAdaptationId] = useState<string | null>(
    initialAdaptationId
  );
  const [questions, setQuestions] = useState<QuizQuestion[]>(() =>
    getDefaultQuizQuestions(Boolean(initialAdaptationId))
  );
  const [newPrompt, setNewPrompt] = useState('');

  // Play stage state
  const [currentIndex, setCurrentIndex] = useState(0);
  const [responses, setResponses] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const validQuestions = questions
    .map((q) => ({ ...q, prompt: q.prompt.trim() }))
    .filter((q) => q.prompt.length > 0);

  const applyPack = (packId: string) => {
    const pack = QUIZ_TEMPLATE_PACKS.find((p) => p.id === packId);
    if (!pack) return;
    setQuestions(
      pack.questions.map((q) => ({
        ...q,
        choices: q.choices ? [...q.choices] : undefined,
      }))
    );
  };

  const updateQuestionPrompt = (idx: number, value: string) => {
    setQuestions((prev) =>
      prev.map((q, i) => (i === idx ? { ...q, prompt: value } : q))
    );
  };

  const removeQuestion = (idx: number) => {
    setQuestions((prev) => prev.filter((_, i) => i !== idx));
  };

  const addCustomQuestion = () => {
    const trimmed = newPrompt.trim();
    if (!trimmed) return;
    setQuestions((prev) => [...prev, { prompt: trimmed }]);
    setNewPrompt('');
  };

  const startQuiz = () => {
    if (validQuestions.length === 0) return;
    setQuestions(validQuestions);
    setResponses(validQuestions.map(() => ''));
    setCurrentIndex(0);
    setStage('play');
  };

  const setCurrentResponse = (value: string) => {
    setResponses((prev) => prev.map((r, i) => (i === currentIndex ? value : r)));
  };

  const finishQuiz = async () => {
    setSaving(true);
    const answers: QuizAnswerEntry[] = questions.map((q, i) => ({
      prompt: q.prompt,
      response: (responses[i] || '').trim() || 'Talked about it together',
    }));

    try {
      await onComplete({
        bookTitle,
        readerName,
        adaptationId: selectedAdaptationId,
        readingLogId,
        questions,
        answers,
      });
    } finally {
      setSaving(false);
      setStage('done');
    }
  };

  const renderStageBody = () => {
    switch (stage) {
      case 'setup':
        return (
          <div className="space-y-5">
            <p className="text-xs text-muted font-medium leading-relaxed">
              Pick a few fun questions to talk through together. There are no timers and no wrong answers.
            </p>

            {childReaders.length > 0 && (
              <div>
                <label className="block text-[10px] font-extrabold text-faint uppercase tracking-widest mb-2">
                  Reader
                </label>
                <div className="flex flex-wrap gap-2">
                  {childReaders.map((name) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => setReaderName(name)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all ${
                        readerName === name
                          ? 'bg-fill text-on-fill border-fill'
                          : 'bg-surface text-muted border-line-strong hover:border-line-strong'
                      }`}
                    >
                      {name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {adaptations.length > 0 && (
              <div>
                <label className="block text-[10px] font-extrabold text-faint uppercase tracking-widest mb-2">
                  Compare with an adaptation? (Optional)
                </label>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedAdaptationId(null)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
                      selectedAdaptationId === null
                        ? 'bg-info-solid text-on-solid border-info-solid'
                        : 'bg-surface text-muted border-line-strong'
                    }`}
                  >
                    Just the book
                  </button>
                  {adaptations.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => setSelectedAdaptationId(a.id)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
                        selectedAdaptationId === a.id
                          ? 'bg-info-solid text-on-solid border-info-solid'
                          : 'bg-surface text-muted border-line-strong'
                      }`}
                    >
                      {a.title}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="block text-[10px] font-extrabold text-faint uppercase tracking-widest mb-2">
                Question Templates
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {QUIZ_TEMPLATE_PACKS.map((pack) => (
                  <button
                    key={pack.id}
                    type="button"
                    onClick={() => applyPack(pack.id)}
                    className="p-3 rounded-2xl bg-accent-soft border border-accent-line hover:border-accent text-left transition-colors"
                  >
                    <p className="text-xs font-extrabold text-ink">{pack.label}</p>
                    <p className="text-[11px] text-muted mt-0.5 leading-snug">
                      {pack.questions.length} prompts
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-extrabold text-faint uppercase tracking-widest mb-2">
                Questions ({validQuestions.length})
              </label>
              <div className="space-y-2">
                {questions.map((q, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2 bg-canvas border border-line-strong rounded-2xl p-2.5"
                  >
                    <span className="w-6 h-6 rounded-full bg-surface border border-line-strong text-[11px] font-extrabold text-muted flex items-center justify-center shrink-0 mt-1">
                      {idx + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <input
                        type="text"
                        value={q.prompt}
                        onChange={(e) => updateQuestionPrompt(idx, e.target.value)}
                        className="w-full bg-transparent text-xs font-bold text-ink focus:outline-none py-1"
                        placeholder="Write a question..."
                      />
                      {q.choices && q.choices.length > 0 && (
                        <p className="text-[10px] text-faint font-medium">
                          Choices: {q.choices.join(' · ')}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeQuestion(idx)}
                      className="p-1.5 text-faint hover:text-danger shrink-0"
                      aria-label={`Remove question ${idx + 1}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex gap-2 mt-3">
                <input
                  type="text"
                  value={newPrompt}
                  onChange={(e) => setNewPrompt(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addCustomQuestion();
                    }
                  }}
                  placeholder="Add your own question..."
                  className="flex-1 bg-surface border border-line-strong rounded-xl px-3.5 py-2.5 text-xs font-medium text-ink focus:outline-none focus:border-fill"
                />
                <button
                  type="button"
                  onClick={addCustomQuestion}
                  disabled={!newPrompt.trim()}
                  className="px-3.5 rounded-xl bg-fill text-on-fill text-xs font-bold disabled:opacity-40 inline-flex items-center gap-1"
                >
                  <Plus size={14} /> Add
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={startQuiz}
              disabled={validQuestions.length === 0}
              className="w-full py-3.5 bg-fill text-on-fill font-bold rounded-2xl shadow-lg hover:bg-fill-hover active:scale-[0.98] transition-all disabled:opacity-40 flex items-center justify-center gap-2"
            >
              Start Quiz with {readerName}
              <ChevronRight size={18} />
            </button>
          </div>
        );

      case 'play': {
        const question = questions[currentIndex];
        const currentAnswer = responses[currentIndex] || '';
        const isLast = currentIndex === questions.length - 1;

        return (
          <div className="space-y-6">
            <div className="flex items-center justify-between text-xs font-bold text-faint">
              <span>
                Question {currentIndex + 1} of {questions.length}
              </span>
              <span>Reading with {readerName}</span>
            </div>

            <div className="h-2 rounded-full bg-sunken overflow-hidden">
              <div
                className="h-full bg-star rounded-full transition-all duration-300"
                style={{
                  width: `${Math.round(((currentIndex + 1) / questions.length) * 100)}%`,
                }}
              />
            </div>

            <div className="p-6 bg-accent-soft border border-accent-line rounded-3xl">
              <p className="text-xl font-extrabold text-ink leading-snug">
                {question.prompt}
              </p>
            </div>

            {question.choices && question.choices.length > 0 && (
              <div className="space-y-2">
                {question.choices.map((choice) => {
                  const selected = currentAnswer === choice;
                  return (
                    <button
                      key={choice}
                      type="button"
                      onClick={() => setCurrentResponse(choice)}
                      className={`w-full p-3.5 rounded-2xl border text-left text-sm font-bold flex items-center justify-between transition-all active:scale-[0.99] ${
                        selected
                          ? 'bg-good-soft border-good text-good'
                          : 'bg-surface border-line-strong text-ink-soft hover:border-line-strong'
                      }`}
                    >
                      <span>{choice}</span>
                      {selected && (
                        <span className="w-5 h-5 rounded-full bg-good-solid text-on-solid flex items-center justify-center">
                          <Check size={12} strokeWidth={3} />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            <div>
              <label className="block text-[10px] font-extrabold text-faint uppercase tracking-widest mb-1.5">
                {question.choices?.length
                  ? `Or write ${readerName}'s own words`
                  : `What did ${readerName} say?`}
              </label>
              <textarea
                rows={3}
                value={currentAnswer}
                onChange={(e) => setCurrentResponse(e.target.value)}
                placeholder="Jot down their answer (or leave blank if you just chatted aloud)..."
                className="w-full bg-canvas border border-line-strong rounded-2xl p-4 text-sm font-medium text-ink focus:outline-none focus:border-fill resize-none"
              />
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  currentIndex === 0
                    ? setStage('setup')
                    : setCurrentIndex((prev) => prev - 1)
                }
                className="px-4 py-3.5 rounded-2xl bg-sunken text-muted font-bold text-sm inline-flex items-center gap-1 hover:bg-sunken transition-colors"
              >
                <ChevronLeft size={16} /> Back
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  isLast ? void finishQuiz() : setCurrentIndex((prev) => prev + 1)
                }
                className="flex-1 py-3.5 rounded-2xl bg-fill text-on-fill font-bold text-sm shadow-lg hover:bg-fill-hover active:scale-[0.98] transition-all inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {isLast ? (
                  <>
                    <Sparkles size={16} />
                    {saving ? 'Saving...' : 'Finish & Celebrate'}
                  </>
                ) : (
                  <>
                    Next <ChevronRight size={16} />
                  </>
                )}
              </button>
            </div>
          </div>
        );
      }

      case 'done': {
        const message = getEncouragementMessage(bookTitle.length + questions.length);
        return (
          <div className="space-y-6 text-center">
            <div className="w-16 h-16 rounded-full bg-good-soft text-good flex items-center justify-center mx-auto">
              <MessageCircleHeart size={32} />
            </div>
            <div>
              <h3 className="text-2xl font-extrabold text-ink">{message}</h3>
              <p className="text-sm text-muted font-medium mt-1">
                {readerName} answered {questions.length}{' '}
                {questions.length === 1 ? 'question' : 'questions'} about{' '}
                <span className="font-bold text-ink-soft">{bookTitle}</span>.
              </p>
            </div>

            <div className="space-y-2.5 text-left">
              {questions.map((q, idx) => (
                <div
                  key={idx}
                  className="p-3.5 bg-canvas border border-line rounded-2xl"
                >
                  <p className="text-xs font-bold text-muted">{q.prompt}</p>
                  <p className="text-sm font-bold text-ink mt-1">
                    &ldquo;{(responses[idx] || '').trim() || 'Talked about it together'}&rdquo;
                  </p>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full py-3.5 rounded-2xl bg-good-solid text-on-solid font-bold shadow-lg hover:bg-good-solid active:scale-[0.98] transition-all"
            >
              Done
            </button>
          </div>
        );
      }

      default: {
        const _exhaustive: never = stage;
        return _exhaustive;
      }
    }
  };

  return (
    <div className="fixed inset-0 z-[10010] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-overlay backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="relative w-full max-w-md max-h-[90vh] bg-surface rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
        <div className="px-6 py-5 border-b border-line flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 className="text-lg font-extrabold text-ink leading-tight">
              Story Quiz
            </h2>
            <p className="text-xs font-bold text-faint truncate mt-0.5">
              {bookTitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 bg-canvas rounded-full text-muted hover:bg-sunken"
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        <div className="overflow-y-auto p-6 custom-scrollbar">{renderStageBody()}</div>
      </div>
    </div>
  );
}
