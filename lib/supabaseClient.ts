import { createClient } from '@supabase/supabase-js';

// Fall back to harmless placeholders when env vars are absent during static
// prerendering (e.g. CI or a fresh clone running `npm run build` before setup).
const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-anon-key';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
