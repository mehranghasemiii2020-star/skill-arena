import { createBrowserClient } from '@supabase/ssr';

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
<<<<<<< HEAD
}
=======
}
>>>>>>> 485f749d0654fce5897d5af2782a18867abc169a
