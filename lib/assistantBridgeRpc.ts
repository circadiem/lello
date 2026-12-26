import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { BridgeLogResult, BridgeReadingSnapshot, ParsedBookLog, ReadingQuery } from '@/lib/assistantBridge';
import type { AssistantBridgeRpc, BridgeRpcResult } from '@/lib/assistantBridgeHttp';

function bridgeClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? '';
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? '';
  if (!url || !key || url.includes('placeholder.supabase.co')) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (value == null || typeof value !== 'object' || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function unauthorized<T>(): BridgeRpcResult<T> {
  return { ok: false, status: 401, error: 'unauthorized' };
}

function unavailable<T>(): BridgeRpcResult<T> {
  return { ok: false, status: 503, error: 'assistant_bridge_unavailable' };
}

function mapRpcPayload<T>(data: unknown): BridgeRpcResult<T> {
  const record = asRecord(data);
  if (!record) return unavailable();
  if (record.ok === false) {
    if (record.error === 'unauthorized') return unauthorized();
    if (record.error === 'invalid') return { ok: false, status: 400, error: 'invalid_book' };
    return unavailable();
  }
  if (record.ok === true && record.data != null) {
    return { ok: true, data: record.data as T };
  }
  return unavailable();
}

export function createSupabaseBridgeRpc(): AssistantBridgeRpc {
  return {
    async reading(token: string, query: ReadingQuery) {
      const client = bridgeClient();
      if (!client) return unavailable();
      const { data, error } = await client.rpc('assistant_bridge_reading', {
        raw_token: token,
        since_at: query.since,
        result_limit: query.limit,
      });
      if (error) return unavailable();
      return mapRpcPayload<BridgeReadingSnapshot>(data);
    },
    async logBook(token: string, body: ParsedBookLog) {
      const client = bridgeClient();
      if (!client) return unavailable();
      const { data, error } = await client.rpc('assistant_bridge_log_book', {
        raw_token: token,
        book_title: body.title,
        book_author: body.author,
        book_notes: body.notes,
        book_date: body.date,
        book_status: body.status,
      });
      if (error) return unavailable();
      return mapRpcPayload<BridgeLogResult>(data);
    },
  };
}
