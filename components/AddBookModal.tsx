'use client';

import React, { useState, useEffect } from 'react';
import { X, Search, BookOpen, Loader2, AlertCircle, Check, Plus, Gift, CalendarCheck, MessageSquare, ChevronDown, Star, Library, Clock, Camera, Quote, Wand2, Sparkles } from 'lucide-react';
import { READ_MODES } from '@/lib/constants';
import CoverImage from '@/components/CoverImage';

// Local yyyy-MM-dd for <input type="date"> and conversion back to an ISO
// timestamp anchored at local noon (avoids a timezone day-shift).
const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const dateInputToIso = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0).toISOString();
};

export interface GoogleBook {
  id: string;
  title: string;
  author: string;
  coverUrl: string | null;
  isbn?: string | null;
  description?: string;
  pageCount?: number;
  source?: 'community' | 'google';
  popularity?: number; 
  rating?: number;     
}

interface AddBookModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (book: GoogleBook, readers: string[], status: 'owned' | 'borrowed' | 'wishlist', shouldLog: boolean, note: string, readDateIso: string, quote: string, photoFile: File | null, readMode: string) => void;
  readers: string[];
  activeReader: string;
  initialQuery?: string;
  onTypeSentence?: () => void;
  onHelpChoose?: () => void;
}

function AddBookForm({ isOpen, onClose, onAdd, readers, activeReader, initialQuery = '', onTypeSentence, onHelpChoose }: AddBookModalProps) {
  const [step, setStep] = useState(1);
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<GoogleBook[]>([]);
  const [loading, setLoading] = useState(initialQuery.trim().length >= 2);
  const [error, setError] = useState<string | null>(null);
  
  const [selectedBook, setSelectedBook] = useState<GoogleBook | null>(null);
  const [selectedReaders, setSelectedReaders] = useState<string[]>([activeReader]);
  const [ownershipStatus, setOwnershipStatus] = useState<'owned' | 'borrowed' | 'wishlist'>('owned');
  const [logSession, setLogSession] = useState(true);
  const [note, setNote] = useState('');
  const [logDate, setLogDate] = useState(todayStr());
  const [quote, setQuote] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [readMode, setReadMode] = useState<string>('to_child');
  const [showAllResults, setShowAllResults] = useState(false);

  const searchBooks = async (searchTerm: string) => {
    if (!searchTerm || searchTerm.length < 2) return;
    setLoading(true);
    setError(null);
    setResults([]);
    setShowAllResults(false); 

    try {
        const response = await fetch('/api/search', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query: searchTerm })
        });

        const contentType = response.headers.get("content-type");
        if (!response.ok) {
             throw new Error(`Server Error: ${response.status}`);
        }
        
        // Safety Check: Did we get HTML back (error page) instead of JSON?
        if (!contentType || !contentType.includes("application/json")) {
            throw new Error("Search service unavailable.");
        }

        const data = await response.json();

        if (data.error) throw new Error(data.error);
        
        const books = data.results || [];
        setResults(books);

    } catch (err: unknown) {
      console.error("Search Error:", err);
      setError("Unable to find books. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialQuery.trim().length < 2) return;
    let cancelled = false;
    fetch('/api/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: initialQuery }),
    })
      .then(async (response) => {
        if (cancelled) return;
        const data = (await response.json()) as { error?: string; results?: GoogleBook[] };
        if (!response.ok || data.error) throw new Error(data.error || 'Search failed');
        setResults(data.results || []);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setError('Unable to find books. Please try again.');
        setLoading(false);
      });
    return () => { cancelled = true; };
  }, [initialQuery]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') searchBooks(query);
  };

  const toggleReader = (reader: string) => {
    setSelectedReaders(prev => 
      prev.includes(reader) ? prev.filter(r => r !== reader) : [...prev, reader]
    );
  };

  const handleBookSelect = (book: GoogleBook) => {
      setSelectedBook(book);
      setStep(2);
  };

  const handleFinalAdd = () => {
      if (selectedBook) {
          onAdd(selectedBook, selectedReaders, ownershipStatus, logSession, note, dateInputToIso(logDate), quote, photoFile, readMode);
      }
  };

  // --- RENDER HELPERS ---

  const renderStep1 = () => (
      <>
        {/* Search Area */}
        <div className="p-6 bg-surface space-y-4 shadow-sm z-10 sticky top-0">
           <div className="flex gap-2">
             <div className="relative flex-1">
               <input 
                 autoFocus={!initialQuery} 
                 type="text" 
                 placeholder="Search title, author, or ISBN..." 
                 className="w-full bg-sunken border-0 rounded-2xl py-4 pl-12 pr-4 text-ink font-bold placeholder:text-faint focus:ring-2 focus:ring-fill transition-all"
                 value={query}
                 onChange={(e) => setQuery(e.target.value)}
                 onKeyDown={handleKeyDown}
               />
               <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-faint" size={20} />
             </div>
             <button onClick={() => searchBooks(query)} disabled={loading} className="bg-fill text-on-fill p-4 rounded-2xl hover:bg-fill-hover transition-colors disabled:opacity-70" aria-label="Search">
                {loading ? <Loader2 className="animate-spin" /> : <Search />}
             </button>
           </div>
           {(onTypeSentence || onHelpChoose) && (
             <div className="flex flex-col gap-2">
               {onTypeSentence && (
                 <button type="button" onClick={onTypeSentence} className="min-h-14 px-4 rounded-2xl bg-sunken text-ink font-semibold flex items-center gap-3 active:scale-[0.99] transition-transform">
                   <Wand2 size={18} /> Type it in a sentence
                 </button>
               )}
               {onHelpChoose && (
                 <button type="button" onClick={onHelpChoose} className="min-h-14 px-4 rounded-2xl bg-sunken text-ink font-semibold flex items-center gap-3 active:scale-[0.99] transition-transform">
                   <Sparkles size={18} /> Help me choose
                 </button>
               )}
             </div>
           )}
           
           {error && (
               <div className="p-4 bg-danger-soft text-danger rounded-2xl text-sm font-bold flex items-center gap-2 animate-in slide-in-from-top-2">
                   <AlertCircle size={18} className="shrink-0" />
                   <span className="flex-1">{error}</span>
                   <button onClick={() => searchBooks(query)} className="shrink-0 px-3 py-1.5 bg-danger-solid text-on-solid rounded-lg text-xs font-bold active:scale-95 transition-transform">Try again</button>
               </div>
           )}
        </div>

        {/* Results Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-canvas min-h-[300px]">
           {results.length > 0 && !showAllResults && (
               <div className="animate-in fade-in zoom-in-95 duration-300">
                   <div className="flex items-center gap-2 mb-3 pl-2">
                       <p className="text-xs font-bold text-faint uppercase tracking-widest">Top Match</p>
                       {(results[0].popularity || 0) > 100 ? (
                           <span className="px-2 py-0.5 bg-accent-soft text-accent-ink text-[10px] font-bold rounded-full flex items-center gap-1 shadow-sm border border-accent-line">
                               <Star size={10} fill="currentColor" /> Popular
                           </span>
                       ) : null}
                   </div>
                   
                   <button 
                        onClick={() => handleBookSelect(results[0])}
                        className="w-full p-4 rounded-[2rem] bg-surface border-2 border-good shadow-xl flex gap-5 text-left items-start relative overflow-hidden transition-transform active:scale-[0.98]"
                   >
                       <div className="w-24 h-36 shrink-0 bg-sunken rounded-xl overflow-hidden shadow-md flex items-center justify-center text-faint">
                          {results[0].coverUrl ? <CoverImage src={results[0].coverUrl} alt="" className="w-full h-full object-cover" /> : <BookOpen size={32} />}
                       </div>
                       <div className="flex-1 min-w-0 py-2">
                          <h3 className="text-xl font-extrabold text-ink leading-tight mb-1 line-clamp-2">{results[0].title}</h3>
                          <p className="text-sm font-medium text-muted mb-4">{results[0].author}</p>
                          <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-good-soft text-good rounded-lg text-xs font-bold">
                              <Plus size={14} strokeWidth={3} />
                              Select
                          </div>
                       </div>
                   </button>

                   {results.length > 1 && (
                       <button 
                            onClick={() => setShowAllResults(true)}
                            className="w-full mt-6 py-3 text-muted font-bold text-sm hover:bg-sunken rounded-xl flex items-center justify-center gap-2 transition-colors"
                       >
                           <span>Not the right book? See {results.length - 1} more</span>
                           <ChevronDown size={16} />
                       </button>
                   )}
               </div>
           )}

           {(showAllResults || (results.length > 0 && !results[0].popularity)) && results.map((book, i) => (
             <button 
               key={i} 
               onClick={() => handleBookSelect(book)}
               className="w-full p-3 rounded-[1.5rem] border bg-surface border-line shadow-sm hover:border-line-strong flex items-center gap-4 text-left transition-all active:scale-[0.99]"
             >
               <div className="w-12 h-16 shrink-0 bg-sunken rounded-xl overflow-hidden shadow-inner flex items-center justify-center text-faint">
                  {book.coverUrl ? <CoverImage src={book.coverUrl} alt="" className="w-full h-full object-cover" /> : <BookOpen size={20} />}
               </div>
               <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-ink line-clamp-1">{book.title}</p>
                    {(book.popularity || 0) > 500 && <Star size={10} className="text-accent fill-star" />}
                  </div>
                  <p className="text-xs text-muted font-medium line-clamp-1">{book.author}</p>
               </div>
               <ChevronDown size={20} className="text-faint -rotate-90" />
             </button>
           ))}

           {results.length === 0 && !loading && !error && (
             <div className="text-center py-10 text-faint text-sm font-bold opacity-60">Search above to find assets</div>
           )}
        </div>
      </>
  );

  const renderStep2 = () => {
      if (!selectedBook) return null;
      const isWishlist = ownershipStatus === 'wishlist';
      
      return (
        <div className="flex-1 min-h-0 overflow-y-auto p-6 animate-in slide-in-from-right-8 duration-300 space-y-6">

            {/* Book Summary */}
            <div className="flex items-center gap-4 p-4 bg-canvas rounded-[1.5rem] border border-line">
                <div className="w-16 h-24 shrink-0 bg-surface rounded-xl overflow-hidden shadow-sm border border-line-strong flex items-center justify-center text-faint">
                    {selectedBook.coverUrl ? <CoverImage src={selectedBook.coverUrl} alt="" className="w-full h-full object-cover" /> : <BookOpen size={24} />}
                </div>
                <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-extrabold text-ink line-clamp-2 leading-tight">{selectedBook.title}</h3>
                    <p className="text-sm text-muted font-medium truncate">{selectedBook.author}</p>
                </div>
            </div>
            
            {/* Ownership Toggle */}
            <div className="flex p-1 bg-sunken rounded-2xl">
                <button
                    onClick={() => setOwnershipStatus('owned')}
                    className={`flex-1 py-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${ownershipStatus === 'owned' ? 'bg-surface shadow-sm text-ink' : 'text-faint hover:text-muted'}`}
                >
                    <Library size={15} /> Owned
                </button>
                <button
                    onClick={() => setOwnershipStatus('borrowed')}
                    className={`flex-1 py-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${ownershipStatus === 'borrowed' ? 'bg-surface shadow-sm text-info' : 'text-faint hover:text-muted'}`}
                >
                    <Clock size={15} /> Borrowed
                </button>
                <button
                    onClick={() => setOwnershipStatus('wishlist')}
                    className={`flex-1 py-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${ownershipStatus === 'wishlist' ? 'bg-surface shadow-sm text-danger' : 'text-faint hover:text-muted'}`}
                >
                    <Gift size={15} /> Wish List
                </button>
            </div>

            {/* Log Session Options (Only if Owned) */}
            {!isWishlist && (
                <div className="space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
                    {/* Reader Selector */}
                    <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
                        {readers.map(r => (
                        <button 
                            key={r} 
                            onClick={() => toggleReader(r)}
                            className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all border ${selectedReaders.includes(r) ? 'bg-fill text-on-fill border-fill' : 'bg-surface text-muted border-line-strong hover:border-line-strong'}`}
                        >
                            {r} {selectedReaders.includes(r) && <Check size={12} className="ml-1" />}
                        </button>
                        ))}
                    </div>

                    <label className="flex items-center gap-3 p-3 bg-canvas rounded-xl cursor-pointer hover:bg-sunken transition-colors">
                        <div className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all ${logSession ? 'bg-good-solid border-good text-on-solid' : 'border-line-strong bg-surface'}`}>
                            {logSession && <Check size={14} strokeWidth={4} />}
                        </div>
                        <input type="checkbox" className="hidden" checked={logSession} onChange={() => setLogSession(!logSession)} />
                        <div className="flex-1">
                            <p className="text-sm font-bold text-ink">Log reading session?</p>
                            <p className="text-[10px] text-muted font-medium">Uncheck to simply catalog without reading</p>
                        </div>
                        <CalendarCheck size={18} className="text-faint" />
                    </label>

                    {logSession && (
                        <div>
                            <label className="text-[10px] font-bold text-faint uppercase tracking-widest ml-1 mb-1 block">Date read</label>
                            <input
                                type="date"
                                value={logDate}
                                max={todayStr()}
                                onChange={(e) => setLogDate(e.target.value)}
                                className="w-full bg-canvas border border-line-strong rounded-xl py-3 px-4 text-sm font-bold text-ink-soft focus:outline-none focus:ring-2 focus:ring-fill"
                            />
                        </div>
                    )}

                    {logSession && (
                        <div>
                            <label className="text-[10px] font-bold text-faint uppercase tracking-widest ml-1 mb-1 block">Who read it?</label>
                            <div className="flex p-1 bg-sunken rounded-2xl">
                                {READ_MODES.map(m => (
                                    <button
                                        key={m.id}
                                        onClick={() => setReadMode(m.id)}
                                        className={`flex-1 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-all ${readMode === m.id ? 'bg-surface shadow-sm text-ink' : 'text-faint hover:text-muted'}`}
                                    >
                                        <span>{m.emoji}</span> {m.short}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {logSession && (
                        <div className="relative">
                            <MessageSquare size={16} className="absolute left-4 top-4 text-faint" />
                            <textarea
                                placeholder="Optional: What did they think?"
                                className="w-full bg-canvas border border-line-strong rounded-xl py-3 pl-10 pr-4 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-fill resize-none h-20"
                                value={note}
                                onChange={(e) => setNote(e.target.value)}
                            />
                        </div>
                    )}

                    {/* Reading Memory: quote + photo */}
                    {logSession && (
                        <div className="space-y-2">
                            <div className="relative">
                                <Quote size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-faint" />
                                <input
                                    type="text"
                                    placeholder="A funny thing they said…"
                                    className="w-full bg-canvas border border-line-strong rounded-xl py-3 pl-10 pr-4 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-fill"
                                    value={quote}
                                    onChange={(e) => setQuote(e.target.value)}
                                />
                            </div>
                            {photoFile ? (
                                <div className="flex items-center gap-3 p-2 bg-canvas border border-line-strong rounded-xl">
                                    <CoverImage src={URL.createObjectURL(photoFile)} className="w-12 h-12 rounded-lg object-cover" alt="Memory preview" />
                                    <span className="flex-1 text-xs font-bold text-muted truncate">Photo attached</span>
                                    <button onClick={() => setPhotoFile(null)} className="p-2 text-faint hover:text-danger" aria-label="Remove photo">
                                        <X size={16} />
                                    </button>
                                </div>
                            ) : (
                                <label className="flex items-center justify-center gap-2 py-3 bg-canvas border border-dashed border-line-strong rounded-xl text-sm font-bold text-muted cursor-pointer hover:bg-sunken transition-colors">
                                    <Camera size={16} /> Add a photo
                                    <input
                                        type="file"
                                        accept="image/*"
                                        capture="environment"
                                        className="hidden"
                                        onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
                                    />
                                </label>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* Action Button */}
            <button 
                onClick={handleFinalAdd}
                className={`w-full py-4 rounded-2xl font-bold shadow-xl flex items-center justify-center gap-2 active:scale-95 transition-all ${isWishlist ? 'bg-danger-solid text-on-solid shadow-danger-solid/20' : 'bg-fill text-on-fill'}`}
            >
                {isWishlist ? <Gift size={20} /> : <Plus size={20} strokeWidth={3} />}
                {isWishlist ? 'Add to Wish List' : 'Add to Library'}
            </button>
        </div>
      );
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4">
      <div className="absolute inset-0 bg-overlay backdrop-blur-sm transition-opacity" onClick={onClose} />
      
      <div className="relative w-full max-w-lg h-[90vh] sm:h-auto bg-canvas rounded-t-[2rem] sm:rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col animate-in slide-in-from-bottom-10 duration-300">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-line flex justify-between items-center bg-surface sticky top-0 z-20">
          <h2 className="text-xl font-extrabold text-ink tracking-tight">{step === 1 ? 'Add Book' : 'Confirm'}</h2>
          <button onClick={onClose} className="p-2 bg-sunken rounded-full text-muted hover:bg-sunken transition-colors" aria-label="Close">
            <X size={20} />
          </button>
        </div>

        {step === 1 ? renderStep1() : renderStep2()}
      </div>
    </div>
  );
}

export default function AddBookModal(props: AddBookModalProps) {
  if (!props.isOpen) return null;
  return (
    <AddBookForm
      key={`${props.initialQuery}|${props.activeReader}|${props.readers.join('|')}`}
      {...props}
    />
  );
}
