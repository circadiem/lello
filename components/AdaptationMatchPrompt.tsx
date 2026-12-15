'use client';

import React from 'react';
import { Film, X } from 'lucide-react';
import { alsoALabel, screenKind, type AdaptationOffer } from '@/lib/adaptationMatch';

interface AdaptationMatchPromptProps {
  offer: AdaptationOffer;
  onDismiss: () => void;
  onSave: () => void;
  saving?: boolean;
}

export default function AdaptationMatchPrompt({ offer, onDismiss, onSave, saving }: AdaptationMatchPromptProps) {
  const label = alsoALabel(screenKind(offer.suggestions.map((item) => item.media_type)));
  const count = offer.suggestions.length;
  const saveLabel = count > 1 ? `Save ${count}` : 'Save it';

  return (
    <div className="pointer-events-auto w-full max-w-md rounded-3xl border border-line-strong bg-surface p-4 shadow-2xl animate-in slide-in-from-bottom-4 fade-in duration-200">
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-accent-ink">
            <Film size={14} /> {label}
          </p>
          <p className="truncate text-sm font-bold text-ink">{offer.bookTitle}</p>
          <p className="mt-0.5 text-xs font-medium text-muted">
            {offer.suggestions
              .map((item) => (item.release_year ? `${item.title} (${item.release_year})` : item.title))
              .join(' · ')}
          </p>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-full p-1 text-faint hover:text-muted"
          aria-label="Dismiss"
        >
          <X size={16} />
        </button>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onSave}
          disabled={saving}
          className="flex-1 rounded-2xl bg-fill px-3 py-2.5 text-xs font-bold text-on-fill active:scale-95 disabled:opacity-50"
        >
          {saveLabel}
        </button>
        <button
          type="button"
          onClick={onDismiss}
          className="flex-1 rounded-2xl border border-line-strong bg-canvas px-3 py-2.5 text-xs font-bold text-muted hover:text-ink"
        >
          Not now
        </button>
      </div>
    </div>
  );
}
