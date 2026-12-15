'use client';

import React, { useState, useEffect } from 'react';
import { X, BookOpen, Trash2, Clock, StickyNote, Calendar, Star, Library, Plus, Gift, Tag, BookMarked, Camera } from 'lucide-react';
import { daysBetween } from '@/lib/helpers';
import { READ_MODES } from '@/lib/constants';
import type { Adaptation, AdaptationStatus } from '@/lib/types';
import type { SeedSuggestion } from '@/lib/adaptations-seed';
import AdaptationSection from '@/components/AdaptationSection';

// ISO <-> yyyy-MM-dd for <input type="date">, anchoring rebuilt timestamps at
// local noon so a date edit never shifts across a timezone boundary.
const isoToDateInput = (iso?: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const dateInputToIso = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0).toISOString();
};

/* ... (Interfaces remain the same) ... */
interface DisplayItem {
  id: string | number;
  title: string;
  author: string;
  cover?: string;
  cover_url?: string | null;
  reader?: string;
  timestamp?: string;
  count?: number;
  ownershipStatus?: 'owned' | 'borrowed';
  inWishlist?: boolean;
  rating?: number;
  memo?: string;
  shelves?: string[];
  due_date?: string | null;
}

interface HistoryItem {
  id: string | number;
  title: string;
  author: string;
  reader: string;
  timestamp: string;
  notes?: string;
  started_at?: string | null;
  photo_url?: string | null;
  quote?: string | null;
}

interface ActiveReading {
  id: string | number;
  started_at?: string | null;
}

interface BookDetailModalProps {
  book: DisplayItem | null; 
  history: HistoryItem[];
  onClose: () => void;
  onReadAgain: (book: any, readMode?: string) => void;
  onRemove: (id: string | number) => void;
  onDeleteAsset: (id: string | number, title: string) => void;
  onUpdateStatus: (id: string, status: 'owned' | 'borrowed') => void;
  onUpdateDueDate?: (id: string, due: string | null) => void;
  onUpdateWishlist: (id: string, inWishlist: boolean) => void;
  onUpdateRating: (id: string, rating: number) => void;
  onUpdateMemo: (id: string, memo: string) => void;
  onUpdateShelves: (id: string | number, shelves: string[]) => void;
  onUpdateLogDate: (id: string | number, iso: string) => void;
  allShelves?: string[];
  activeReader?: string;
  activeReading?: ActiveReading | null;
  onStartReading?: (book: { title: string; author: string }, startIso: string) => void;
  onUpdateStartDate?: (logId: string | number, iso: string) => void;
  onFinishReading?: (logId: string | number, finishIso: string, readMode?: string) => void;
  onCancelReading?: (logId: string | number) => void;
  onAddMemory?: (logId: string | number, memory: { quote?: string; file?: File | null }) => void;
  adaptations?: Adaptation[];
  quizAttemptCount?: number;
  onAddAdaptation?: () => void;
  onEditAdaptation?: (adaptation: Adaptation) => void;
  onDeleteAdaptation?: (adaptation: Adaptation) => void;
  onUpdateAdaptationStatus?: (id: string, status: AdaptationStatus) => void;
  onQuickAddAdaptation?: (suggestion: SeedSuggestion) => void;
  onOpenQuiz?: (adaptationId?: string | null) => void;
}

export default function BookDetailModal({
    book, history, onClose, onReadAgain, onRemove, onDeleteAsset,
    onUpdateStatus, onUpdateDueDate, onUpdateWishlist, onUpdateRating, onUpdateMemo, onUpdateShelves,
    onUpdateLogDate, allShelves = [],
    activeReader, activeReading, onStartReading, onUpdateStartDate, onFinishReading, onCancelReading,
    onAddMemory,
    adaptations = [],
    quizAttemptCount = 0,
    onAddAdaptation,
    onEditAdaptation,
    onDeleteAdaptation,
    onUpdateAdaptationStatus,
    onQuickAddAdaptation,
    onOpenQuiz,
}: BookDetailModalProps) {

    const [memo, setMemo] = useState(book?.memo || '');
    const [rating, setRating] = useState(book?.rating || 0);
    const [hoverRating, setHoverRating] = useState(0);
    const [shelves, setShelves] = useState<string[]>(book?.shelves || []);
    const [newShelf, setNewShelf] = useState('');
    // Reading Memories: which history row's add-memory form is open, its inputs,
    // and the full-screen photo overlay.
    const [memoryOpenFor, setMemoryOpenFor] = useState<string | number | null>(null);
    const [memoryQuote, setMemoryQuote] = useState('');
    const [memoryFile, setMemoryFile] = useState<File | null>(null);
    const [photoOverlay, setPhotoOverlay] = useState<string | null>(null);
    const [readMode, setReadMode] = useState<string>('to_child');
    const [finishMode, setFinishMode] = useState<string>('to_child');
    const [showDuePicker, setShowDuePicker] = useState(false);
    const [finishDate, setFinishDate] = useState('');
    const [showStartPicker, setShowStartPicker] = useState(false);
    const [startDate, setStartDate] = useState('');

    useEffect(() => {
        if (book) {
            setMemo(book.memo || '');
            setRating(book.rating || 0);
            setShelves(book.shelves || []);
            setNewShelf('');
            setFinishDate(isoToDateInput(new Date().toISOString()));
            setFinishMode('to_child');
            setShowDuePicker(false);
            setShowStartPicker(false);
            setStartDate(isoToDateInput(new Date().toISOString()));
        }
    }, [book]);

    const commitShelves = (next: string[]) => {
        setShelves(next);
        if (book) onUpdateShelves(book.id, next);
    };
    const addShelf = (raw: string) => {
        const name = raw.trim();
        if (!name) return;
        if (shelves.some(s => s.toLowerCase() === name.toLowerCase())) { setNewShelf(''); return; }
        commitShelves([...shelves, name]);
        setNewShelf('');
    };
    const removeShelf = (name: string) => commitShelves(shelves.filter(s => s !== name));
    // Existing shelves from other books that aren't on this one yet (quick-add).
    const suggestions = allShelves.filter(
        s => !shelves.some(cur => cur.toLowerCase() === s.toLowerCase())
    );

    if (!book) return null;

    const coverImage = book.cover || book.cover_url;
    const totalReads = book.count || history.length || 0;
    const isOwned = book.ownershipStatus === 'owned';

    const handleMemoBlur = () => {
        if (memo !== book.memo) {
            onUpdateMemo(String(book.id), memo);
        }
    };

    return (
        /* STRUCTURAL FIX 1: 
           High Z-Index (z-[9999]) guarantees it sits on top of your app header.
           items-center ensures it doesn't get pushed into the status bar on mobile.
        */
        <>
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
            
            {/* Backdrop */}
            <div 
                className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity" 
                onClick={onClose} 
            />
            
            {/* STRUCTURAL FIX 2: 
               The Card Container is relative.
               We moved overflow-hidden here to round corners, but we DO NOT scroll here yet.
            */}
            <div className="relative w-full max-w-lg max-h-[90vh] bg-white rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col animate-in slide-in-from-bottom-10 duration-300">
                
                {/* STRUCTURAL FIX 3: 
                   The Close Button is now absolutely positioned on the CARD, 
                   so it stays floating even if the content scrolls.
                   z-50 ensures it's clickable above the background image.
                */ }
                <button 
                    onClick={onClose} 
                    className="absolute top-5 right-5 p-2 bg-white/80 backdrop-blur-md rounded-full text-slate-500 hover:bg-white transition-all shadow-sm z-50"
                >
                    <X size={20} />
                </button>

                {/* STRUCTURAL FIX 4: 
                   This is the single scroll container. 
                   Both the Header Background AND the Content Body live inside here.
                   This allows the Body content to overlap the Header without being clipped.
                */}
                <div className="overflow-y-auto w-full h-full custom-scrollbar">
                    
                    {/* Header Background Image */}
                    <div className="h-40 bg-slate-100 relative w-full shrink-0">
                        {coverImage && (
                            <>
                                <img 
                                    src={coverImage} 
                                    className="absolute inset-0 w-full h-full object-cover blur-xl opacity-50 scale-110" 
                                    alt="Background"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-white via-white/40 to-transparent" />
                            </>
                        )}
                    </div>

                    {/* Content Body */}
                    <div className="px-8 pb-8">
                        
                        {/* STRUCTURAL FIX 5: 
                           Header Row (Cover + Text).
                           -mt-10 pulls it UP over the header div.
                           Since they are in the same scroll container, this renders correctly now.
                           z-10 ensures the text/cover sits ON TOP of the header background.
                        */}
                        <div className="relative -mt-10 mb-8 flex items-end gap-6 z-10">
                            {/* Cover Image */}
                            <div className="w-28 aspect-[2/3] shrink-0 bg-white rounded-xl shadow-2xl border-4 border-white overflow-hidden flex items-center justify-center relative">
                                {coverImage ? (
                                    <img src={coverImage} className="w-full h-full object-cover" alt="Cover" /> 
                                ) : (
                                    <BookOpen size={32} className="text-slate-300" />
                                )}
                            </div>

                            {/* Title & Author */}
                            <div className="flex-1 min-w-0 pb-1 text-left">
                                <h2 className="text-2xl font-extrabold text-slate-900 leading-tight mb-1">{book.title}</h2>
                                <p className="text-slate-500 font-bold text-lg">{book.author}</p>
                            </div>
                        </div>

                        {/* Stats & Toggles */}
                        <div className="grid grid-cols-2 gap-4 mb-6">
                            <div className="p-5 bg-slate-50 rounded-3xl border border-slate-100 flex flex-col items-center justify-center gap-1 text-center">
                                <span className="text-3xl font-extrabold text-slate-900">{totalReads}</span>
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Total Reads</span>
                            </div>

                            <div className="p-2 bg-slate-50 rounded-3xl border border-slate-100 flex flex-col justify-center">
                               <div className="flex bg-slate-200/50 p-1 rounded-2xl h-full relative">
                                    <button 
                                        onClick={() => onUpdateStatus(String(book.id), 'owned')}
                                        className={`flex-1 flex flex-col items-center justify-center gap-1 rounded-xl transition-all duration-300 ${isOwned ? 'bg-white shadow-sm text-emerald-600' : 'text-slate-400 hover:text-slate-600'}`}
                                    >
                                        <Library size={18} strokeWidth={2.5} />
                                        <span className="text-[9px] font-bold uppercase tracking-wider">Owned</span>
                                    </button>
                                    <button 
                                        onClick={() => onUpdateStatus(String(book.id), 'borrowed')}
                                        className={`flex-1 flex flex-col items-center justify-center gap-1 rounded-xl transition-all duration-300 ${!isOwned ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-400 hover:text-slate-600'}`}
                                    >
                                        <Clock size={18} strokeWidth={2.5} />
                                        <span className="text-[9px] font-bold uppercase tracking-wider">Borrowed</span>
                                    </button>
                               </div>
                            </div>
                        </div>

                        {/* Due date — only meaningful for a borrowed book. Reveal-then-confirm:
                            the date input only opens the native picker on a direct tap. */}
                        {!isOwned && onUpdateDueDate && (
                            <div className="mb-6 p-4 bg-indigo-50 border border-indigo-100 rounded-2xl">
                                {book.due_date || showDuePicker ? (
                                    <div className="flex items-center gap-2">
                                        <div className="flex items-center gap-2 text-indigo-700 font-bold text-sm shrink-0">
                                            <Clock size={16} /> Return by
                                        </div>
                                        <input
                                            type="date"
                                            value={isoToDateInput(book.due_date)}
                                            min={isoToDateInput(new Date().toISOString())}
                                            onChange={(e) => onUpdateDueDate(String(book.id), e.target.value ? dateInputToIso(e.target.value) : null)}
                                            className="flex-1 min-w-0 bg-white border border-indigo-200 rounded-xl px-3 py-2 text-sm font-bold text-slate-700 focus:outline-none"
                                            aria-label="Due date"
                                        />
                                        {book.due_date && (
                                            <button
                                                onClick={() => { onUpdateDueDate(String(book.id), null); setShowDuePicker(false); }}
                                                className="text-xs font-bold text-slate-400 hover:text-rose-500 shrink-0"
                                            >
                                                Clear
                                            </button>
                                        )}
                                    </div>
                                ) : (
                                    <button
                                        onClick={() => setShowDuePicker(true)}
                                        className="flex items-center gap-2 text-indigo-600 font-bold text-sm"
                                    >
                                        <Clock size={16} /> Set a return date
                                    </button>
                                )}
                            </div>
                        )}

                        {/* Chapter book: start → finish tracking */}
                        {(onStartReading || activeReading) && (
                            <div className="mb-6">
                                {activeReading ? (
                                    <div className="p-4 bg-amber-50 border border-amber-100 rounded-2xl">
                                        <div className="flex items-center justify-between gap-2 mb-3">
                                            <div className="flex items-center gap-2 text-amber-700 font-bold text-sm">
                                                <BookMarked size={16} /> Currently reading{activeReader ? ` · ${activeReader}` : ''}
                                            </div>
                                            <span className="text-xs font-bold text-amber-600 shrink-0">Day {daysBetween(activeReading.started_at, new Date().toISOString())}</span>
                                        </div>
                                        <div className="flex items-center gap-2 mb-3">
                                            <span className="text-xs font-bold text-slate-500">Started</span>
                                            <input
                                                type="date"
                                                value={isoToDateInput(activeReading.started_at)}
                                                max={isoToDateInput(new Date().toISOString())}
                                                onChange={(e) => e.target.value && onUpdateStartDate?.(activeReading.id, dateInputToIso(e.target.value))}
                                                className="text-xs font-bold text-slate-700 bg-transparent border-0 p-0 focus:outline-none cursor-pointer"
                                                aria-label="Start date"
                                            />
                                        </div>
                                        <div className="flex gap-1 p-1 bg-amber-100/60 rounded-xl mb-2">
                                            {READ_MODES.map(m => (
                                                <button key={m.id} onClick={() => setFinishMode(m.id)} className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition-all ${finishMode === m.id ? 'bg-white shadow-sm text-slate-900' : 'text-amber-700/70 hover:text-amber-800'}`}>
                                                    <span>{m.emoji}</span><span>{m.short}</span>
                                                </button>
                                            ))}
                                        </div>
                                        <div className="flex gap-2 items-center">
                                            <input
                                                type="date"
                                                value={finishDate}
                                                min={isoToDateInput(activeReading.started_at)}
                                                max={isoToDateInput(new Date().toISOString())}
                                                onChange={(e) => setFinishDate(e.target.value)}
                                                className="flex-1 bg-white border border-amber-200 rounded-xl px-3 py-2.5 text-sm font-bold text-slate-700 focus:outline-none"
                                            />
                                            <button
                                                onClick={() => finishDate && onFinishReading?.(activeReading.id, dateInputToIso(finishDate), finishMode)}
                                                className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-bold active:scale-95 transition-transform"
                                            >
                                                Finish
                                            </button>
                                        </div>
                                        <button onClick={() => onCancelReading?.(activeReading.id)} className="mt-2 text-xs font-bold text-slate-400 hover:text-rose-500">
                                            Cancel tracking
                                        </button>
                                    </div>
                                ) : showStartPicker ? (
                                    <div className="p-4 bg-amber-50 border border-amber-100 rounded-2xl">
                                        <div className="flex items-center gap-2 text-amber-700 font-bold text-sm mb-3">
                                            <BookMarked size={16} /> When did you start?
                                        </div>
                                        <div className="flex gap-2 items-center">
                                            <input
                                                type="date"
                                                value={startDate}
                                                max={isoToDateInput(new Date().toISOString())}
                                                onChange={(e) => e.target.value && setStartDate(e.target.value)}
                                                className="flex-1 bg-white border border-amber-200 rounded-xl px-3 py-2.5 text-sm font-bold text-slate-700 focus:outline-none"
                                                aria-label="Start date"
                                            />
                                            <button
                                                onClick={() => {
                                                    if (!startDate) return;
                                                    onStartReading?.({ title: book.title, author: book.author }, dateInputToIso(startDate));
                                                    setShowStartPicker(false);
                                                }}
                                                className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-bold active:scale-95 transition-transform"
                                            >
                                                Start
                                            </button>
                                        </div>
                                        <button onClick={() => setShowStartPicker(false)} className="mt-2 text-xs font-bold text-slate-400 hover:text-slate-600">
                                            Cancel
                                        </button>
                                    </div>
                                ) : (
                                    <button
                                        onClick={() => setShowStartPicker(true)}
                                        className="w-full py-3 rounded-2xl bg-amber-50 text-amber-700 border border-amber-100 font-bold text-sm flex items-center justify-center gap-2 hover:bg-amber-100 transition-colors"
                                    >
                                        <BookMarked size={16} /> Start as chapter book
                                    </button>
                                )}
                            </div>
                        )}

                        {/* STARS */}
                        <div className="flex items-center justify-center mb-8">
                            <div className="flex gap-1">
                                {[1, 2, 3, 4, 5].map((star) => (
                                    <button
                                        key={star}
                                        onMouseEnter={() => setHoverRating(star)}
                                        onMouseLeave={() => setHoverRating(0)}
                                        onClick={() => { setRating(star); onUpdateRating(String(book.id), star); }}
                                        className="focus:outline-none transition-transform active:scale-90 p-1"
                                    >
                                        <Star 
                                            size={32} 
                                            fill={(hoverRating || rating) >= star ? "#fbbf24" : "none"} 
                                            className={(hoverRating || rating) >= star ? "text-amber-400" : "text-slate-300"} 
                                            strokeWidth={(hoverRating || rating) >= star ? 0 : 2}
                                        />
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Registry Button */}
                        {!isOwned && (
                            <button 
                                onClick={() => {
                                    onUpdateWishlist(String(book.id), !book.inWishlist);
                                    onClose();
                                }}
                                className={`w-full mb-8 py-3 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 transition-colors ${book.inWishlist ? 'bg-rose-100 text-rose-600 border border-rose-200 hover:bg-rose-200' : 'bg-indigo-50 text-indigo-600 border border-indigo-100 hover:bg-indigo-100'}`}
                            >
                                <Gift size={18} />
                                {book.inWishlist ? 'Remove from Wish List' : 'Add to Wish List'}
                            </button>
                        )}
                        
                        {/* Memo */}
                        <div className="mb-8">
                            <label className="flex items-center gap-2 text-xs font-extrabold text-slate-400 uppercase tracking-widest mb-2">
                                <StickyNote size={14} />
                                Book Memory
                            </label>
                            <textarea 
                                className="w-full bg-yellow-50/50 border border-yellow-100 rounded-xl p-4 text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-yellow-400/50 transition-all resize-none leading-relaxed"
                                placeholder="e.g. Grandma gave this to Leo for his 3rd birthday..."
                                rows={3}
                                value={memo}
                                onChange={(e) => setMemo(e.target.value)}
                                onBlur={handleMemoBlur}
                            />
                        </div>

                        {/* Shelves */}
                        <div className="mb-8">
                            <label className="flex items-center gap-2 text-xs font-extrabold text-slate-400 uppercase tracking-widest mb-2">
                                <Tag size={14} />
                                Shelves
                            </label>
                            {shelves.length > 0 && (
                                <div className="flex flex-wrap gap-2 mb-3">
                                    {shelves.map(s => (
                                        <span key={s} className="flex items-center gap-1.5 bg-slate-900 text-white text-xs font-bold rounded-full pl-3 pr-2 py-1.5">
                                            {s}
                                            <button onClick={() => removeShelf(s)} className="hover:text-rose-300" aria-label={`Remove ${s}`}>
                                                <X size={12} strokeWidth={3} />
                                            </button>
                                        </span>
                                    ))}
                                </div>
                            )}
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    value={newShelf}
                                    onChange={(e) => setNewShelf(e.target.value)}
                                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addShelf(newShelf); } }}
                                    placeholder="Add a shelf, e.g. Bedtime"
                                    className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-900/20 transition-all"
                                />
                                <button onClick={() => addShelf(newShelf)} disabled={!newShelf.trim()} className="px-4 rounded-xl bg-slate-900 text-white font-bold text-sm disabled:opacity-40 active:scale-95 transition-all">
                                    Add
                                </button>
                            </div>
                            {suggestions.length > 0 && (
                                <div className="flex flex-wrap gap-2 mt-3">
                                    {suggestions.map(s => (
                                        <button key={s} onClick={() => addShelf(s)} className="flex items-center gap-1 bg-white border border-slate-200 text-slate-500 text-xs font-bold rounded-full px-3 py-1.5 hover:border-slate-400 hover:text-slate-700 transition-colors">
                                            <Plus size={12} strokeWidth={3} /> {s}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Read Then Watch: adaptations + kid quiz */}
                        {onAddAdaptation && onEditAdaptation && onDeleteAdaptation && onUpdateAdaptationStatus && onQuickAddAdaptation && onOpenQuiz && (
                            <AdaptationSection
                                bookTitle={book.title}
                                adaptations={adaptations}
                                quizAttemptCount={quizAttemptCount}
                                onAddAdaptation={onAddAdaptation}
                                onEditAdaptation={onEditAdaptation}
                                onDeleteAdaptation={onDeleteAdaptation}
                                onUpdateStatus={onUpdateAdaptationStatus}
                                onQuickAddSuggestion={onQuickAddAdaptation}
                                onOpenQuiz={onOpenQuiz}
                            />
                        )}

                        {/* History */}
                        <div>
                            <label className="flex items-center gap-2 text-xs font-extrabold text-slate-400 uppercase tracking-widest mb-4">
                                <Calendar size={14} />
                                Reading History
                            </label>
                            
                            <div className="space-y-3">
                                {history.length > 0 ? (
                                    history.map((log) => {
                                      const hasMemory = !!(log.photo_url || log.quote);
                                      return (
                                        <div key={log.id} className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-xs font-bold shrink-0">
                                                        {log.reader?.charAt(0) || 'R'}
                                                    </div>
                                                    <div>
                                                        <input
                                                            type="date"
                                                            value={isoToDateInput(log.timestamp)}
                                                            max={isoToDateInput(new Date().toISOString())}
                                                            onChange={(e) => e.target.value && onUpdateLogDate(log.id, dateInputToIso(e.target.value))}
                                                            className="text-sm font-bold text-slate-900 bg-transparent border-0 p-0 focus:outline-none cursor-pointer"
                                                            aria-label="Date read"
                                                        />
                                                        {log.started_at && (
                                                            <p className="text-[11px] font-bold text-amber-600">Read over {daysBetween(log.started_at, log.timestamp)} days</p>
                                                        )}
                                                        {log.notes && <p className="text-xs text-slate-500 italic">"{log.notes}"</p>}
                                                    </div>
                                                </div>
                                                <button onClick={() => onRemove(log.id)} className="text-slate-300 hover:text-red-400 p-2">
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>

                                            {hasMemory && (
                                                <div className="mt-2 pl-11 flex items-start gap-3">
                                                    {log.photo_url && (
                                                        <button onClick={() => setPhotoOverlay(log.photo_url!)} className="shrink-0" aria-label="View photo">
                                                            <img src={log.photo_url} className="w-12 h-12 rounded-lg object-cover" alt="Memory" />
                                                        </button>
                                                    )}
                                                    {log.quote && <p className="text-sm italic text-slate-600 leading-snug">&ldquo;{log.quote}&rdquo;</p>}
                                                </div>
                                            )}

                                            {!hasMemory && onAddMemory && (
                                                memoryOpenFor === log.id ? (
                                                    <div className="mt-2 pl-11 space-y-2">
                                                        <input
                                                            type="text"
                                                            value={memoryQuote}
                                                            onChange={(e) => setMemoryQuote(e.target.value)}
                                                            placeholder="A funny thing they said…"
                                                            className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-slate-900/20"
                                                        />
                                                        {memoryFile ? (
                                                            <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                                                                <img src={URL.createObjectURL(memoryFile)} className="w-8 h-8 rounded object-cover" alt="preview" /> Photo attached
                                                                <button onClick={() => setMemoryFile(null)} className="text-slate-400 hover:text-rose-500" aria-label="Remove photo"><X size={14} /></button>
                                                            </div>
                                                        ) : (
                                                            <label className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 cursor-pointer">
                                                                <Camera size={14} /> Add a photo
                                                                <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => setMemoryFile(e.target.files?.[0] || null)} />
                                                            </label>
                                                        )}
                                                        <div className="flex gap-2">
                                                            <button
                                                                disabled={!memoryQuote.trim() && !memoryFile}
                                                                onClick={() => { onAddMemory(log.id, { quote: memoryQuote, file: memoryFile }); setMemoryOpenFor(null); }}
                                                                className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold disabled:opacity-40 active:scale-95 transition-all"
                                                            >
                                                                Save
                                                            </button>
                                                            <button onClick={() => setMemoryOpenFor(null)} className="px-3 py-1.5 text-xs font-bold text-slate-400 hover:text-slate-600">Cancel</button>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <button onClick={() => { setMemoryOpenFor(log.id); setMemoryQuote(''); setMemoryFile(null); }} className="mt-1 ml-11 inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-700">
                                                        <Plus size={12} strokeWidth={3} /> memory
                                                    </button>
                                                )
                                            )}
                                        </div>
                                      );
                                    })
                                ) : (
                                    <div className="text-center py-6 border-2 border-dashed border-slate-100 rounded-xl">
                                        <p className="text-xs text-slate-400 font-bold">No logs yet.</p>
                                    </div>
                                )}
                            </div>
                        </div>
                        
                        {/* Actions */}
                        <div className="mt-8 space-y-4">
                            <div>
                                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 block">Who's reading it this time?</label>
                                <div className="flex p-1 bg-slate-100 rounded-2xl">
                                    {READ_MODES.map(m => (
                                        <button key={m.id} onClick={() => setReadMode(m.id)} className={`flex-1 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-all ${readMode === m.id ? 'bg-white shadow-sm text-slate-900' : 'text-slate-400 hover:text-slate-600'}`}>
                                            <span>{m.emoji}</span> {m.short}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <button onClick={() => onReadAgain(book, readMode)} className="w-full py-4 bg-slate-900 text-white font-bold rounded-2xl shadow-xl hover:bg-slate-800 active:scale-[0.98] transition-all flex items-center justify-center gap-2">
                                <Plus size={20} strokeWidth={3} />
                                Log Another Read
                            </button>
                            
                            <button onClick={() => { onDeleteAsset(book.id, book.title); onClose(); }} className="w-full text-red-400 text-xs font-bold hover:text-red-600 flex items-center justify-center gap-2 py-2 transition-colors">
                                <Trash2 size={14} /> Delete Book Asset
                            </button>
                        </div>

                    </div>
                </div>
            </div>
        </div>
        {photoOverlay && (
            <div className="fixed inset-0 z-[10000] bg-black/90 flex items-center justify-center p-4" onClick={() => setPhotoOverlay(null)}>
                <img src={photoOverlay} className="max-w-full max-h-full rounded-2xl" alt="Memory" />
            </div>
        )}
        </>
    );
}
