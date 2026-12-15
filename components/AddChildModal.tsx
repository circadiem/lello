'use client';

import React, { useState } from 'react';
import { X, UserPlus, Check } from 'lucide-react';
import CoverImage from '@/components/CoverImage';

interface AddChildModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (name: string, avatar: string | null) => void; // Updated signature
  existingNames: string[];
}

const AVATAR_OPTIONS = ['1.png', '2.png', '3.png', '4.png', '5.png', '6.png'];

function AddChildForm({ onClose, onAdd, existingNames }: AddChildModalProps) {
  const [name, setName] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState<string | null>(null);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Enter a name.');
      return;
    }
    if (existingNames.includes(name.trim())) {
      setError('That name is already in the family.');
      return;
    }
    onAdd(name.trim(), selectedAvatar);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-overlay backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-sm bg-surface rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="p-6 border-b border-line flex justify-between items-center">
            <h2 className="text-xl font-extrabold text-ink">New Reader</h2>
            <button onClick={onClose} className="p-2 bg-canvas rounded-full hover:bg-sunken" aria-label="Close"><X size={20} /></button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
            <div>
                <label className="block text-xs font-bold text-faint uppercase tracking-widest mb-2 pl-2">Name</label>
                <input 
                    autoFocus
                    type="text" 
                    className="w-full bg-canvas border-2 border-line rounded-2xl py-3 px-5 text-lg font-bold text-ink focus:outline-none focus:border-fill transition-colors placeholder:text-faint"
                    placeholder="e.g. Leo"
                    value={name}
                    onChange={(e) => { setName(e.target.value); setError(''); }}
                />
                {error && <p className="mt-2 text-sm font-bold text-danger pl-2">{error}</p>}
            </div>

            <div>
                <label className="block text-xs font-bold text-faint uppercase tracking-widest mb-3 pl-2">Choose Avatar</label>
                <div className="grid grid-cols-4 gap-2">
                    {AVATAR_OPTIONS.map((fileName) => (
                        <button 
                            key={fileName}
                            type="button" 
                            onClick={() => setSelectedAvatar(fileName)}
                            className={`relative aspect-square rounded-xl overflow-hidden border-2 transition-all ${selectedAvatar === fileName ? 'border-good ring-2 ring-good-line' : 'border-line hover:border-line-strong'}`}
                        >
                            <CoverImage src={`/avatars/${fileName}`} alt="" className="w-full h-full object-cover" />
                            {selectedAvatar === fileName && (
                                <div className="absolute inset-0 bg-good-solid/20 flex items-center justify-center">
                                    <div className="w-4 h-4 bg-good-solid rounded-full flex items-center justify-center"><Check size={10} className="text-on-solid" strokeWidth={4} /></div>
                                </div>
                            )}
                        </button>
                    ))}
                </div>
            </div>

            <button type="submit" className="w-full py-4 bg-fill text-on-fill font-bold rounded-2xl shadow-xl active:scale-95 transition-transform flex items-center justify-center gap-2">
                <UserPlus size={20} />
                <span>Create Profile</span>
            </button>
        </form>
      </div>
    </div>
  );
}

export default function AddChildModal(props: AddChildModalProps) {
  if (!props.isOpen) return null;
  return <AddChildForm key="open" {...props} />;
}
