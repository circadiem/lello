import { handleBridgeReading } from '@/lib/assistantBridgeHttp';
import { createSupabaseBridgeRpc } from '@/lib/assistantBridgeRpc';

export async function GET(req: Request) {
  return handleBridgeReading(req, createSupabaseBridgeRpc());
}
