'use client';

import React from 'react';
import {
  Clapperboard,
  Film,
  Tv,
  Sparkles,
  Plus,
  Pencil,
  Trash2,
  HelpCircle,
  Check,
  Clock,
  EyeOff,
  Star,
} from 'lucide-react';
import type { Adaptation, AdaptationMediaType, AdaptationStatus } from '@/lib/types';
import {
  findSeedAdaptations,
  normalizeBookTitle,
  type SeedSuggestion,
} from '@/lib/adaptations-seed';

interface AdaptationSectionProps {
  bookTitle: string;
  adaptations: Adaptation[];
  quizAttemptCount: number;
  onAddAdaptation: () => void;
  onEditAdaptation: (adaptation: Adaptation) => void;
  onDeleteAdaptation: (adaptation: Adaptation) => void;
  onUpdateStatus: (id: string, status: AdaptationStatus) => void;
  onQuickAddSuggestion: (suggestion: SeedSuggestion) => void;
  onOpenQuiz: (adaptationId?: string | null) => void;
}

function getMediaTypeMeta(type: AdaptationMediaType): { label: string; icon: React.ReactNode } {
  switch (type) {
    case 'film':
      return { label: 'Film', icon: <Film size={12} /> };
    case 'tv':
      return { label: 'TV', icon: <Tv size={12} /> };
    case 'short':
      return { label: 'Short', icon: <Clapperboard size={12} /> };
    case 'other':
      return { label: 'Screen', icon: <Film size={12} /> };
    default: {
      const _exhaustive: never = type;
      return _exhaustive;
    }
  }
}

const STATUS_OPTIONS: { id: AdaptationStatus; label: string }[] = [
  { id: 'want', label: 'Want to watch' },
  { id: 'watched', label: 'Watched' },
  { id: 'skipped', label: 'Skipped' },
];

function statusChipClasses(option: AdaptationStatus, active: boolean): string {
  if (!active) {
    return 'bg-white text-slate-400 border-slate-200 hover:border-slate-300 hover:text-slate-600';
  }
  switch (option) {
    case 'watched':
      return 'bg-emerald-600 text-white border-emerald-600 shadow-sm';
    case 'want':
      return 'bg-indigo-600 text-white border-indigo-600 shadow-sm';
    case 'skipped':
      return 'bg-slate-600 text-white border-slate-600 shadow-sm';
    default: {
      const _exhaustive: never = option;
      return _exhaustive;
    }
  }
}

function statusIcon(option: AdaptationStatus): React.ReactNode {
  switch (option) {
    case 'watched':
      return <Check size={11} strokeWidth={3} />;
    case 'want':
      return <Clock size={11} />;
    case 'skipped':
      return <EyeOff size={11} />;
    default: {
      const _exhaustive: never = option;
      return _exhaustive;
    }
  }
}

export default function AdaptationSection({
  bookTitle,
  adaptations,
  quizAttemptCount,
  onAddAdaptation,
  onEditAdaptation,
  onDeleteAdaptation,
  onUpdateStatus,
  onQuickAddSuggestion,
  onOpenQuiz,
}: AdaptationSectionProps) {
  const suggestions = findSeedAdaptations(bookTitle).filter((s) => {
    const normTitle = normalizeBookTitle(s.title);
    return !adaptations.some(
      (a) =>
        normalizeBookTitle(a.title) === normTitle &&
        (a.release_year == null || a.release_year === s.release_year)
    );
  });

  return (
    <div className="mb-8">
      <div className="flex items-center justify-between gap-2 mb-3">
        <label className="flex items-center gap-2 text-xs font-extrabold text-slate-400 uppercase tracking-widest">
          <Film size={14} />
          Read Then Watch
        </label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenQuiz(adaptations[0]?.id ?? null)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-xs font-bold hover:bg-amber-100 active:scale-95 transition-all"
          >
            <HelpCircle size={13} />
            Quiz{quizAttemptCount > 0 ? ` (${quizAttemptCount})` : ''}
          </button>
          <button
            type="button"
            onClick={onAddAdaptation}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 active:scale-95 transition-all"
          >
            <Plus size={13} strokeWidth={3} />
            Add adaptation
          </button>
        </div>
      </div>

      {adaptations.length > 0 ? (
        <div className="space-y-3">
          {adaptations.map((adaptation) => {
            const media = getMediaTypeMeta(adaptation.media_type);
            return (
              <div
                key={adaptation.id}
                className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[10px] font-bold text-slate-600 uppercase">
                        {media.icon}
                        {media.label}
                      </span>
                      {adaptation.release_year && (
                        <span className="text-xs font-bold text-slate-400">
                          {adaptation.release_year}
                        </span>
                      )}
                      {adaptation.platform && (
                        <span className="text-xs font-medium text-indigo-600 truncate">
                          · {adaptation.platform}
                        </span>
                      )}
                    </div>
                    <p className="font-bold text-slate-900 text-sm leading-snug">
                      {adaptation.title}
                    </p>
                    {adaptation.status === 'watched' && adaptation.rating > 0 && (
                      <div className="flex items-center gap-0.5 mt-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            size={12}
                            fill={adaptation.rating >= star ? '#fbbf24' : 'none'}
                            className={
                              adaptation.rating >= star ? 'text-amber-400' : 'text-slate-300'
                            }
                          />
                        ))}
                      </div>
                    )}
                    {adaptation.notes && (
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                        {adaptation.notes}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onEditAdaptation(adaptation)}
                      className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-white transition-colors"
                      aria-label={`Edit ${adaptation.title}`}
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteAdaptation(adaptation)}
                      className="p-1.5 text-slate-300 hover:text-rose-500 rounded-lg hover:bg-white transition-colors"
                      aria-label={`Delete ${adaptation.title}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {STATUS_OPTIONS.map((opt) => {
                    const isActive = adaptation.status === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateStatus(adaptation.id, opt.id)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all active:scale-95 ${statusChipClasses(opt.id, isActive)}`}
                      >
                        {statusIcon(opt.id)}
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="p-4 rounded-2xl border-2 border-dashed border-slate-100 text-center">
          <p className="text-xs text-slate-400 font-bold">
            No screen adaptations tracked yet.
          </p>
        </div>
      )}

      {suggestions.length > 0 && (
        <div className="mt-3 p-3.5 bg-indigo-50/70 border border-indigo-100 rounded-2xl">
          <p className="text-[10px] font-extrabold text-indigo-600 uppercase tracking-widest flex items-center gap-1 mb-2">
            <Sparkles size={12} />
            Suggested from starter catalog
          </p>
          <div className="space-y-2">
            {suggestions.map((suggestion) => {
              const media = getMediaTypeMeta(suggestion.media_type);
              return (
                <button
                  key={`${suggestion.catalog_id}-${suggestion.title}-${suggestion.release_year}`}
                  type="button"
                  onClick={() => onQuickAddSuggestion(suggestion)}
                  className="w-full flex items-center justify-between gap-3 bg-white border border-indigo-100 hover:border-indigo-300 rounded-xl px-3 py-2 text-left transition-all active:scale-[0.99]"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {suggestion.title}
                    </p>
                    <p className="text-[11px] text-slate-500 font-medium">
                      {media.label} · {suggestion.release_year}
                      {suggestion.note ? ` · ${suggestion.note}` : ''}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-600 text-white text-[11px] font-bold shrink-0">
                    <Plus size={11} strokeWidth={3} /> Add
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
