'use client';

import React, { useState } from 'react';
import { Share2, Check, BookOpen, Star, StickyNote, Gift, ChevronRight, Clock, Film } from 'lucide-react';
import CoverImage from '@/components/CoverImage';
import { getLastName, dueInDays } from '@/lib/helpers';
import { OCCASIONS } from '@/lib/constants';
import { findSeedAdaptations, isSameBookTitle } from '@/lib/adaptations-seed';
import { alsoALabel, screenKind } from '@/lib/adaptationMatch';
import type { Adaptation, AdaptationMediaType, Book, DisplayItem } from '@/lib/types';

interface LibraryViewProps {
  library: Book[];
  adaptations?: Adaptation[];
  uniqueShelves: string[];
  userId: string;
  onSelectBook: (item: DisplayItem) => void;
  onUpdateOccasion: (id: string, occasion: string | null) => void;
  focusFilter?: { id: string; nonce: number } | null;
}

// Small "due in N days / overdue" chip for a borrowed book.
function DueChip({ due }: { due: string }) {
    const days = dueInDays(due);
    if (days === null) return null;
    const tone = days < 0 ? 'bg-danger-soft text-danger' : days <= 3 ? 'bg-accent-soft text-accent-ink' : 'bg-sunken text-muted';
    const label = days < 0 ? `${Math.abs(days)}d overdue` : days === 0 ? 'Due today' : `Due in ${days}d`;
    return (
        <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold flex items-center gap-1 shrink-0 ${tone}`}>
            <Clock size={9} /> {label}
        </span>
    );
}

export default function LibraryView({ library, adaptations = [], uniqueShelves, userId, onSelectBook, onUpdateOccasion, focusFilter }: LibraryViewProps) {
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState('owned');
    const [copied, setCopied] = useState(false);
    const [appliedFocus, setAppliedFocus] = useState<number | undefined>(undefined);
    // Home's "books due" nudge bumps a nonce. Apply that filter during render
    // so we don't sync state from an effect.
    if (focusFilter && focusFilter.nonce !== appliedFocus) {
        setAppliedFocus(focusFilter.nonce);
        setFilter(focusFilter.id);
    }

    const handleShareRegistry = () => {
        const url = `${window.location.origin}/registry/${userId}`;
        navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const getBookAdaptations = (book: Book) =>
        adaptations.filter(
            (a) => a.library_id === book.id || isSameBookTitle(a.book_title, book.title)
        );

    const screenTypesFor = (book: Book): AdaptationMediaType[] => {
        const saved = getBookAdaptations(book);
        if (saved.length > 0) return saved.map((a) => a.media_type);
        return findSeedAdaptations(book.title).map((item) => item.media_type);
    };

    const filters = [
        { id: 'owned', label: 'Library' },
        { id: 'wishlist', label: 'Wish List' },
        { id: 'borrowed', label: 'Borrowed' },
        { id: 'has-adaptation', label: 'Has adaptation' },
        ...uniqueShelves.map(s => ({ id: s, label: s }))
    ];

    // Filter Logic
    const filteredBooks: Book[] = library.filter(book => {
        const safeTitle = (book.title || '').toLowerCase();
        const safeAuthor = (book.author || '').toLowerCase();
        const searchLower = search.toLowerCase();
        const matchesSearch = safeTitle.includes(searchLower) || safeAuthor.includes(searchLower);
        let matchesFilter = false;

        if (filter === 'owned') matchesFilter = book.ownership_status === 'owned' || (!book.ownership_status && !book.in_wishlist);
        else if (filter === 'borrowed') matchesFilter = book.ownership_status === 'borrowed';
        else if (filter === 'wishlist') matchesFilter = book.in_wishlist === true;
        else if (filter === 'has-adaptation') matchesFilter = screenTypesFor(book).length > 0;
        else matchesFilter = book.shelves?.includes(filter) || false;

        return matchesSearch && matchesFilter;
    }).sort((a, b) => (getLastName(a.author || '').localeCompare(getLastName(b.author || ''))));

    // Grouping
    const groupedBooks = filteredBooks.reduce((groups, book) => {
        const lastName = getLastName(book.author || 'Unknown');
        const letter = lastName.charAt(0).toUpperCase();
        if (!groups[letter]) groups[letter] = [];
        groups[letter].push(book);
        return groups;
    }, {} as Record<string, Book[]>);

    const sortedKeys = Object.keys(groupedBooks).sort();

    return (
        <div className="animate-in fade-in slide-in-from-right-8 duration-300 pb-20">
            <div className="flex justify-between items-center pt-4 mb-4">
                <h1 className="text-4xl font-extrabold tracking-tight">Library</h1>
                {filter === 'wishlist' && (
                    <button
                        onClick={handleShareRegistry}
                        className="px-4 py-2 bg-info-soft text-info rounded-full text-xs font-bold uppercase tracking-wide flex items-center gap-2 active:scale-95 transition-all"
                    >
                        {copied ? <Check size={14} /> : <Share2 size={14} />}
                        {copied ? 'Copied!' : 'Share wish list'}
                    </button>
                )}
            </div>
            {filter === 'wishlist' && (
                <p className="text-sm font-medium text-muted -mt-2 mb-4">This link shows wish-list books and first names.</p>
            )}

            <div className="flex items-center gap-2 overflow-x-auto pb-4 -mx-6 px-6 no-scrollbar">
                {filters.map(f => (
                    <button
                        key={f.id}
                        onClick={() => setFilter(f.id)}
                        className={`px-5 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all border ${
                            filter === f.id
                            ? 'bg-fill text-on-fill border-fill shadow-lg shadow-fill/15'
                            : 'bg-surface text-muted border-line-strong hover:border-line-strong'
                        }`}
                    >
                        {f.label}
                    </button>
                ))}
            </div>

            <input type="text" placeholder="Search..." className="w-full bg-surface border border-line-strong rounded-2xl pl-4 pr-4 py-4 mb-4" value={search} onChange={(e) => setSearch(e.target.value)} />

            <div className="space-y-8">
                {filter === 'has-adaptation' && sortedKeys.length === 0 && (
                    <div className="bg-surface rounded-[2rem] border border-line p-6 text-center space-y-4">
                        <div className="w-12 h-12 rounded-2xl bg-info-soft text-info flex items-center justify-center mx-auto">
                            <Film size={22} />
                        </div>
                        <div>
                            <p className="font-bold text-ink text-sm">No screen versions on this shelf</p>
                            <p className="text-xs text-muted mt-1">
                                Books that match the starter catalog, or that you save a movie or show for, show up here.
                            </p>
                        </div>
                    </div>
                )}
                {sortedKeys.map(letter => (
                    <div key={letter}>
                        <h2 className="text-sm font-extrabold text-faint mb-4 px-2 sticky top-20">{letter}</h2>
                        <div className="space-y-3">
                            {groupedBooks[letter].map((book: Book) => (
                              <div key={book.id || `temp-${book.title}`}>
                                <button
                                    onClick={() => onSelectBook({ ...book, cover: book.cover_url || undefined, ownershipStatus: book.ownership_status, shelves: book.shelves, inWishlist: book.in_wishlist, rating: book.rating, memo: book.memo || undefined })}
                                    className="w-full bg-surface p-3 rounded-[1.5rem] shadow-sm border border-line flex items-center gap-4 text-left group active:scale-[0.99] transition-transform"
                                >
                                    <div className="w-12 h-16 shrink-0 bg-sunken rounded-xl overflow-hidden shadow-inner flex items-center justify-center text-faint">
                                        {book.cover_url ? <CoverImage src={book.cover_url} alt="" className="w-full h-full object-cover" /> : <BookOpen size={20} />}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2">
                                            <p className="font-bold text-ink truncate">{book.title}</p>
                                            {/* Rating Stars (Mini) */}
                                            {book.rating > 0 && (
                                                <div className="flex">
                                                    {[...Array(book.rating)].map((_, i) => (
                                                        <Star key={i} size={8} className="text-star fill-star" />
                                                    ))}
                                                </div>
                                            )}
                                            {/* Tag Badges */}
                                            {book.shelves && book.shelves.length > 0 && (
                                                <div className="flex -space-x-1">
                                                    {book.shelves.slice(0,2).map(s => (
                                                        <div key={s} className="w-2 h-2 rounded-full bg-info ring-2 ring-surface" />
                                                    ))}
                                                </div>
                                            )}
                                            {filter === 'all' && book.ownership_status === 'borrowed' && (<div className="px-1.5 py-0.5 bg-info-soft rounded-md"><StickyNote size={10} className="text-info" /></div>)}
                                            {(filter === 'all' || filter === 'wishlist') && book.in_wishlist && (<div className="px-1.5 py-0.5 bg-accent-soft rounded-md"><Gift size={10} className="text-accent-ink" /></div>)}
                                            {(() => {
                                                const types = screenTypesFor(book);
                                                if (types.length === 0) return null;
                                                const hasWatched = getBookAdaptations(book).some((a) => a.status === 'watched');
                                                const label = hasWatched ? 'Watched' : alsoALabel(screenKind(types));
                                                return (
                                                    <span
                                                        className={`px-1.5 py-0.5 rounded-md flex items-center gap-1 shrink-0 text-[10px] font-bold ${hasWatched ? 'bg-good-soft text-good' : 'bg-accent-soft text-accent-ink'}`}
                                                        title={label}
                                                    >
                                                        <Film size={10} /> {label}
                                                    </span>
                                                );
                                            })()}
                                            {book.ownership_status === 'borrowed' && book.due_date && <DueChip due={book.due_date} />}
                                        </div>
                                        <p className="text-xs text-muted font-medium truncate">{book.author}</p>
                                    </div>
                                    <ChevronRight size={20} className="text-faint group-hover:text-faint" />
                                </button>

                                {/* Wishlist meta: gift status + occasion picker */}
                                {filter === 'wishlist' && book.in_wishlist && (
                                    <div className="flex items-center gap-2 px-3 pt-2 flex-wrap">
                                        {book.purchased_at ? (
                                            <span className="px-2.5 py-1 bg-good-soft text-good rounded-lg text-[10px] font-bold flex items-center gap-1">
                                                🎁 Purchased{book.purchased_by ? ` by ${book.purchased_by}` : ''}
                                            </span>
                                        ) : (
                                            OCCASIONS.map(o => (
                                                <button
                                                    key={o}
                                                    onClick={() => onUpdateOccasion(book.id, book.occasion === o ? null : o)}
                                                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all border ${
                                                        book.occasion === o
                                                        ? 'bg-info-solid text-on-solid border-info-solid'
                                                        : 'bg-surface text-faint border-line-strong'
                                                    }`}
                                                >
                                                    {o}
                                                </button>
                                            ))
                                        )}
                                    </div>
                                )}
                              </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
