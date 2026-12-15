'use client';

import React from 'react';
import { Library as LibraryIcon, BookOpen, Activity } from 'lucide-react';
import type { Tab } from '@/lib/types';

export default function BottomNav({ activeTab, onTabChange }: { activeTab: Tab; onTabChange: (t: Tab) => void }) {
    return (
        <nav className="fixed bottom-0 left-0 right-0 bg-sunken/90 backdrop-blur-xl border-t border-line-strong px-12 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] flex items-center justify-between z-50 rounded-t-[2.5rem] shadow-[0_-8px_30px_rgb(0,0,0,0.04)]">
            <button aria-label="Library" onClick={() => onTabChange('library')} className={`transition-all ${activeTab === 'library' ? 'text-ink scale-110' : 'text-faint'}`}><LibraryIcon size={32} strokeWidth={activeTab === 'library' ? 2.5 : 2} /></button>
            <button aria-label="Home" onClick={() => onTabChange('home')} className={`transition-all ${activeTab === 'home' ? 'text-ink scale-110' : 'text-faint'}`}><BookOpen size={32} strokeWidth={activeTab === 'home' ? 2.5 : 2} /></button>
            <button aria-label="Activity" onClick={() => onTabChange('history')} className={`transition-all ${activeTab === 'history' ? 'text-ink scale-110' : 'text-faint'}`}><Activity size={32} strokeWidth={activeTab === 'history' ? 2.5 : 2} /></button>
        </nav>
    );
}
