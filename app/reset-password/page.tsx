'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import ThemeToggle from '@/components/ThemeToggle';

type Status = 'checking' | 'ready' | 'invalid' | 'saved';

export default function ResetPasswordPage() {
  const [status, setStatus] = useState<Status>('checking');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let settled = false;
    const finish = (next: Status) => {
      if (settled) return;
      settled = true;
      setStatus(next);
    };

    const params = new URLSearchParams(window.location.search);
    if (params.get('preview') === '1') {
      finish('ready');
      return;
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') finish('ready');
      else if (event === 'SIGNED_IN' && session) finish('ready');
      else if (event === 'INITIAL_SESSION' && session) finish('ready');
    });

    const code = params.get('code');
    if (code) {
      void supabase.auth.exchangeCodeForSession(code).then(({ error: exchangeError }) => {
        if (exchangeError) finish('invalid');
        else finish('ready');
      });
    }

    const timer = window.setTimeout(() => finish('invalid'), 4000);
    return () => {
      settled = true;
      subscription.unsubscribe();
      window.clearTimeout(timer);
    };
  }, []);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError('Use at least 6 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Those passwords do not match.');
      return;
    }
    setSaving(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      setSaving(false);
      setError('Open the link in your reset email to choose a password.');
      return;
    }
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setSaving(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    setStatus('saved');
    window.setTimeout(() => {
      window.location.assign('/');
    }, 900);
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas px-6 py-8">
      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center">
        <div className="mb-8 flex items-center justify-between">
          <Link href="/" className="text-2xl font-extrabold tracking-tight text-ink">
            Lello
          </Link>
          <div className="w-40">
            <ThemeToggle />
          </div>
        </div>
        <div className="rounded-3xl border border-line bg-surface p-8 shadow-xl">
          {status === 'checking' && (
            <div className="flex items-center justify-center py-8 text-faint">
              <Loader2 className="animate-spin" />
            </div>
          )}
          {status === 'invalid' && (
            <div className="space-y-4 text-center">
              <h1 className="text-2xl font-extrabold text-ink">Link expired</h1>
              <p className="text-sm font-medium leading-relaxed text-muted">
                This reset link is missing or no longer works. Request a new one from the sign-in screen.
              </p>
              <Link href="/" className="inline-flex rounded-2xl bg-fill px-5 py-3 text-sm font-bold text-on-fill">
                Back to sign in
              </Link>
            </div>
          )}
          {status === 'saved' && (
            <div className="space-y-2 text-center">
              <h1 className="text-2xl font-extrabold text-ink">Password updated</h1>
              <p className="text-sm font-medium text-muted">Taking you into Lello.</p>
            </div>
          )}
          {status === 'ready' && (
            <form onSubmit={submit} className="space-y-3">
              <div>
                <h1 className="text-2xl font-extrabold text-ink">Set a new password</h1>
                <p className="mt-1 text-sm font-medium text-muted">Choose something you will remember at bedtime.</p>
              </div>
              <input
                type="password"
                autoComplete="new-password"
                placeholder="New password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full rounded-2xl border border-line-strong bg-canvas px-4 py-4 font-bold text-ink placeholder:text-faint focus:outline-none focus:ring-2 focus:ring-fill"
                required
                minLength={6}
              />
              <input
                type="password"
                autoComplete="new-password"
                placeholder="Confirm password"
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
                className="w-full rounded-2xl border border-line-strong bg-canvas px-4 py-4 font-bold text-ink placeholder:text-faint focus:outline-none focus:ring-2 focus:ring-fill"
                required
                minLength={6}
              />
              {error && (
                <p className="rounded-xl bg-danger-soft px-3 py-2 text-xs font-bold text-danger">{error}</p>
              )}
              <button
                type="submit"
                disabled={saving}
                className="flex w-full items-center justify-center rounded-2xl bg-fill py-4 font-bold text-on-fill disabled:opacity-60"
              >
                {saving ? <Loader2 className="animate-spin" /> : 'Save password'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
