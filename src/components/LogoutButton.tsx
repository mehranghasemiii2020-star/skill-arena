<<<<<<< HEAD
'use client';

import { useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';

export function LogoutButton() {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  const handleLogout = async () => {
    setSigningOut(true);
    await supabase.auth.signOut();
    router.replace('/auth');
    router.refresh();
  };

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={signingOut}
      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition disabled:opacity-50 cursor-pointer"
    >
      <LogOut className="w-4 h-4" />
      <span>{signingOut ? 'در حال خروج...' : 'خروج'}</span>
    </button>
  );
=======
'use client';

import { useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';

export function LogoutButton() {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  const handleLogout = async () => {
    setSigningOut(true);
    await supabase.auth.signOut();
    router.replace('/auth');
    router.refresh();
  };

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={signingOut}
      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition disabled:opacity-50 cursor-pointer"
    >
      <LogOut className="w-4 h-4" />
      <span>{signingOut ? 'در حال خروج...' : 'خروج'}</span>
    </button>
  );
>>>>>>> 485f749d0654fce5897d5af2782a18867abc169a
}