import { createBrowserClient } from '@supabase/ssr';

export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error(
      'Ú©Ù„ÛŒØ¯Ù‡Ø§ÛŒ NEXT_PUBLIC_SUPABASE_URL Ùˆ NEXT_PUBLIC_SUPABASE_ANON_KEY Ø¯Ø± ÙØ§ÛŒÙ„ .env.local ØªÙ†Ø¸ÛŒÙ… Ù†Ø´Ø¯Ù‡â€ŒØ§Ù†Ø¯.'
    );
  }

  return createBrowserClient(url, anonKey);
}
