'use client';

import React, { useEffect, useId, useRef } from 'react';

export interface ConfirmOptions {
  title: string;
  body: string;
  confirmLabel: string;
  tone?: 'default' | 'danger';
}

interface ConfirmDialogProps extends ConfirmOptions {
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  title,
  body,
  confirmLabel,
  tone = 'default',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const titleId = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    cancelRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // Focus once on open. The dialog remounts for each question.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- onCancel is the latest close handler from that mount
  }, []);

  const confirmClass = tone === 'danger'
    ? 'bg-danger-solid text-on-solid'
    : 'bg-fill text-on-fill';

  return (
    <div className="fixed inset-0 z-[500] flex items-end sm:items-center justify-center p-4">
      <div className="absolute inset-0 bg-overlay backdrop-blur-sm" onClick={onCancel} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative w-full max-w-sm bg-surface rounded-[2rem] border border-line shadow-2xl p-6"
      >
        <h2 id={titleId} className="text-lg font-extrabold text-ink">{title}</h2>
        <p className="mt-2 text-sm font-medium text-muted leading-relaxed">{body}</p>
        <div className="mt-6 flex gap-2">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className="flex-1 py-3 rounded-2xl bg-sunken text-ink font-bold"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`flex-1 py-3 rounded-2xl font-bold ${confirmClass}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
