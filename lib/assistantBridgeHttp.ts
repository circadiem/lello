import { NextResponse } from 'next/server';
import {
  parseAssistantBearer,
  parseBookLogBody,
  parseReadingQuery,
  type BridgeLogResult,
  type BridgeReadingSnapshot,
  type ParsedBookLog,
  type ReadingQuery,
} from '@/lib/assistantBridge';

export type BridgeRpcFailure = { ok: false; status: 400 | 401 | 503; error: string };
export type BridgeRpcSuccess<T> = { ok: true; data: T };
export type BridgeRpcResult<T> = BridgeRpcSuccess<T> | BridgeRpcFailure;

export interface AssistantBridgeRpc {
  reading: (token: string, query: ReadingQuery) => Promise<BridgeRpcResult<BridgeReadingSnapshot>>;
  logBook: (token: string, body: ParsedBookLog) => Promise<BridgeRpcResult<BridgeLogResult>>;
}

function jsonError(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

function requireToken(req: Request): string | NextResponse {
  const token = parseAssistantBearer(req.headers.get('Authorization'));
  if (!token) return jsonError('unauthorized', 401);
  return token;
}

export async function handleBridgeReading(
  req: Request,
  rpc: AssistantBridgeRpc,
): Promise<NextResponse> {
  const token = requireToken(req);
  if (token instanceof NextResponse) return token;

  const query = parseReadingQuery(new URL(req.url));
  if ('error' in query) return jsonError(query.error, 400);

  const result = await rpc.reading(token, query);
  if (!result.ok) return jsonError(result.error, result.status);
  return NextResponse.json(result.data);
}

export async function handleBridgeLogBook(
  req: Request,
  rpc: AssistantBridgeRpc,
): Promise<NextResponse> {
  const token = requireToken(req);
  if (token instanceof NextResponse) return token;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError('JSON object required', 400);
  }

  const parsed = parseBookLogBody(body);
  if ('error' in parsed) return jsonError(parsed.error, 400);

  const result = await rpc.logBook(token, parsed);
  if (!result.ok) return jsonError(result.error, result.status);
  return NextResponse.json(result.data, { status: result.data.created ? 201 : 200 });
}
