import { NextResponse } from 'next/server';

// The key stays on the server. The client only learns whether Magic Log
// and Discover can run. The CI dummy value does not count as configured.
export async function GET() {
  const key = process.env.GEMINI_API_KEY?.trim() ?? '';
  const enabled = key.length > 0 && key !== 'dummy';
  return NextResponse.json({ enabled });
}
