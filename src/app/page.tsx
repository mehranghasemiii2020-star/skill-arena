'use client';

import { useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  FolderKanban,
  ShieldCheck,
  Trophy,
  UserCheck,
} from 'lucide-react';
import { useUserRole } from '@/hooks/useUserRole';
import { LogoutButton } from '@/components/LogoutButton';
import { BrandLogo } from '@/components/BrandLogo';

export default function HomePage() {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();
  const { isReviewer, loading: roleLoading } = useUserRole();

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    let active = true;

    async function checkSession() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!active) return;

      setIsAuthenticated(Boolean(user));
      setCheckingAuth(false);
    }

    checkSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setIsAuthenticated(Boolean(session?.user));
      setCheckingAuth(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [supabase]);

  const handlePrimaryCta = () => {
    if (isAuthenticated) {
      router.push(isReviewer ? '/dashboard' : '/challenges');
      return;
    }
    router.push('/auth?intent=candidate');
  };

  const handleCompanyCta = () => {
    if (isAuthenticated) {
      router.push(isReviewer ? '/dashboard' : '/challenges');
      return;
    }
    router.push('/auth?intent=company');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-white border-b border-slate-200/90 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <BrandLogo href="/" />

          <div className="flex items-center gap-3">
            {!checkingAuth && !roleLoading && isAuthenticated ? (
              <>
                <button
                  type="button"
                  onClick={() => router.push('/challenges')}
                  className="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                >
                  Ú†Ø§Ù„Ø´â€ŒÙ‡Ø§
                </button>
                <button
                  type="button"
                  onClick={() => router.push('/dashboard')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition cursor-pointer"
                >
                  <span>ÙˆØ±ÙˆØ¯ Ø¨Ù‡ Ø¯Ø§Ø´Ø¨ÙˆØ±Ø¯</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <LogoutButton />
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => router.push('/auth?intent=candidate')}
                  className="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                >
                  ÙˆØ±ÙˆØ¯ Ú©Ø§Ø±Ø¬Ùˆ
                </button>
                <button
                  type="button"
                  onClick={() => router.push('/auth?intent=company')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition cursor-pointer"
                >
                  <Building2 className="w-4 h-4" />
                  <span>Ø´Ø±ÙˆØ¹ Ø¨Ø±Ø§ÛŒ Ø´Ø±Ú©Øªâ€ŒÙ‡Ø§</span>
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-12 space-y-14">
        <section className="bg-white rounded-3xl p-8 md:p-12 border border-slate-200 shadow-sm space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold">
            <ShieldCheck className="w-4 h-4" />
            <span>Ø³Ù†Ø¬Ø´ Ù…Ù‡Ø§Ø±Øª Ø¹Ù…Ù„ÛŒ Ùˆ Ø§Ø±Ø²ÛŒØ§Ø¨ÛŒ Ø³Ø§Ø®ØªØ§Ø±ÛŒØ§ÙØªÙ‡ Ø§Ø³ØªØ®Ø¯Ø§Ù…ÛŒ</span>
          </div>

          <h1 className="text-3xl md:text-5xl font-extrabold text-slate-900 leading-tight max-w-4xl">
            Ø§Ø³ØªØ®Ø¯Ø§Ù… Ùˆ Ø§Ø±Ø²ÛŒØ§Ø¨ÛŒ Ú©Ø§Ø±Ø¬ÙˆÙ‡Ø§ Ø¨Ø± Ø§Ø³Ø§Ø³{' '}
            <span className="text-indigo-600">Ø¹Ù…Ù„Ú©Ø±Ø¯ ÙˆØ§Ù‚Ø¹ÛŒ</span>ØŒ Ù†Ù‡ ØµØ±ÙØ§Ù‹ Ø±Ø²ÙˆÙ…Ù‡
          </h1>

          <p className="text-base text-slate-600 leading-8 max-w-3xl">
            Ø³Ù†Ø§Ø±ÛŒÙˆÙ‡Ø§ÛŒ Ø´ØºÙ„ÛŒ ÙˆØ§Ù‚Ø¹ÛŒ Ø¨Ø³Ø§Ø²ÛŒØ¯ØŒ Ù…Ø¹ÛŒØ§Ø±Ù‡Ø§ÛŒ Ù†Ù…Ø±Ù‡â€ŒØ¯Ù‡ÛŒ Ø¯Ù‚ÛŒÙ‚ ØªØ¹Ø±ÛŒÙ Ú©Ù†ÛŒØ¯ØŒ Ú©Ø§Ø±Ø¬ÙˆÙ‡Ø§ Ø±Ø§ Ø¨Ø§ Ù„ÛŒÙ†Ú©
            Ø¯Ø¹ÙˆØª Ø§Ø®ØªØµØ§ØµÛŒ ÙˆØ§Ø±Ø¯ Ú†Ø§Ù„Ø´ Ú©Ù†ÛŒØ¯ Ùˆ Ø¯Ø± Ù†Ù‡Ø§ÛŒØª Ø¨Ø§ Ø¬Ø¯ÙˆÙ„ Ù…Ù‚Ø§ÛŒØ³Ù‡ Ùˆ Ú¯Ø²Ø§Ø±Ø´ Ø®Ø±ÙˆØ¬ÛŒØŒ Ø¨Ù‡ØªØ±ÛŒÙ† Ú¯Ø²ÛŒÙ†Ù‡ Ø±Ø§
            Ø¨Ø§ Ø§Ø·Ù…ÛŒÙ†Ø§Ù† Ø§Ù†ØªØ®Ø§Ø¨ Ú©Ù†ÛŒØ¯.
          </p>

          <div className="flex flex-wrap items-center gap-3.5 pt-2">
            <button
              type="button"
              onClick={handleCompanyCta}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold transition shadow-xs cursor-pointer"
            >
              <Building2 className="w-4 h-4" />
              <span>{isAuthenticated ? 'Ù…Ø¯ÛŒØ±ÛŒØª Ø§Ø±Ø²ÛŒØ§Ø¨ÛŒâ€ŒÙ‡Ø§' : 'ÙˆØ±ÙˆØ¯ / Ø«Ø¨Øªâ€ŒÙ†Ø§Ù… Ø´Ø±Ú©Øª'}</span>
            </button>

            <button
              type="button"
              onClick={handlePrimaryCta}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-sm font-bold transition cursor-pointer"
            >
              <UserCheck className="w-4 h-4 text-indigo-600" />
              <span>{isAuthenticated ? 'Ù…Ø´Ø§Ù‡Ø¯Ù‡ Ú†Ø§Ù„Ø´â€ŒÙ‡Ø§' : 'ÙˆØ±ÙˆØ¯ Ú©Ø§Ø±Ø¬Ùˆ Ùˆ Ø´Ø±ÙˆØ¹ Ú†Ø§Ù„Ø´'}</span>
            </button>
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <ClipboardCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">ÙˆÛŒÚ˜Ù‡ Ø´Ø±Ú©Øªâ€ŒÙ‡Ø§ Ùˆ ØªÛŒÙ… Ø§Ø³ØªØ®Ø¯Ø§Ù…</h2>
                <p className="text-xs text-slate-500">
                  Ø³Ø§Ø®Øª Ø³Ù†Ø§Ø±ÛŒÙˆØŒ Ù†Ù…Ø±Ù‡â€ŒØ¯Ù‡ÛŒ Ù…Ø¨ØªÙ†ÛŒ Ø¨Ø± Ù…Ø¹ÛŒØ§Ø± Ùˆ Ù…Ù‚Ø§ÛŒØ³Ù‡ Ù†ÙØ±Ø§Øª Ø¨Ø±ØªØ±
                </p>
              </div>
            </div>

            <ul className="space-y-2.5 text-sm text-slate-700">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-1" />
                <span>ØªØ¹Ø±ÛŒÙ Ú†Ø§Ù„Ø´â€ŒÙ‡Ø§ÛŒ Ø§Ø®ØªØµØ§ØµÛŒ Ù‡Ù…Ø±Ø§Ù‡ Ø¨Ø§ Ù…Ø¹ÛŒØ§Ø±Ù‡Ø§ÛŒ Ø§Ù…ØªÛŒØ§Ø²Ø¯Ù‡ÛŒ Ùˆ Ø±Ø§Ù‡Ù†Ù…Ø§ÛŒ Ø¯Ø§ÙˆØ±</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-1" />
                <span>ØªÙˆÙ„ÛŒØ¯ Ù„ÛŒÙ†Ú© Ø¯Ø¹ÙˆØª Ø§Ø®ØªØµØ§ØµÛŒ Ø¨Ø±Ø§ÛŒ Ù‡Ø± Ú†Ø§Ù„Ø´ Ùˆ Ú©Ù†ØªØ±Ù„ Ø³Ù‡Ù…ÛŒÙ‡ Ù…Ø§Ù‡Ø§Ù†Ù‡ Ø³Ø§Ø²Ù…Ø§Ù†</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-1" />
                <span>Ù…Ù‚Ø§ÛŒØ³Ù‡ Ú©Ø§Ø±Ø¬ÙˆÙ‡Ø§ Ø¨Ø± Ø§Ø³Ø§Ø³ Ù†Ù…Ø±Ù‡ Ú©Ù„ØŒ Ø§Ù…ØªÛŒØ§Ø² Ù‡Ø± Ù…Ø¹ÛŒØ§Ø±ØŒ ÛŒØ§Ø¯Ø¯Ø§Ø´Øª Ø¯Ø§ÙˆØ± Ùˆ Ø®Ø±ÙˆØ¬ÛŒ CSV</span>
              </li>
            </ul>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Trophy className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">ÙˆÛŒÚ˜Ù‡ Ú©Ø§Ø±Ø¬ÙˆÙ‡Ø§</h2>
                <p className="text-xs text-slate-500">
                  Ù†Ù…Ø§ÛŒØ´ ØªÙˆØ§Ù†Ù…Ù†Ø¯ÛŒ Ø¹Ù…Ù„ÛŒ Ø¯Ø± Ø´Ø±Ø§ÛŒØ· Ø´Ø¨ÛŒÙ‡â€ŒØ³Ø§Ø²ÛŒâ€ŒØ´Ø¯Ù‡ Ùˆ Ø¯Ø±ÛŒØ§ÙØª Ø¨Ø§Ø²Ø®ÙˆØ±Ø¯ Ø´ÙØ§Ù
                </p>
              </div>
            </div>

            <ul className="space-y-2.5 text-sm text-slate-700">
              <li className="flex items-start gap-2">
                <FolderKanban className="w-4 h-4 text-indigo-600 shrink-0 mt-1" />
                <span>Ù…Ø´Ø§Ù‡Ø¯Ù‡ ØµÙˆØ±Øª Ù…Ø³Ø¦Ù„Ù‡ØŒ Ù…Ù‡Ù„Øª Ù…Ø´Ø®Øµ Ùˆ Ù…Ù†Ø§Ø¨Ø¹ Ú†Ø§Ù„Ø´ Ø¯Ø± Ù…Ø­ÛŒØ·ÛŒ Ù…ØªÙ…Ø±Ú©Ø²</span>
              </li>
              <li className="flex items-start gap-2">
                <FolderKanban className="w-4 h-4 text-indigo-600 shrink-0 mt-1" />
                <span>Ø§Ø±Ø³Ø§Ù„ Ú¯Ø²Ø§Ø±Ø´ ØªØ­Ù„ÛŒÙ„ÛŒ Ùˆ Ù„ÛŒÙ†Ú© Ù¾Ø±ÙˆÚ˜Ù‡ Ù¾ÛŒØ´ Ø§Ø² Ù¾Ø§ÛŒØ§Ù† Ø²Ù…Ø§Ù† Ù…Ù‚Ø±Ø±</span>
              </li>
              <li className="flex items-start gap-2">
                <FolderKanban className="w-4 h-4 text-indigo-600 shrink-0 mt-1" />
                <span>Ù…Ø´Ø§Ù‡Ø¯Ù‡ ÙˆØ¶Ø¹ÛŒØª Ø§Ø±Ø²ÛŒØ§Ø¨ÛŒØŒ Ø§Ù…ØªÛŒØ§Ø² Ù…Ø¹ÛŒØ§Ø±Ù‡Ø§ Ùˆ Ø¨Ø§Ø²Ø®ÙˆØ±Ø¯ Ù†Ù‡Ø§ÛŒÛŒ Ø¯Ø§ÙˆØ±</span>
              </li>
            </ul>
          </div>
        </section>
      </main>
    </div>
  );
}
