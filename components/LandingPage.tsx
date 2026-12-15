'use client';

import React, { useState } from 'react';
import { Mail, ShieldCheck, Activity, Loader2, ArrowRight } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { emailLinkRedirect, resetPasswordRedirect } from '@/lib/authRedirects';
import ThemeToggle from '@/components/ThemeToggle';
import CoverImage from '@/components/CoverImage';

type AuthMode = 'password' | 'forgot' | 'magic' | 'sent';

export default function LandingPage() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isSignUp, setIsSignUp] = useState(false);
    const [mode, setMode] = useState<AuthMode>('password');
    const [sentNote, setSentNote] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleAuth = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        if (mode === 'forgot') {
            const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
                redirectTo: resetPasswordRedirect(),
            });
            setLoading(false);
            if (resetError) { setError(resetError.message); return; }
            setSentNote('Check your email for a link to set a new password.');
            setMode('sent');
            return;
        }
        if (mode === 'magic') {
            const { error: otpError } = await supabase.auth.signInWithOtp({
                email,
                options: { emailRedirectTo: emailLinkRedirect() },
            });
            setLoading(false);
            if (otpError) { setError(otpError.message); return; }
            setSentNote('Check your email for a sign-in link.');
            setMode('sent');
            return;
        }
        if (isSignUp) {
            const { error: signUpError } = await supabase.auth.signUp({
                email,
                password,
                options: { emailRedirectTo: emailLinkRedirect() },
            });
            setLoading(false);
            if (signUpError) setError(signUpError.message);
            else {
                setSentNote('If this project confirms email, check your inbox to finish signing up.');
                setMode('sent');
            }
        } else {
            const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
            setLoading(false);
            if (signInError) setError(signInError.message);
        }
    };

    return (
        <div className="min-h-screen bg-canvas flex flex-col">
            <nav className="flex justify-between items-center gap-4 px-8 py-6 max-w-7xl mx-auto w-full">
                <div className="flex items-center gap-3">
                    <CoverImage src="/icon.png" alt="Lello" className="w-10 h-10 rounded-xl shadow-sm border border-line" />
                    <span className="font-extrabold text-2xl tracking-tight text-ink">Lello</span>
                </div>
                <div className="w-44 shrink-0">
                    <ThemeToggle />
                </div>
            </nav>
            <main className="flex-1 flex flex-col items-center justify-center px-6 text-center max-w-3xl mx-auto pb-20 animate-in fade-in slide-in-from-bottom-8 duration-700">
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-info-soft border border-info-line text-info text-[10px] font-extrabold uppercase tracking-widest mb-8">
                    <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-info opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-info-solid"></span>
                    </span>
                    Beta Access Open
                </div>
                <h1 className="text-5xl sm:text-7xl font-extrabold text-ink tracking-tight mb-6 leading-tight">
                    Capture every chapter <br className="hidden sm:block" />
                    <span className="text-transparent bg-clip-text text-headline">of their childhood.</span>
                </h1>
                <p className="text-lg text-muted font-medium mb-10 max-w-xl leading-relaxed">
                    From their first picture book to their first novel. Track the journey, celebrate the milestones, and foster a love for learning.
                </p>
                <div className="w-full max-w-sm bg-surface p-8 rounded-3xl shadow-xl border border-line">
                    {mode === 'sent' ? (
                        <div className="space-y-4 text-left">
                            <p className="text-sm font-bold text-ink leading-relaxed">{sentNote}</p>
                            <button type="button" onClick={() => { setMode('password'); setError(null); }} className="text-sm font-bold text-accent-ink">
                                Back to sign in
                            </button>
                        </div>
                    ) : (
                    <>
                    {mode === 'password' && (
                    <div className="flex gap-4 mb-6 p-1 bg-canvas rounded-xl">
                        <button type="button" onClick={() => setIsSignUp(false)} className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${!isSignUp ? 'bg-surface shadow-sm text-ink' : 'text-faint hover:text-muted'}`}>Log In</button>
                        <button type="button" onClick={() => setIsSignUp(true)} className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${isSignUp ? 'bg-surface shadow-sm text-ink' : 'text-faint hover:text-muted'}`}>Sign Up</button>
                    </div>
                    )}
                    {(mode === 'forgot' || mode === 'magic') && (
                        <p className="text-sm font-bold text-ink text-left mb-4">
                            {mode === 'forgot' ? 'Email a reset link' : 'Email a sign-in link'}
                        </p>
                    )}
                    <form onSubmit={handleAuth} className="space-y-3">
                        <div className="relative">
                            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-faint" size={20} />
                            <input type="email" placeholder="name@example.com" className="w-full bg-canvas border border-line-strong rounded-2xl py-4 pl-12 pr-4 text-ink font-bold placeholder:text-faint focus:outline-none focus:ring-2 focus:ring-fill transition-all" value={email} onChange={(e) => setEmail(e.target.value)} required />
                        </div>
                        {mode === 'password' && (
                        <div className="relative">
                            <ShieldCheck className="absolute left-4 top-1/2 -translate-y-1/2 text-faint" size={20} />
                            <input type="password" placeholder="Password" className="w-full bg-canvas border border-line-strong rounded-2xl py-4 pl-12 pr-4 text-ink font-bold placeholder:text-faint focus:outline-none focus:ring-2 focus:ring-fill transition-all" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
                        </div>
                        )}
                        {error && (<div className="p-3 bg-danger-soft text-danger text-xs font-bold rounded-xl flex items-center gap-2"><Activity size={14} /> {error}</div>)}
                        <button disabled={loading} className="w-full py-4 bg-fill text-on-fill font-bold rounded-2xl shadow-lg hover:bg-fill-hover active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed mt-2">
                            {loading ? <Loader2 className="animate-spin" /> : (
                                mode === 'forgot' ? 'Send reset link' : mode === 'magic' ? 'Send sign-in link' : isSignUp ? 'Create Account' : 'Welcome Back'
                            )}
                            {!loading && <ArrowRight size={18} />}
                        </button>
                    </form>
                    <div className="mt-4 flex flex-col gap-2 text-xs font-bold text-muted">
                        {mode === 'password' ? (
                            <>
                                <button type="button" onClick={() => { setMode('forgot'); setError(null); }} className="hover:text-ink">Forgot password?</button>
                                <button type="button" onClick={() => { setMode('magic'); setError(null); }} className="hover:text-ink">Email me a sign-in link</button>
                            </>
                        ) : (
                            <button type="button" onClick={() => { setMode('password'); setError(null); }} className="hover:text-ink">Use a password instead</button>
                        )}
                    </div>
                    </>
                    )}
                </div>
            </main>
        </div>
    );
}
