import { supabase } from '@/lib/supabaseClient';
import { MEMORY_SIGN_SECONDS } from '@/lib/memoryPhoto';

/** Short-lived URL for one object. Null when storage refuses the read. */
export async function signMemoryObject(path: string): Promise<string | null> {
  const { data, error } = await supabase.storage
    .from('memories')
    .createSignedUrl(path, MEMORY_SIGN_SECONDS);
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}
