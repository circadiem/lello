import { handleBridgeLogBook } from '@/lib/assistantBridgeHttp';
import { createSupabaseBridgeRpc } from '@/lib/assistantBridgeRpc';

export async function POST(req: Request) {
  return handleBridgeLogBook(req, createSupabaseBridgeRpc());
}
