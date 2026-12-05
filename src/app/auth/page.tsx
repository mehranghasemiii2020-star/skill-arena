'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight, Building2, KeyRound, Mail, UserCheck } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';

type AuthMode = 'login' | 'signup';
type SignupRoleChoice = 'candidate' | 'company';

function AuthContent() {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();
  const searchParams = useSearchParams();

  const nextParam = searchParams.get('next');
  const intentParam = searchParams.get('intent');

  const safeNextPath = useMemo(() => {
    if (!nextParam) return null;
    if (!nextParam.startsWith('/') || nextParam.startsWith('//')) return null;
    return nextParam;
  }, [nextParam]);

  const [mode, setMode] = useState<AuthMode>('login');
  const [signupRole, setSignupRole] = useState<SignupRoleChoice>(
    intentParam === 'company' ? 'company' : 'candidate'
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    if (intentParam === 'company') {
      setSignupRole('company');
    } else if (intentParam === 'candidate') {
      setSignupRole('candidate');
    }
  }, [intentParam]);

  const redirectAfterLogin = async (userId: string) => {
    if (safeNextPath) {
      router.replace(safeNextPath);
      return;
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .maybeSingle();

    const role = profile?.role;
    if (role === 'company' || role === 'reviewer' || role === 'admin') {
      router.replace('/dashboard');
    } else {
      router.replace('/challenges');
    }
  };

  useEffect(() => {
    let active = true;

    async function checkExistingSession() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!active) return;
      if (user) {
        await redirectAfterLogin(user.id);
      }
    }

    checkExistingSession();

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    setInfoMsg(null);

    const cleanEmail = email.trim();

    try {
      if (mode === 'login') {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (error || !data.user) {
          throw new Error(error?.message || 'Ø§ÛŒÙ…ÛŒÙ„ ÛŒØ§ Ø±Ù…Ø² Ø¹Ø¨ÙˆØ± Ù†Ø§Ø¯Ø±Ø³Øª Ø§Ø³Øª.');
        }

        await redirectAfterLogin(data.user.id);
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: {
              role: signupRole,
            },
          },
        });

        if (error) {
          throw new Error(error.message);
        }

        if (data.user) {
          await supabase
            .from('profiles')
            .upsert(
              {
                id: data.user.id,
                email: cleanEmail,
                role: signupRole,
              },
              { onConflict: 'id' }
            );
        }

        if (data.session && data.user) {
          await redirectAfterLogin(data.user.id);
        } else {
          setInfoMsg(
            'Ø­Ø³Ø§Ø¨ Ú©Ø§Ø±Ø¨Ø±ÛŒ Ø³Ø§Ø®ØªÙ‡ Ø´Ø¯. Ø¯Ø± ØµÙˆØ±Øª Ù†ÛŒØ§Ø² Ø¨Ù‡ ØªØ§ÛŒÛŒØ¯ Ø§ÛŒÙ…ÛŒÙ„ØŒ ØµÙ†Ø¯ÙˆÙ‚ ÙˆØ±ÙˆØ¯ÛŒ Ø®ÙˆØ¯ Ø±Ø§ Ø¨Ø±Ø±Ø³ÛŒ Ú©Ù†ÛŒØ¯ Ùˆ Ø³Ù¾Ø³ ÙˆØ§Ø±Ø¯ Ø´ÙˆÛŒØ¯.'
          );
          setMode('login');
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Ø®Ø·Ø§ÛŒ Ù†Ø§Ù…Ø´Ø®Øµ Ø¯Ø± Ø§Ø­Ø±Ø§Ø² Ù‡ÙˆÛŒØª';
      setErrorMsg(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-white rounded-3xl p-7 border border-slate-200 shadow-sm space-y-6">
        <div className="flex items-center justify-between gap-2">
          <BrandLogo href="/" />

          <button
            type="button"
            onClick={() => router.push('/')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            <span>ØµÙØ­Ù‡ Ù…Ø¹Ø±ÙÛŒ</span>
          </button>
        </div>

        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold text-slate-900">
            {mode === 'login' ? 'ÙˆØ±ÙˆØ¯ Ø¨Ù‡ Ø­Ø³Ø§Ø¨ Ú©Ø§Ø±Ø¨Ø±ÛŒ' : 'Ø§ÛŒØ¬Ø§Ø¯ Ø­Ø³Ø§Ø¨ Ú©Ø§Ø±Ø¨Ø±ÛŒ Ø¬Ø¯ÛŒØ¯'}
          </h1>
          <p className="text-xs text-slate-500">
            {safeNextPath
              ? 'Ù¾Ø³ Ø§Ø² ÙˆØ±ÙˆØ¯ØŒ Ù…Ø³ØªÙ‚ÛŒÙ…Ø§Ù‹ Ø¨Ù‡ Ù…Ø³ÛŒØ± Ø¯Ø±Ø®ÙˆØ§Ø³ØªÛŒ Ù‡Ø¯Ø§ÛŒØª Ù…ÛŒâ€ŒØ´ÙˆÛŒØ¯.'
              : 'Ø¨Ø±Ø§ÛŒ Ø¯Ø³ØªØ±Ø³ÛŒ Ø¨Ù‡ Ú†Ø§Ù„Ø´â€ŒÙ‡Ø§ ÛŒØ§ Ù¾Ù†Ù„ Ø§Ø±Ø²ÛŒØ§Ø¨ÛŒ Ø´Ø±Ú©Øª ÙˆØ§Ø±Ø¯ Ø´ÙˆÛŒØ¯.'}
          </p>
        </div>

        <div className="grid grid-cols-2 p-1 rounded-2xl bg-slate-100">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setErrorMsg(null);
            }}
            className={`py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              mode === 'login'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            ÙˆØ±ÙˆØ¯
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setErrorMsg(null);
            }}
            className={`py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              mode === 'signup'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Ø«Ø¨Øªâ€ŒÙ†Ø§Ù…
          </button>
        </div>

        {mode === 'signup' && (
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700">Ù†ÙˆØ¹ Ø­Ø³Ø§Ø¨ Ú©Ø§Ø±Ø¨Ø±ÛŒ</label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setSignupRole('candidate')}
                className={`p-3 rounded-2xl border text-right transition cursor-pointer flex items-center gap-2 ${
                  signupRole === 'candidate'
                    ? 'border-indigo-600 bg-indigo-50/70 text-indigo-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <UserCheck className="w-4 h-4 text-indigo-600 shrink-0" />
                <div>
                  <div className="text-xs font-bold">Ú©Ø§Ø±Ø¬Ùˆ</div>
                  <div className="text-[11px] text-slate-500">Ø§Ù†Ø¬Ø§Ù… Ú†Ø§Ù„Ø´</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSignupRole('company')}
                className={`p-3 rounded-2xl border text-right transition cursor-pointer flex items-center gap-2 ${
                  signupRole === 'company'
                    ? 'border-indigo-600 bg-indigo-50/70 text-indigo-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Building2 className="w-4 h-4 text-indigo-600 shrink-0" />
                <div>
                  <div className="text-xs font-bold">Ø´Ø±Ú©Øª / Ø¯Ø§ÙˆØ±</div>
                  <div className="text-[11px] text-slate-500">Ø³Ø§Ø®Øª Ùˆ Ø¯Ø§ÙˆØ±ÛŒ</div>
                </div>
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Ø§ÛŒÙ…ÛŒÙ„</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full pr-10 pl-3.5 py-2.5 border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Ø±Ù…Ø² Ø¹Ø¨ÙˆØ±</label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Ø­Ø¯Ø§Ù‚Ù„ Û¶ Ú©Ø§Ø±Ø§Ú©ØªØ±"
                className="w-full pr-10 pl-3.5 py-2.5 border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs leading-5">
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs leading-5">
              {infoMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold transition disabled:opacity-50 cursor-pointer"
          >
            {submitting
              ? 'Ø¯Ø± Ø­Ø§Ù„ Ù¾Ø±Ø¯Ø§Ø²Ø´...'
              : mode === 'login'
                ? 'ÙˆØ±ÙˆØ¯ Ø¨Ù‡ Ø­Ø³Ø§Ø¨'
                : 'Ø³Ø§Ø®Øª Ø­Ø³Ø§Ø¨ Ú©Ø§Ø±Ø¨Ø±ÛŒ'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-slate-600 text-sm">
          Ø¯Ø± Ø­Ø§Ù„ Ø¨Ø§Ø±Ú¯Ø°Ø§Ø±ÛŒ ØµÙØ­Ù‡ ÙˆØ±ÙˆØ¯...
        </div>
      }
    >
      <AuthContent />
    </Suspense>
  );
}
