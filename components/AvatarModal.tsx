'use client';

import React, { useState } from 'react';
import { X, Check, User } from 'lucide-react';
import CoverImage from '@/components/CoverImage';

interface AvatarModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (avatar: string) => void;
  currentAvatar: string | null;
  name: string;
}

// We assume you named your files 1.png through 6.png
const AVATAR_OPTIONS = ['1.png', '2.png', '3.png', '4.png', '5.png', '6.png'];

export default function AvatarModal({ isOpen, onClose, onSave, currentAvatar, name }: AvatarModalProps) {
  const [selected, setSelected] = useState<string | null>(currentAvatar);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-overlay backdrop-blur-sm" onClick={onClose} />
      
      <div className="relative w-full max-w-sm bg-surface rounded-[2rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="p-6 border-b border-line flex justify-between items-center">
          <h2 className="text-lg font-extrabold text-ink">Edit {name}</h2>
          <button onClick={onClose} className="p-2 bg-canvas rounded-full hover:bg-sunken" aria-label="Close"><X size={20} /></button>
        </div>

        <div className="p-6 grid grid-cols-3 gap-4">
            {AVATAR_OPTIONS.map((fileName) => (
                <button 
                    key={fileName} 
                    onClick={() => setSelected(fileName)}
                    className={`relative aspect-square rounded-2xl overflow-hidden border-2 transition-all ${selected === fileName ? 'border-good ring-2 ring-good-line scale-105' : 'border-line hover:border-line-strong'}`}
                >
                    <CoverImage src={`/avatars/${fileName}`} className="w-full h-full object-cover" alt="" />
                    {selected === fileName && (
                        <div className="absolute inset-0 bg-good-solid/20 flex items-center justify-center">
                            <div className="bg-good-solid text-on-solid rounded-full p-1"><Check size={16} strokeWidth={3} /></div>
                        </div>
                    )}
                </button>
            ))}
             {/* Option to clear/reset to default if needed */}
             <button 
                onClick={() => setSelected(null)} 
                className={`relative aspect-square rounded-2xl overflow-hidden border-2 flex flex-col items-center justify-center gap-1 transition-all ${selected === null ? 'border-info ring-2 ring-info-line' : 'border-line text-faint hover:border-line-strong'}`}
            >
                <User size={24} />
                <span className="text-[10px] font-bold uppercase">Default</span>
            </button>
        </div>

        <div className="p-6 bg-canvas">
            <button 
                onClick={() => { if(selected) onSave(selected); onClose(); }} 
                disabled={!selected && selected !== null}
                className="w-full py-3 bg-fill text-on-fill font-bold rounded-xl shadow-lg active:scale-95 transition-all"
            >
                Save Changes
            </button>
        </div>
      </div>
    </div>
  );
}
