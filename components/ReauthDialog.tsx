'use client';

import React, { useEffect, useId, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { resetPasswordRedirect } from '@/lib/authRedirects';

interface ReauthDialogProps {
  email: string;
  preview?: boolean;
  onClose: () => void;
  onVerified: () => void;
}

export default function ReauthDialog({ email, preview = false, onClose, onVerified }: ReauthDialogProps) {
  const titleId = useId();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- listener is for this open dialog only
  }, []);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setNotice('');
    if (!password) {
      setError('Enter your password.');
      return;
    }
    if (preview) {
      setError('This preview does not check a password.');
      return;
    }
    setBusy(true);
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (signInError) {
      setError('That password did not match.');
      return;
    }
    onVerified();
  };

  const sendReset = async () => {
    setError('');
    setNotice('');
    if (preview) {
      setNotice('This preview does not send email. On a real account this opens the reset-password page.');
      return;
    }
    setBusy(true);
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: resetPasswordRedirect(),
    });
    setBusy(false);
    if (resetError) {
      setError('Could not send the reset email. Try again in a moment.');
      return;
    }
    setNotice('Check your email for a link to set a new password.');
  };

  return (
    <div className="fixed inset-0 z-[400] flex items-end sm:items-center justify-center p-4">
      <div className="absolute inset-0 bg-overlay backdrop-blur-sm" onClick={onClose} />
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onSubmit={submit}
        className="relative w-full max-w-sm bg-surface rounded-[2rem] border border-line shadow-2xl p-6"
      >
        <h2 id={titleId} className="text-lg font-extrabold text-ink">Confirm it&apos;s you</h2>
        <p className="mt-2 text-sm font-medium text-muted leading-relaxed">
          Enter the password for {email} to choose a new parent PIN. The PIN only locks parent settings on this device.
        </p>
        <label className="block mt-5 text-xs font-bold uppercase tracking-widest text-faint" htmlFor="reauth-password">
          Password
        </label>
        <input
          id="reauth-password"
          type="password"
          autoComplete="current-password"
          autoFocus
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="mt-2 w-full bg-canvas border border-line-strong rounded-2xl py-3 px-4 text-ink font-bold focus:outline-none focus:ring-2 focus:ring-fill"
        />
        {error && <p className="mt-3 text-sm font-bold text-danger">{error}</p>}
        {notice && <p className="mt-3 text-sm font-bold text-good">{notice}</p>}
        <button
          type="submit"
          disabled={busy}
          className="mt-5 w-full py-3 rounded-2xl bg-fill text-on-fill font-bold disabled:opacity-60"
        >
          Continue
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => { void sendReset(); }}
          className="mt-2 w-full py-3 rounded-2xl bg-sunken text-ink font-bold disabled:opacity-60"
        >
          Send me a reset email
        </button>
        <button type="button" onClick={onClose} className="mt-2 w-full py-2 text-sm font-bold text-faint">
          Cancel
        </button>
      </form>
    </div>
  );
}
