'use client';

import React, { useEffect, useState } from 'react';
import { Check, Copy, KeyRound, Loader2 } from 'lucide-react';
import ConfirmDialog from '@/components/ConfirmDialog';
import { supabase } from '@/lib/supabaseClient';
import { ASSISTANT_TOKEN_ACTIVE_LIMIT } from '@/lib/assistantBridge';

interface TokenRow {
  id: string;
  prefix: string;
  label: string;
  created_at: string;
  last_used_at: string | null;
  revoked_at: string | null;
}

interface CreatedToken {
  id: string;
  token: string;
  prefix: string;
  created_at: string;
}

function isTokenRow(value: unknown): value is TokenRow {
  if (value == null || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  return typeof row.id === 'string' && typeof row.prefix === 'string';
}

function isCreatedToken(value: unknown): value is CreatedToken {
  if (value == null || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  return typeof row.id === 'string' && typeof row.token === 'string' && typeof row.prefix === 'string';
}

function formatWhen(iso: string | null): string {
  if (!iso) return 'Never used';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Unknown';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function AssistantBridgePanel({ preview }: { preview: boolean }) {
  const [tokens, setTokens] = useState<TokenRow[]>([]);
  const [created, setCreated] = useState<CreatedToken | null>(null);
  const [loading, setLoading] = useState(!preview);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState<'token' | 'curl' | null>(null);
  const [revokeId, setRevokeId] = useState<string | null>(null);
  const origin = typeof window === 'undefined' ? '' : window.location.origin;

  const activeTokens = tokens.filter((token) => !token.revoked_at);
  const snippet = created
    ? `curl -sS -H "Authorization: Bearer ${created.token}" "${origin}/api/bridge/reading"`
    : `curl -sS -H "Authorization: Bearer $LELLO_ASSISTANT_TOKEN" "${origin || 'https://your-lello-origin'}/api/bridge/reading"`;

  const applyTokenList = (data: unknown, listError: { message: string } | null) => {
    setLoading(false);
    if (listError) {
      setError('Could not load Assistant Bridge tokens. Run migration 09 if this is a new install.');
      setTokens([]);
      return;
    }
    const rows = Array.isArray(data) ? data.filter(isTokenRow) : [];
    setTokens(rows);
    setError('');
  };

  const loadTokens = async () => {
    if (preview) return;
    setLoading(true);
    const { data, error: listError } = await supabase.rpc('list_assistant_tokens');
    applyTokenList(data, listError);
  };

  useEffect(() => {
    if (preview) return;
    let cancelled = false;
    void supabase.rpc('list_assistant_tokens').then(({ data, error: listError }) => {
      if (cancelled) return;
      applyTokenList(data, listError);
    });
    return () => {
      cancelled = true;
    };
  }, [preview]);

  const copyText = async (value: string, kind: 'token' | 'curl') => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(kind);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      setError('Could not copy. Select the text and copy it yourself.');
    }
  };

  const createToken = async () => {
    if (preview) return;
    setBusy(true);
    setError('');
    const { data, error: createError } = await supabase.rpc('create_assistant_token');
    setBusy(false);
    if (createError || !isCreatedToken(data)) {
      setError(createError?.message || 'Could not create a token. Please try again.');
      return;
    }
    setCreated(data);
    await loadTokens();
  };

  const revokeToken = async () => {
    if (!revokeId || preview) return;
    setBusy(true);
    const { data, error: revokeError } = await supabase.rpc('revoke_assistant_token', { token_id: revokeId });
    setBusy(false);
    setRevokeId(null);
    if (revokeError || data !== true) {
      setError('Could not revoke that token. Please try again.');
      return;
    }
    if (created?.id === revokeId) setCreated(null);
    await loadTokens();
  };

  return (
    <section className="bg-surface p-6 rounded-[2.5rem] border border-line shadow-sm">
      <h3 className="text-[10px] font-extrabold tracking-widest text-faint uppercase mb-2">Assistant Bridge</h3>
      <p className="text-sm text-muted font-medium mb-4">
        A household token lets a parent-approved assistant read what you are reading and add a mentioned book to the shelf. The token is shown once.
      </p>

      {preview ? (
        <p className="text-sm font-medium text-ink bg-canvas border border-line rounded-2xl p-4">
          This preview cannot mint a live token or read a real household. Sign in on a project with migration 09 to connect an assistant.
        </p>
      ) : (
        <div className="space-y-4">
          {created && (
            <div className="p-4 bg-good-soft border border-good-line rounded-2xl">
              <p className="text-xs font-bold text-good mb-2">Copy this token now. Lello will not show it again.</p>
              <div className="flex items-center gap-2">
                <code className="flex-1 bg-surface border border-good-line rounded-xl py-3 px-3 font-mono text-xs text-ink break-all">
                  {created.token}
                </code>
                <button
                  type="button"
                  onClick={() => { void copyText(created.token, 'token'); }}
                  className="w-12 h-12 rounded-xl bg-fill text-on-fill flex items-center justify-center active:scale-95 transition-transform shrink-0"
                  aria-label={copied === 'token' ? 'Copied token' : 'Copy assistant token'}
                >
                  {copied === 'token' ? <Check size={18} /> : <Copy size={18} />}
                </button>
              </div>
            </div>
          )}

          {loading ? (
            <p className="text-sm text-muted font-medium flex items-center gap-2">
              <Loader2 size={16} className="animate-spin" /> Loading tokens
            </p>
          ) : activeTokens.length === 0 ? (
            <p className="text-sm text-muted font-medium">No active token yet.</p>
          ) : (
            <ul className="space-y-2">
              {activeTokens.map((token) => (
                <li key={token.id} className="p-4 bg-canvas rounded-2xl border border-line flex items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-ink text-sm">{token.prefix}…</p>
                    <p className="text-xs text-muted font-medium">
                      Created {formatWhen(token.created_at)} · {token.last_used_at ? `Last used ${formatWhen(token.last_used_at)}` : 'Never used'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRevokeId(token.id)}
                    className="px-3 py-2 rounded-xl bg-danger-soft text-danger text-xs font-bold"
                  >
                    Revoke
                  </button>
                </li>
              ))}
            </ul>
          )}

          <button
            type="button"
            onClick={() => { void createToken(); }}
            disabled={busy || activeTokens.length >= ASSISTANT_TOKEN_ACTIVE_LIMIT}
            className="w-full py-3 bg-sunken text-ink font-bold rounded-xl text-sm hover:bg-sunken transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {busy ? <Loader2 size={16} className="animate-spin" /> : <KeyRound size={16} />}
            Create Assistant Bridge token
          </button>
        </div>
      )}

      <div className="mt-4">
        <p className="text-[10px] font-extrabold tracking-widest text-faint uppercase mb-2">Usage</p>
        <div className="flex items-start gap-2">
          <pre className="flex-1 bg-canvas border border-line rounded-xl p-3 text-[11px] text-ink overflow-x-auto whitespace-pre-wrap">
            {snippet}
          </pre>
          <button
            type="button"
            onClick={() => { void copyText(snippet, 'curl'); }}
            className="w-12 h-12 rounded-xl bg-sunken text-ink flex items-center justify-center active:scale-95 transition-transform shrink-0"
            aria-label={copied === 'curl' ? 'Copied usage snippet' : 'Copy usage snippet'}
          >
            {copied === 'curl' ? <Check size={18} /> : <Copy size={18} />}
          </button>
        </div>
        <p className="text-[11px] text-muted font-medium mt-2">
          POST a title to /api/bridge/books with the same header. Revoke a token here if it leaks.
        </p>
      </div>

      {error && <p className="text-danger text-xs font-bold mt-2">{error}</p>}

      {revokeId && (
        <ConfirmDialog
          title="Revoke this token?"
          body="The assistant using it will stop immediately. You can create a new token after."
          confirmLabel="Revoke"
          tone="danger"
          onConfirm={() => { void revokeToken(); }}
          onCancel={() => setRevokeId(null)}
        />
      )}
    </section>
  );
}
