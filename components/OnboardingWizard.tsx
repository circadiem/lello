'use client';

import React, { useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { ArrowRight, BookOpen, Check, Loader2 } from 'lucide-react';
import CoverImage from '@/components/CoverImage';
import type { GoogleBook } from '@/components/AddBookModal';
import {
  householdFromFirstRun,
  sampleStarterBooks,
  type FirstBookPick,
} from '@/lib/firstRun';

interface OnboardingProps {
  userId: string;
  preview?: boolean;
  onComplete: (saved: { childName: string; book: FirstBookPick } | null) => void;
}

const samples = sampleStarterBooks();

export default function OnboardingWizard({ userId, preview = false, onComplete }: OnboardingProps) {
  const [step, setStep] = useState<'name' | 'join' | 'book'>('name');
  const [childName, setChildName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [joinError, setJoinError] = useState('');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<FirstBookPick[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [typing, setTyping] = useState(false);
  const [typedTitle, setTypedTitle] = useState('');
  const [typedAuthor, setTypedAuthor] = useState('');
  const [selected, setSelected] = useState<FirstBookPick | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const typedPick: FirstBookPick | null = typing && typedTitle.trim()
    ? { title: typedTitle.trim(), author: typedAuthor.trim() || 'Unknown', coverUrl: null, sample: false }
    : null;
  const pick = typedPick ?? selected;
  const household = householdFromFirstRun(childName);

  const searchBooks = async () => {
    const term = query.trim();
    if (term.length < 2) return;
    setSearching(true);
    setSearchError('');
    try {
      const response = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: term }),
      });
      const data = (await response.json()) as { error?: string; results?: GoogleBook[] };
      if (!response.ok || data.error) throw new Error(data.error || 'Search failed');
      setResults((data.results || []).slice(0, 6).map((book) => ({
        title: book.title,
        author: book.author,
        coverUrl: book.coverUrl,
        sample: false,
      })));
    } catch {
      setResults([]);
      setSearchError('Search is unavailable. Type the title instead.');
    } finally {
      setSearching(false);
    }
  };

  const choose = (book: FirstBookPick) => {
    setTyping(false);
    setSelected(book);
  };

  const handleJoin = async () => {
    if (inviteCode.trim().length < 6) return;
    setSaving(true);
    setJoinError('');
    if (preview) {
      setSaving(false);
      setJoinError('Codes connect a signed-in account to a family that already exists.');
      return;
    }
    const { data, error } = await supabase.rpc('join_household', { invite_code: inviteCode.trim() });
    setSaving(false);
    if (error) { setJoinError('Something went wrong. Please try again.'); return; }
    if (data === true) onComplete(null);
    else setJoinError('That code is invalid or expired.');
  };

  const handleReadTonight = async () => {
    if (!household || !pick) return;
    setSaving(true);
    setSaveError('');
    const saved = { childName: household.readers[0], book: pick };
    if (preview) {
      onComplete(saved);
      return;
    }
    const { error: profileError } = await supabase.from('profiles').upsert({
      id: userId,
      readers: household.readers,
      avatars: household.avatars,
      goals: household.goals,
    });
    if (profileError) {
      setSaving(false);
      setSaveError("Couldn't save that name. Please try again.");
      return;
    }
    const { error: bookError } = await supabase.from('library').insert({
      user_id: userId,
      title: pick.title,
      author: pick.author,
      cover_url: pick.coverUrl,
      ownership_status: 'owned',
      in_wishlist: false,
      rating: 0,
      memo: '',
      shelves: [],
    });
    if (bookError) {
      setSaving(false);
      setSaveError("Couldn't save that book. Please try again.");
      return;
    }
    const { error: logError } = await supabase.from('reading_logs').insert({
      user_id: userId,
      book_title: pick.title,
      book_author: pick.author,
      reader_name: household.readers[0],
      timestamp: new Date().toISOString(),
      read_mode: 'to_child',
    });
    setSaving(false);
    if (logError) {
      setSaveError('The book is saved, but the read did not log. Please try again.');
      return;
    }
    onComplete(saved);
  };

  return (
    <div className="fixed inset-0 z-50 bg-canvas flex flex-col items-center justify-center p-6 overflow-y-auto">
      <div className="w-full max-w-md my-auto">
        {step === 'name' && (
          <div className="bg-surface rounded-[2.5rem] shadow-xl p-8 border border-line space-y-6">
            <div>
              <h1 className="text-2xl font-extrabold text-ink">Who are we reading with?</h1>
              <p className="text-muted mt-2 font-medium">One first name. The rest of the family can wait.</p>
            </div>
            <div>
              <label htmlFor="child-name" className="text-[10px] font-bold text-faint uppercase tracking-widest pl-2">Child&apos;s first name</label>
              <input
                id="child-name"
                autoFocus
                type="text"
                value={childName}
                onChange={(event) => setChildName(event.target.value)}
                className="w-full mt-2 min-h-14 bg-canvas border-2 border-line rounded-2xl py-3 px-5 font-bold text-ink focus:outline-none focus:border-fill"
              />
            </div>
            <button
              type="button"
              onClick={() => household && setStep('book')}
              disabled={!household}
              className="w-full min-h-14 py-4 bg-fill text-on-fill font-bold rounded-2xl flex items-center justify-center gap-2 disabled:opacity-50"
            >
              Continue <ArrowRight size={18} />
            </button>
            <button
              type="button"
              onClick={() => setStep('join')}
              className="w-full min-h-12 text-sm font-medium text-muted"
            >
              Joining a family? Enter a code
            </button>
          </div>
        )}

        {step === 'join' && (
          <div className="bg-surface rounded-[2.5rem] shadow-xl p-8 border border-line space-y-6">
            <div>
              <h1 className="text-2xl font-extrabold text-ink">Join a family</h1>
              <p className="text-muted mt-2 font-medium">Enter the 6-character code. This connects you to their library.</p>
            </div>
            <div>
              <label htmlFor="invite-code" className="text-[10px] font-bold text-faint uppercase tracking-widest pl-2">Invite code</label>
              <input
                id="invite-code"
                autoFocus
                type="text"
                value={inviteCode}
                onChange={(event) => { setInviteCode(event.target.value.toUpperCase()); setJoinError(''); }}
                maxLength={6}
                className="w-full mt-2 min-h-14 bg-canvas border-2 border-line rounded-2xl py-3 px-5 font-bold text-ink tracking-[0.3em] text-center uppercase focus:outline-none focus:border-fill"
              />
              {joinError && <p className="text-danger text-xs font-bold mt-2 pl-2">{joinError}</p>}
            </div>
            <button
              type="button"
              onClick={() => { void handleJoin(); }}
              disabled={inviteCode.trim().length < 6 || saving}
              className="w-full min-h-14 py-4 bg-fill text-on-fill font-bold rounded-2xl flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {saving ? <Loader2 className="animate-spin" /> : <>Join family <ArrowRight size={18} /></>}
            </button>
            <button type="button" onClick={() => { setStep('name'); setJoinError(''); }} className="w-full min-h-12 text-sm font-bold text-muted">Back</button>
          </div>
        )}

        {step === 'book' && household && (
          <div className="bg-surface rounded-[2.5rem] shadow-xl p-8 border border-line space-y-5">
            <div>
              <h1 className="text-2xl font-extrabold text-ink">{household.readers[0]}&apos;s first book</h1>
              <p className="text-muted mt-2 font-medium">Search, type a title, or tap a sample. Samples are examples until you log your own.</p>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => { if (event.key === 'Enter') void searchBooks(); }}
                placeholder="Search a title"
                aria-label="Search a title"
                className="flex-1 min-h-14 bg-canvas border-2 border-line rounded-2xl px-4 font-bold text-ink focus:outline-none focus:border-fill"
              />
              <button type="button" onClick={() => { void searchBooks(); }} className="min-h-14 min-w-14 px-4 rounded-2xl bg-fill text-on-fill font-bold" aria-label="Search">
                {searching ? <Loader2 className="animate-spin" /> : 'Search'}
              </button>
            </div>
            {searchError && <p className="text-sm font-medium text-muted">{searchError}</p>}
            {results.length > 0 && (
              <div className="space-y-2">
                {results.map((book) => (
                  <button
                    key={`${book.title}-${book.author}`}
                    type="button"
                    onClick={() => choose(book)}
                    className="w-full min-h-14 px-4 rounded-2xl bg-canvas text-left flex items-center gap-3"
                  >
                    {book.coverUrl ? <CoverImage src={book.coverUrl} alt="" className="w-8 h-12 rounded-md object-cover" /> : <BookOpen size={18} className="text-muted" />}
                    <span className="min-w-0"><span className="block font-bold text-ink truncate">{book.title}</span><span className="block text-xs text-muted">{book.author}</span></span>
                  </button>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={() => { setTyping((open) => !open); setSelected(null); }}
              className="w-full min-h-14 px-4 rounded-2xl bg-sunken text-ink font-semibold text-left"
            >
              I&apos;ll type it
            </button>
            {typing && (
              <div className="space-y-2">
                <input
                  aria-label="Book title"
                  type="text"
                  value={typedTitle}
                  onChange={(event) => setTypedTitle(event.target.value)}
                  className="w-full min-h-14 bg-canvas border-2 border-line rounded-2xl px-4 font-bold text-ink focus:outline-none focus:border-fill"
                />
                <input
                  aria-label="Author"
                  type="text"
                  value={typedAuthor}
                  onChange={(event) => setTypedAuthor(event.target.value)}
                  placeholder="Author, if you know it"
                  className="w-full min-h-14 bg-canvas border-2 border-line rounded-2xl px-4 font-medium text-ink focus:outline-none focus:border-fill"
                />
              </div>
            )}
            <div>
              <p className="text-[10px] font-bold text-faint uppercase tracking-widest mb-2">Samples</p>
              <div className="grid grid-cols-3 gap-2">
                {samples.map((book) => {
                  const active = !typing && selected?.title === book.title;
                  return (
                    <button
                      key={book.title}
                      type="button"
                      onClick={() => choose(book)}
                      aria-label={`Sample: ${book.title}`}
                      className={`min-h-28 p-3 rounded-2xl border text-left ${active ? 'border-fill bg-canvas' : 'border-line bg-canvas'}`}
                    >
                      <span className="block text-[10px] font-bold uppercase tracking-widest text-muted">Sample</span>
                      <span className="block mt-2 text-sm font-bold text-ink leading-snug">{book.title}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            {saveError && <p className="text-sm font-bold text-danger">{saveError}</p>}
            <button
              type="button"
              onClick={() => { void handleReadTonight(); }}
              disabled={!pick || saving}
              className="w-full min-h-14 py-4 bg-fill text-on-fill font-bold rounded-2xl flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {saving ? <Loader2 className="animate-spin" /> : <>We read it tonight <Check size={18} /></>}
            </button>
            <button type="button" onClick={() => setStep('name')} className="w-full min-h-12 text-sm font-bold text-muted">Back</button>
          </div>
        )}
      </div>
    </div>
  );
}
