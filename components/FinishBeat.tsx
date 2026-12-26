'use client';

import React, { useEffect, useId, useRef } from 'react';
import { BookOpen } from 'lucide-react';
import CoverImage from '@/components/CoverImage';
import { finishBeatAction, finishBeatSentence } from '@/lib/finishBeat';

interface FinishBeatProps {
  readerName: string;
  bookTitle: string;
  coverUrl?: string | null;
  readMode?: string;
  onHeard: () => void;
  onAskQuestion: () => void;
}

export default function FinishBeat({
  readerName,
  bookTitle,
  coverUrl,
  readMode,
  onHeard,
  onAskQuestion,
}: FinishBeatProps) {
  const titleId = useId();
  const actionRef = useRef<HTMLButtonElement>(null);
  const action = finishBeatAction(readMode);
  const sentence = finishBeatSentence(readerName, bookTitle, readMode);

  useEffect(() => {
    actionRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onHeard();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // Focus once on open. The beat remounts for each finished book.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- onHeard is the close handler from that mount
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-[10020] flex flex-col items-center justify-center bg-canvas px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1.5rem,env(safe-area-inset-top))]"
    >
      <p className="text-sm font-extrabold uppercase tracking-widest text-muted">{readerName}</p>
      <div className="mt-6 flex h-56 w-40 items-center justify-center overflow-hidden rounded-2xl border border-line bg-sunken text-muted shadow-lg">
        {coverUrl ? (
          <CoverImage src={coverUrl} alt="" className="h-full w-full object-cover" />
        ) : (
          <BookOpen size={40} />
        )}
      </div>
      <h1 id={titleId} className="mt-6 max-w-md text-center text-3xl font-extrabold leading-tight text-ink">
        {sentence}
      </h1>
      <button
        ref={actionRef}
        type="button"
        onClick={onHeard}
        className="mt-10 min-h-16 w-full max-w-sm rounded-[2rem] bg-fill px-6 text-2xl font-extrabold text-on-fill active:scale-95 transition-transform"
      >
        {action}
      </button>
      <button
        type="button"
        onClick={onAskQuestion}
        className="mt-4 min-h-12 px-4 text-sm font-bold text-muted"
      >
        Ask a question
      </button>
    </div>
  );
}
