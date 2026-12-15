'use client';

import React, { useState } from 'react';
import { BookOpen, Plus, Film, MessageCircleHeart, ChevronDown, ChevronUp } from 'lucide-react';
import ReadingChart from '@/components/ReadingChart';
import CoverImage from '@/components/CoverImage';
import MemoryPhoto from '@/components/MemoryPhoto';
import { READ_MODES } from '@/lib/constants';
import { isSameBookTitle } from '@/lib/adaptations-seed';
import { goalProgress } from '@/lib/goals';
import type { HistoryGroupItem } from '@/hooks/useStats';
import type { Adaptation, DisplayItem, Quiz, QuizAttempt, ReadingLog } from '@/lib/types';

interface HistoryViewProps {
  stats: { dailyCount: number; weeklyCount: number; goals: { daily: number | null; weekly: number | null }; readerLog: ReadingLog[] };
  chartData: { day: string, count: number, isToday: boolean }[];
  activeReader: string;
  groupedHistory: { today: HistoryGroupItem[]; yesterday: HistoryGroupItem[]; week: HistoryGroupItem[]; older: HistoryGroupItem[] };
  adaptations?: Adaptation[];
  quizzes?: Quiz[];
  quizAttempts?: QuizAttempt[];
  onSelectBook: (item: DisplayItem) => void;
  onQuickAdd: (e: React.MouseEvent, item: HistoryGroupItem) => void;
  onOpenGoal: (type: 'daily' | 'weekly') => void;
}

export default function HistoryView({
  stats, chartData, activeReader, groupedHistory,
  adaptations = [], quizzes = [], quizAttempts = [],
  onSelectBook, onQuickAdd, onOpenGoal,
}: HistoryViewProps) {
    const dailyGoal = stats.goals.daily == null ? null : goalProgress(stats.dailyCount, stats.goals.daily);
    const weeklyGoal = stats.goals.weekly == null ? null : goalProgress(stats.weeklyCount, stats.goals.weekly);
    const isDailyGoalMet = dailyGoal?.met ?? false;
    const isWeeklyGoalMet = weeklyGoal?.met ?? false;

    const [feedFilter, setFeedFilter] = useState<'all' | 'memories'>('all');
    const [expandedAttemptId, setExpandedAttemptId] = useState<string | null>(null);
    const memories = stats.readerLog
        .filter((l) => l.photo_url || l.quote)
        .sort((a, b) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime());

    const hasWatchedAdaptation = (bookTitle: string) =>
        adaptations.some(
            (a) => a.status === 'watched' && isSameBookTitle(a.book_title, bookTitle)
        );

    const quizById = new Map(quizzes.map((q) => [q.id, q]));
    const recentQuizAttempts = quizAttempts
        .filter((attempt) => !activeReader || attempt.reader_name === activeReader)
        .sort(
            (a, b) =>
                new Date(b.completed_at || 0).getTime() -
                new Date(a.completed_at || 0).getTime()
        )
        .slice(0, 5);

    const renderBookList = (items: HistoryGroupItem[], title: string) => (
        <div className="mb-6">
            <h3 className="text-[10px] font-extrabold tracking-widest text-faint uppercase mb-3 pl-2">{title}</h3>
            <div className="space-y-3">
                {items.map((item) => (
                    <div key={item.id} className="w-full bg-surface p-4 rounded-[2rem] border border-line flex items-center justify-between shadow-sm">
                        <button onClick={() => onSelectBook(item)} className="flex items-center gap-4 flex-1 text-left">
                            <div className={`w-12 h-12 rounded-full bg-good-soft flex items-center justify-center text-good border border-good-line shadow-sm shrink-0 overflow-hidden ${item.read_mode === 'by_child' ? 'ring-2 ring-star' : ''}`}>
                                {item.cover ? <CoverImage src={item.cover} alt="" className="w-full h-full object-cover" /> : <BookOpen size={20} />}
                            </div>
                            <div className="flex-1 min-w-0 pr-2">
                                <p className="font-bold text-ink line-clamp-1 flex items-center gap-1.5">
                                    <span className="truncate">{item.title}</span>
                                    {item.read_mode && item.read_mode !== 'to_child' && (
                                        <span className="shrink-0">{READ_MODES.find(m => m.id === item.read_mode)?.emoji}</span>
                                    )}
                                    {hasWatchedAdaptation(item.title) && (
                                        <span
                                            className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-good-soft text-good shrink-0"
                                            title="Watched screen adaptation"
                                        >
                                            <Film size={11} />
                                        </span>
                                    )}
                                </p>
                                <p className="text-xs text-muted font-medium line-clamp-1">{item.author}</p>
                            </div>
                        </button>
                        <div className="flex items-center gap-3">
                            {item.dailyCount > 1 && (<span className="font-mono-tabular font-bold text-faint text-sm">{item.dailyCount}x</span>)}
                            <button onClick={(e) => onQuickAdd(e, item)} className="w-10 h-10 rounded-full bg-sunken flex items-center justify-center text-ink hover:bg-fill hover:text-on-fill transition-all active:scale-90"><Plus size={18} strokeWidth={3} /></button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );

    return (
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20">
            <h1 className="text-4xl font-extrabold tracking-tight pt-4 mb-6">Activity</h1>
            <div className="flex items-center gap-2 mb-6">
                {(['all', 'memories'] as const).map(f => (
                    <button key={f} onClick={() => setFeedFilter(f)} className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all border ${feedFilter === f ? 'bg-fill text-on-fill border-fill shadow-lg shadow-fill/15' : 'bg-surface text-muted border-line-strong'}`}>{f === 'all' ? 'All' : 'Memories'}</button>
                ))}
            </div>
            {feedFilter === 'memories' ? (
                memories.length > 0 ? (
                    <div className="space-y-4">
                        {memories.map((m) => (
                            <div key={m.id} className="bg-surface rounded-[2rem] border border-line shadow-sm overflow-hidden">
                                {m.photo_url && <MemoryPhoto stored={m.photo_url} className="w-full aspect-[4/3] object-cover" alt={`Memory from ${m.book_title}`} />}
                                <div className="p-5">
                                    {m.quote && <p className="text-lg italic text-ink-soft leading-snug mb-3" style={{ fontFamily: 'Georgia, serif' }}>&ldquo;{m.quote}&rdquo;</p>}
                                    <p className="text-xs font-bold text-faint">{m.book_title} · {m.reader_name} · {m.timestamp ? new Date(m.timestamp).toLocaleDateString() : ''}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-12 px-6 text-faint text-sm font-medium">Capture the funny moments — add a photo or quote when you log a read.</div>
                )
            ) : (<>
            <ReadingChart data={chartData} />
            <div className="space-y-4 mb-8">
                <button onClick={() => onOpenGoal('daily')} className={`w-full text-left p-6 rounded-[2.5rem] shadow-sm border transition-all duration-500 relative overflow-hidden active:scale-[0.98] ${isDailyGoalMet ? 'bg-good-solid text-on-solid border-transparent shadow-xl shadow-good-solid/15' : 'bg-surface text-ink border-line'}`}>
                    {dailyGoal == null ? (
                      <div><p className="text-[10px] font-bold uppercase tracking-widest text-faint">Daily Goal</p><p className="text-xl font-bold">Not set yet</p></div>
                    ) : (
                      <><div className="flex justify-between items-start mb-1 relative z-10"><div className="space-y-0.5"><p className={`text-[10px] font-bold uppercase tracking-widest ${isDailyGoalMet ? 'opacity-80' : 'text-faint'}`}>Daily Goal</p><p className="text-xl font-bold">{isDailyGoalMet ? 'Goal Achieved! ✨' : `${dailyGoal.remaining} more to reach target`}</p></div><p className={`font-mono-tabular font-bold text-lg ${isDailyGoalMet ? 'opacity-90' : 'text-faint'}`}>{stats.dailyCount}/{stats.goals.daily}</p></div>
                      <div className={`mt-4 h-2 rounded-full overflow-hidden ${isDailyGoalMet ? 'bg-on-solid/25' : 'bg-sunken'}`}><div className={`h-full rounded-full transition-all duration-1000 ease-out ${isDailyGoalMet ? 'bg-on-solid' : 'bg-fill'}`} style={{ width: `${dailyGoal.percent}%` }} /></div></>
                    )}
                </button>
                <button onClick={() => onOpenGoal('weekly')} className={`w-full text-left p-6 rounded-[2.5rem] shadow-sm border transition-all duration-500 relative overflow-hidden active:scale-[0.98] ${isWeeklyGoalMet ? 'bg-good-solid text-on-solid border-transparent shadow-xl shadow-good-solid/15' : 'bg-surface text-ink border-line'}`}>
                    {weeklyGoal == null ? (
                      <div><p className="text-[10px] font-bold uppercase tracking-widest text-faint">Weekly Goal</p><p className="text-xl font-bold">Not set yet</p></div>
                    ) : (
                      <><div className="flex justify-between items-start mb-1 relative z-10"><div className="space-y-0.5"><p className={`text-[10px] font-bold uppercase tracking-widest ${isWeeklyGoalMet ? 'opacity-80' : 'text-faint'}`}>Weekly Goal</p><p className="text-xl font-bold">{isWeeklyGoalMet ? 'Weekly Target Met! 🏆' : `${weeklyGoal.remaining} more to reach target`}</p></div><p className={`font-mono-tabular font-bold text-faint ${isWeeklyGoalMet ? 'opacity-90' : 'text-faint'}`}>{stats.weeklyCount}/{stats.goals.weekly}</p></div>
                      <div className={`mt-4 h-2 rounded-full overflow-hidden ${isWeeklyGoalMet ? 'bg-on-solid/25' : 'bg-sunken'}`}><div className={`h-full rounded-full transition-all duration-1000 ease-out ${isWeeklyGoalMet ? 'bg-on-solid' : 'bg-fill'}`} style={{ width: `${weeklyGoal.percent}%` }} /></div></>
                    )}
                </button>
            </div>
            {groupedHistory.today.length > 0 && renderBookList(groupedHistory.today, 'Today')}
            {groupedHistory.yesterday.length > 0 && renderBookList(groupedHistory.yesterday, 'Yesterday')}
            {groupedHistory.week.length > 0 && renderBookList(groupedHistory.week, 'Earlier This Week')}
            {recentQuizAttempts.length > 0 && (
                <div className="mb-6">
                    <h3 className="text-[10px] font-extrabold tracking-widest text-faint uppercase mb-3 pl-2">Recent Quizzes</h3>
                    <div className="space-y-3">
                        {recentQuizAttempts.map((attempt) => {
                            const quiz = quizById.get(attempt.quiz_id);
                            const bookTitle = quiz?.book_title || 'Story Quiz';
                            const answers = Array.isArray(attempt.answers) ? attempt.answers : [];
                            const isExpanded = expandedAttemptId === attempt.id;
                            return (
                                <div key={attempt.id} className="bg-surface p-4 rounded-[2rem] border border-line shadow-sm">
                                    <button
                                        type="button"
                                        onClick={() => setExpandedAttemptId(isExpanded ? null : attempt.id)}
                                        className="w-full flex items-center justify-between gap-3 text-left"
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="w-10 h-10 rounded-full bg-accent-soft text-accent-ink flex items-center justify-center shrink-0">
                                                <MessageCircleHeart size={18} />
                                            </div>
                                            <div className="min-w-0">
                                                <p className="font-bold text-ink text-sm truncate">{bookTitle}</p>
                                                <p className="text-xs text-muted font-medium">
                                                    {attempt.reader_name} · {answers.length} {answers.length === 1 ? 'question' : 'questions'}
                                                    {attempt.completed_at ? ` · ${new Date(attempt.completed_at).toLocaleDateString()}` : ''}
                                                </p>
                                            </div>
                                        </div>
                                        <span className="text-faint shrink-0">
                                            {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                        </span>
                                    </button>
                                    {isExpanded && answers.length > 0 && (
                                        <div className="mt-3 pt-3 border-t border-line space-y-2">
                                            {answers.map((entry, idx) => (
                                                <div key={idx} className="text-xs">
                                                    <p className="font-bold text-muted">{entry.prompt}</p>
                                                    <p className="text-ink font-medium mt-0.5">&ldquo;{entry.response}&rdquo;</p>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
            {stats.readerLog.length === 0 && recentQuizAttempts.length === 0 && (<div className="text-center py-10 text-faint text-sm font-medium">No reading activity yet. Start logging some books!</div>)}
            </>)}
        </div>
    );
}
