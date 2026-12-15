'use client';

import React, { useMemo, useState } from 'react';
import { X, Film, Tv, Clapperboard, Sparkles, Search, Star, BookOpen } from 'lucide-react';
import type { Adaptation, AdaptationMediaType, AdaptationStatus } from '@/lib/types';
import {
  findSeedAdaptations,
  searchSeedCatalog,
  type SeedAdaptationItem,
} from '@/lib/adaptations-seed';

export interface AdaptationFormInput {
  id?: string;
  book_title: string;
  book_author?: string | null;
  library_id?: string | null;
  title: string;
  media_type: AdaptationMediaType;
  release_year: number | null;
  platform: string | null;
  status: AdaptationStatus;
  rating: number;
  notes: string | null;
}

interface AdaptationModalProps {
  bookTitle: string;
  bookAuthor?: string | null;
  libraryId?: string | null;
  initialAdaptation?: Adaptation | null;
  onClose: () => void;
  onSave: (input: AdaptationFormInput) => void;
}

const MEDIA_TYPES: { id: AdaptationMediaType; label: string; icon: React.ReactNode }[] = [
  { id: 'film', label: 'Film', icon: <Film size={14} /> },
  { id: 'tv', label: 'TV Series', icon: <Tv size={14} /> },
  { id: 'short', label: 'Short', icon: <Clapperboard size={14} /> },
  { id: 'other', label: 'Other', icon: <Film size={14} /> },
];

const STATUS_OPTIONS: { id: AdaptationStatus; label: string }[] = [
  { id: 'want', label: 'Want to watch' },
  { id: 'watched', label: 'Watched' },
  { id: 'skipped', label: 'Skipped' },
];

export default function AdaptationModal({
  bookTitle,
  bookAuthor,
  libraryId,
  initialAdaptation,
  onClose,
  onSave,
}: AdaptationModalProps) {
  const isEditing = Boolean(initialAdaptation);

  const [title, setTitle] = useState(initialAdaptation?.title || '');
  const [mediaType, setMediaType] = useState<AdaptationMediaType>(
    initialAdaptation?.media_type || 'film'
  );
  const [releaseYear, setReleaseYear] = useState(
    initialAdaptation?.release_year ? String(initialAdaptation.release_year) : ''
  );
  const [platform, setPlatform] = useState(initialAdaptation?.platform || '');
  const [status, setStatus] = useState<AdaptationStatus>(initialAdaptation?.status || 'want');
  const [rating, setRating] = useState<number>(initialAdaptation?.rating || 0);
  const [notes, setNotes] = useState(initialAdaptation?.notes || '');

  const [showCatalog, setShowCatalog] = useState(false);
  const [catalogQuery, setCatalogQuery] = useState('');

  const matchingSuggestions = useMemo(
    () => (isEditing ? [] : findSeedAdaptations(bookTitle)),
    [bookTitle, isEditing]
  );

  const catalogEntries = useMemo(
    () => searchSeedCatalog(catalogQuery),
    [catalogQuery]
  );

  const applySeed = (item: SeedAdaptationItem) => {
    setTitle(item.title);
    setMediaType(item.media_type);
    setReleaseYear(String(item.release_year));
    if (item.note && !notes.trim()) {
      setNotes(item.note);
    }
    setShowCatalog(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) return;

    const parsedYear = releaseYear.trim() ? Number.parseInt(releaseYear.trim(), 10) : null;
    const validYear =
      parsedYear && Number.isFinite(parsedYear) && parsedYear >= 1880 && parsedYear <= 2100
        ? parsedYear
        : null;

    onSave({
      id: initialAdaptation?.id,
      book_title: initialAdaptation?.book_title || bookTitle,
      book_author: initialAdaptation?.book_author ?? bookAuthor ?? null,
      library_id: initialAdaptation?.library_id ?? libraryId ?? null,
      title: trimmedTitle,
      media_type: mediaType,
      release_year: validYear,
      platform: platform.trim() || null,
      status,
      rating: status === 'watched' ? rating : 0,
      notes: notes.trim() || null,
    });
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
              {isEditing ? 'Edit Adaptation' : 'Add Adaptation'}
            </h2>
            <p className="text-xs font-bold text-faint truncate mt-0.5">
              For {bookTitle}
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

        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-5 custom-scrollbar">
          {!isEditing && matchingSuggestions.length > 0 && (
            <div className="p-3.5 bg-info-soft border border-info-line rounded-2xl">
              <p className="text-[10px] font-extrabold text-info uppercase tracking-widest flex items-center gap-1 mb-2">
                <Sparkles size={12} /> Matches for this book
              </p>
              <div className="flex flex-wrap gap-2">
                {matchingSuggestions.map((s) => (
                  <button
                    key={`${s.catalog_id}-${s.title}-${s.release_year}`}
                    type="button"
                    onClick={() => applySeed(s)}
                    className="px-3 py-1.5 rounded-xl bg-surface border border-info-line text-xs font-bold text-ink hover:border-info active:scale-95 transition-all text-left"
                  >
                    {s.title} ({s.release_year})
                    {s.note ? ` · ${s.note}` : ''}
                  </button>
                ))}
              </div>
            </div>
          )}

          {!isEditing && (
            <div>
              <button
                type="button"
                onClick={() => setShowCatalog((prev) => !prev)}
                className="w-full py-2.5 px-4 rounded-xl bg-canvas border border-line-strong text-xs font-bold text-muted hover:border-line-strong flex items-center justify-center gap-2 transition-colors"
              >
                <BookOpen size={14} />
                {showCatalog ? 'Hide starter catalog' : 'Browse starter catalog (43 books)'}
              </button>

              {showCatalog && (
                <div className="mt-3 p-3 bg-canvas rounded-2xl border border-line-strong space-y-2.5">
                  <div className="relative">
                    <Search
                      size={14}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-faint"
                    />
                    <input
                      type="text"
                      value={catalogQuery}
                      onChange={(e) => setCatalogQuery(e.target.value)}
                      placeholder="Filter by book, author, or movie..."
                      className="w-full bg-surface border border-line-strong rounded-xl pl-8 pr-3 py-2 text-xs font-medium text-ink focus:outline-none focus:border-fill"
                    />
                  </div>
                  <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                    {catalogEntries.map((entry) =>
                      entry.adaptations.map((item) => (
                        <button
                          key={`${entry.id}-${item.title}-${item.release_year}`}
                          type="button"
                          onClick={() => applySeed(item)}
                          className="w-full p-2.5 bg-surface hover:bg-info-soft border border-line rounded-xl text-left transition-colors"
                        >
                          <p className="text-xs font-bold text-ink">
                            {item.title}{' '}
                            <span className="text-faint font-semibold">
                              ({item.release_year})
                            </span>
                          </p>
                          <p className="text-[11px] text-muted">
                            {entry.book_title} — {entry.book_author}
                            {item.note ? ` · ${item.note}` : ''}
                          </p>
                        </button>
                      ))
                    )}
                    {catalogEntries.length === 0 && (
                      <p className="text-center py-4 text-xs text-faint font-medium">
                        No starter catalog matches. Enter any title manually below.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          <div>
            <label className="block text-[10px] font-extrabold text-faint uppercase tracking-widest mb-1.5">
              Adaptation Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. The Secret World of Arrietty"
              className="w-full bg-canvas border border-line-strong rounded-2xl px-4 py-3 text-sm font-bold text-ink focus:outline-none focus:border-fill"
            />
          </div>

          <div>
            <label className="block text-[10px] font-extrabold text-faint uppercase tracking-widest mb-1.5">
              Format
            </label>
            <div className="grid grid-cols-4 gap-1.5 p-1 bg-sunken rounded-2xl">
              {MEDIA_TYPES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMediaType(m.id)}
                  className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-all ${
                    mediaType === m.id
                      ? 'bg-surface text-ink shadow-sm'
                      : 'text-muted hover:text-ink-soft'
                  }`}
                >
                  {m.icon}
                  <span>{m.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-extrabold text-faint uppercase tracking-widest mb-1.5">
                Release Year
              </label>
              <input
                type="number"
                min={1880}
                max={2100}
                value={releaseYear}
                onChange={(e) => setReleaseYear(e.target.value)}
                placeholder="e.g. 2010"
                className="w-full bg-canvas border border-line-strong rounded-2xl px-4 py-3 text-sm font-bold text-ink focus:outline-none focus:border-fill"
              />
            </div>
            <div>
              <label className="block text-[10px] font-extrabold text-faint uppercase tracking-widest mb-1.5">
                Where to Watch
              </label>
              <input
                type="text"
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                placeholder="e.g. Library DVD"
                className="w-full bg-canvas border border-line-strong rounded-2xl px-4 py-3 text-sm font-medium text-ink focus:outline-none focus:border-fill"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-extrabold text-faint uppercase tracking-widest mb-1.5">
              Status
            </label>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-sunken rounded-2xl">
              {STATUS_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setStatus(opt.id)}
                  className={`py-2 rounded-xl text-xs font-bold transition-all ${
                    status === opt.id
                      ? 'bg-surface text-ink shadow-sm'
                      : 'text-muted hover:text-ink-soft'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {status === 'watched' && (
            <div>
              <label className="block text-[10px] font-extrabold text-faint uppercase tracking-widest mb-1.5">
                Family Rating
              </label>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(rating === star ? 0 : star)}
                    className="p-1 active:scale-90 transition-transform"
                    aria-label={`Rate ${star} stars`}
                  >
                    <Star
                      size={26}
                      fill={rating >= star ? 'currentColor' : 'none'}
                      className={rating >= star ? 'text-star' : 'text-faint'}
                    />
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block text-[10px] font-extrabold text-faint uppercase tracking-widest mb-1.5">
              Notes (Optional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Studio Ghibli version — great for a rainy weekend"
              className="w-full bg-canvas border border-line-strong rounded-2xl px-4 py-3 text-sm font-medium text-ink focus:outline-none focus:border-fill resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={!title.trim()}
            className="w-full py-3.5 bg-fill text-on-fill font-bold rounded-2xl shadow-lg hover:bg-fill-hover active:scale-[0.98] transition-all disabled:opacity-40"
          >
            {isEditing ? 'Save Changes' : 'Add Adaptation'}
          </button>
        </form>
      </div>
    </div>
  );
}
