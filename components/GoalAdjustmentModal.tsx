'use client';

import React, { useState } from 'react';
import { X, Target, Save } from 'lucide-react';
import { booksLabel } from '@/lib/plurals';

interface GoalAdjustmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: 'daily' | 'weekly';
  currentGoal: number;
  onSave: (newGoal: number) => void;
}

function GoalForm({ onClose, type, currentGoal, onSave }: GoalAdjustmentModalProps) {
  const [value, setValue] = useState(currentGoal);

  // Limits: Daily (1-10), Weekly (1-50)
  const maxVal = type === 'daily' ? 10 : 50;

  return (
    <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center">
        
        {/* Backdrop */}
        <div 
            className="absolute inset-0 bg-overlay backdrop-blur-sm transition-opacity" 
            onClick={onClose} 
        />

        {/* Modal Card */}
        <div className="relative w-full max-w-sm bg-surface rounded-t-[2.5rem] sm:rounded-[2.5rem] p-8 shadow-2xl animate-in slide-in-from-bottom-10 duration-300">
            
            {/* Header */}
            <div className="flex justify-between items-center mb-8">
                <div className="flex items-center gap-2 text-faint font-bold uppercase tracking-widest text-xs">
                    <Target size={16} />
                    <span>Adjust {type} Goal</span>
                </div>
                <button 
                    onClick={onClose} 
                    className="p-2 bg-sunken rounded-full text-muted hover:bg-sunken transition-colors"
                    aria-label="Close"
                >
                    <X size={20} />
                </button>
            </div>

            {/* Value Display */}
            <div className="flex flex-col items-center mb-10">
                <div className="flex items-baseline gap-1">
                    <span className="text-8xl font-mono-tabular font-extrabold text-ink tracking-tighter">
                        {value}
                    </span>
                </div>
                <span className="text-faint font-bold text-sm uppercase tracking-wide mt-2">
                    {booksLabel(value)} per {type === 'daily' ? 'day' : 'week'}
                </span>
            </div>

            {/* Slider Input */}
            <div className="relative w-full h-12 flex items-center mb-8 px-2">
                <input
                    type="range"
                    min="1"
                    max={maxVal}
                    step="1" // <--- Ensures single integer steps
                    value={value}
                    onChange={(e) => setValue(parseInt(e.target.value))}
                    className="w-full h-2 bg-sunken rounded-lg appearance-none cursor-pointer accent-good hover:accent-good transition-all"
                />
            </div>

            {/* Save Button */}
            <button
                onClick={() => {
                    onSave(value);
                    onClose();
                }}
                className="w-full bg-fill text-on-fill font-bold h-14 rounded-full shadow-lg active:scale-95 transition-transform flex items-center justify-center gap-2"
            >
                <Save size={20} strokeWidth={2.5} />
                Update Target
            </button>
        </div>
    </div>
  );
}

export default function GoalAdjustmentModal(props: GoalAdjustmentModalProps) {
  if (!props.isOpen) return null;
  return <GoalForm key={`${props.type}-${props.currentGoal}`} {...props} />;
}
