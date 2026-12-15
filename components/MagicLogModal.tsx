'use client';

import React, { useState, useEffect, useRef } from 'react';
import { X, Wand2, Mic, Loader2, Send } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import type { ReadingLog } from '@/lib/types';

interface SpeechAlternative {
  transcript: string;
}
interface SpeechResultEvent {
  results: ArrayLike<ArrayLike<SpeechAlternative>>;
}
interface SpeechRec {
  lang: string;
  interimResults: boolean;
  onresult: ((event: SpeechResultEvent) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
}
interface SpeechCtor {
  new (): SpeechRec;
}

function speechCtor(): SpeechCtor | null {
  if (typeof window === 'undefined') return null;
  const host = window as Window & { SpeechRecognition?: SpeechCtor; webkitSpeechRecognition?: SpeechCtor };
  return host.SpeechRecognition || host.webkitSpeechRecognition || null;
}

interface MagicLogModalProps {
  isOpen: boolean;
  onClose: () => void;
  readers: string[];
  onLogged: (log: ReadingLog) => void;
}

// Natural-language quick logging. The user types (or dictates) a sentence like
// "Leo read Goodnight Moon and loved it" and the /api/magic-log route uses
// Gemini to extract the book + reader + sentiment and insert the reading log.
function MagicLogForm({ onClose, readers, onLogged }: MagicLogModalProps) {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRec | null>(null);

  const speechSupported = speechCtor() !== null;

  useEffect(() => {
    return () => {
      try { recognitionRef.current?.stop(); } catch { /* noop */ }
    };
  }, []);

  const toggleMic = () => {
    if (listening) {
      try { recognitionRef.current?.stop(); } catch { /* noop */ }
      setListening(false);
      return;
    }
    const SR = speechCtor();
    if (!SR) return;
    const rec = new SR();
    rec.lang = 'en-US';
    rec.interimResults = false;
    rec.onresult = (e: SpeechResultEvent) => {
      const transcript = Array.from(e.results).map((r) => r[0].transcript).join(' ');
      setText(prev => (prev ? `${prev} ${transcript}` : transcript));
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const handleSubmit = async () => {
    if (!text.trim()) return;
    setLoading(true);
    setError('');
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { setError('Please log in again.'); setLoading(false); return; }

      const res = await fetch('/api/magic-log', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ text, readers }),
      });
      const data = await res.json();

      if (data.success && data.log) {
        onLogged(data.log as ReadingLog);
        onClose();
      } else {
        setError(data.error || "Couldn't read that. Try naming the book and reader.");
      }
    } catch (e) {
      console.error(e);
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center sm:p-4">
      <div className="absolute inset-0 bg-overlay backdrop-blur-sm transition-opacity" onClick={onClose} />

      <div className="relative w-full max-w-lg bg-canvas rounded-t-[2.5rem] sm:rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col animate-in slide-in-from-bottom-10 duration-300">
        {/* Header */}
        <div className="px-6 py-5 bg-surface border-b border-line flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-magic flex items-center justify-center text-on-solid shadow-sm">
              <Wand2 size={14} />
            </div>
            <span className="font-extrabold text-ink tracking-tight">Quick Log</span>
          </div>
          <button onClick={onClose} className="p-2 bg-sunken rounded-full text-faint hover:bg-sunken transition-colors" aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          <p className="text-muted font-medium text-sm">
            Just describe it in words — I&apos;ll figure out the book and reader.
          </p>

          <div className="relative">
            <textarea
              autoFocus
              className="w-full h-28 bg-surface border border-line-strong rounded-2xl p-4 pr-12 text-ink font-medium focus:outline-none focus:ring-2 focus:ring-good resize-none shadow-sm"
              placeholder="e.g. 'Leo read Goodnight Moon twice and loved it'"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            {speechSupported && (
              <button
                onClick={toggleMic}
                className={`absolute bottom-3 right-3 w-9 h-9 rounded-full flex items-center justify-center transition-all active:scale-90 ${
                  listening ? 'bg-danger-solid text-on-solid animate-pulse' : 'bg-sunken text-muted hover:bg-sunken'
                }`}
                aria-label="Dictate"
              >
                <Mic size={16} />
              </button>
            )}
          </div>

          {error && <p className="text-sm font-medium text-danger">{error}</p>}

          <button
            disabled={loading || !text.trim()}
            onClick={handleSubmit}
            className="w-full py-4 bg-fill text-on-fill font-bold rounded-2xl shadow-xl flex items-center justify-center gap-2 active:scale-95 transition-transform disabled:opacity-70"
          >
            {loading ? <Loader2 className="animate-spin" size={18} /> : <Send size={18} />}
            {loading ? 'Logging…' : 'Log it'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function MagicLogModal(props: MagicLogModalProps) {
  if (!props.isOpen) return null;
  return <MagicLogForm {...props} />;
}
