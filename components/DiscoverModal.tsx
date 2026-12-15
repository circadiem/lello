'use client';

import React, { useState } from 'react';
import { Sparkles, X, Search, BookOpen, Plus, Gift, Check, Loader2, ArrowRight } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

interface Recommendation {
    title: string;
    author: string;
    reason: string;
    added?: boolean; // UI state
}

interface DiscoverModalProps {
    isOpen: boolean;
    onClose: () => void;
    onAddBook: (title: string, author: string, status: 'owned' | 'wishlist') => void;
    userId: string;
}

export default function DiscoverModal({ isOpen, onClose, onAddBook, userId }: DiscoverModalProps) {
    const [query, setQuery] = useState('');
    const [loading, setLoading] = useState(false);
    const [results, setResults] = useState<Recommendation[]>([]);
    const [view, setView] = useState<'input' | 'results'>('input');

    if (!isOpen) return null;

    const handleSearch = async () => {
        if (!query.trim()) return;
        setLoading(true);
        setResults([]); // Clear previous

        try {
            // Get the logged-in user's access token to authenticate the request.
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) {
                alert('Please log in again.');
                setLoading(false);
                return;
            }

            const res = await fetch('/api/recommend', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${session.access_token}`,
                },
                body: JSON.stringify({ query }), // userId no longer sent — server derives it
            });
            const data = await res.json();

            if (data.success) {
                setResults(data.recommendations);
                setView('results');
            } else {
                alert(data.error || 'The Librarian is taking a nap. Try again.');
            }
        } catch (e) {
            console.error(e);
            alert('The Librarian is taking a nap. Try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleQuickAdd = (index: number, status: 'owned' | 'wishlist') => {
        const book = results[index];
        onAddBook(book.title, book.author, status);
        
        // Mark visually as added
        const newResults = [...results];
        newResults[index].added = true;
        setResults(newResults);
    };

    return (
        <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center sm:p-4">
            <div className="absolute inset-0 bg-overlay backdrop-blur-sm transition-opacity" onClick={onClose} />
            
            <div className="relative w-full max-w-lg bg-canvas rounded-t-[2.5rem] sm:rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[85vh] animate-in slide-in-from-bottom-10 duration-300">
                
                {/* Header */}
                <div className="px-6 py-5 bg-surface border-b border-line flex justify-between items-center">
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-discover flex items-center justify-center text-on-solid shadow-sm">
                            <Sparkles size={14} />
                        </div>
                        <span className="font-extrabold text-ink tracking-tight">AI Librarian</span>
                    </div>
                    <button onClick={onClose} className="p-2 bg-sunken rounded-full text-faint hover:bg-sunken transition-colors">
                        <X size={18} />
                    </button>
                </div>

                {/* Content */}
                <div className="p-6 overflow-y-auto flex-1">
                    
                    {view === 'input' && (
                        <div className="space-y-6">
                            <div className="text-center py-6">
                                <h2 className="text-2xl font-extrabold text-ink mb-2">What are we reading next?</h2>
                                <p className="text-muted font-medium text-sm">
                                    I analyze your <strong>Heavy Rotation</strong> to find books your kids will actually love.
                                </p>
                            </div>

                            <textarea 
                                autoFocus
                                className="w-full h-32 bg-surface border border-line-strong rounded-2xl p-4 text-ink font-medium focus:outline-none focus:ring-2 focus:ring-info resize-none shadow-sm"
                                placeholder="e.g. 'Funny books about space' or 'Books for a refined 5-year-old palette'"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                            />

                            <button 
                                disabled={loading || !query.trim()}
                                onClick={handleSearch}
                                className="w-full py-4 bg-fill text-on-fill font-bold rounded-2xl shadow-xl flex items-center justify-center gap-2 active:scale-95 transition-transform disabled:opacity-70"
                            >
                                {loading ? <Loader2 className="animate-spin" /> : <Sparkles size={18} />}
                                {loading ? 'Thinking...' : 'Get Recommendations'}
                            </button>
                        </div>
                    )}

                    {view === 'results' && (
                        <div className="space-y-4">
                            <div className="flex justify-between items-center mb-2">
                                <p className="text-xs font-bold text-faint uppercase tracking-widest">Top Picks</p>
                                <button onClick={() => setView('input')} className="text-xs font-bold text-info hover:underline">Ask again</button>
                            </div>

                            {results.map((book, i) => (
                                <div key={i} className="bg-surface p-4 rounded-3xl border border-line shadow-sm">
                                    <div className="mb-3">
                                        <h3 className="font-extrabold text-lg text-ink leading-tight">{book.title}</h3>
                                        <p className="text-xs font-bold text-faint uppercase">{book.author}</p>
                                    </div>
                                    
                                    <div className="p-3 bg-info-soft rounded-xl mb-4">
                                        <p className="text-xs font-medium text-info leading-relaxed">
                                            <Sparkles size={10} className="inline mr-1 text-info" />
                                            {book.reason}
                                        </p>
                                    </div>

                                    <div className="flex gap-2">
                                        {book.added ? (
                                            <div className="w-full py-3 bg-good-soft text-good font-bold text-xs rounded-xl flex items-center justify-center gap-2">
                                                <Check size={14} /> Added
                                            </div>
                                        ) : (
                                            <>
                                                <button onClick={() => handleQuickAdd(i, 'owned')} className="flex-1 py-3 bg-sunken hover:bg-sunken text-ink font-bold text-xs rounded-xl transition-colors">
                                                    + Library
                                                </button>
                                                <button onClick={() => handleQuickAdd(i, 'wishlist')} className="flex-1 py-3 bg-surface border border-line-strong hover:bg-canvas text-info font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-1">
                                                    <Gift size={14} /> Wish List
                                                </button>
                                            </>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
