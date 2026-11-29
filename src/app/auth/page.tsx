'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight, Building2, KeyRound, Mail, UserCheck } from 'lucide-react';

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
          throw new Error(error?.message || 'ایمیل یا رمز عبور نادرست است.');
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
            'حساب کاربری ساخته شد. در صورت نیاز به تایید ایمیل، صندوق ورودی خود را بررسی کنید و سپس وارد شوید.'
          );
          setMode('login');
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'خطای نامشخص در احراز هویت';
      setErrorMsg(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-white rounded-3xl p-7 border border-slate-200 shadow-sm space-y-6">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => router.push('/')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            <span>صفحه معرفی</span>
          </button>

          <span className="text-xs font-bold text-indigo-600">اسکیل‌آرنا</span>
        </div>

        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold text-slate-900">
            {mode === 'login' ? 'ورود به حساب کاربری' : 'ایجاد حساب کاربری جدید'}
          </h1>
          <p className="text-xs text-slate-500">
            {safeNextPath
              ? 'پس از ورود، مستقیماً به مسیر درخواستی هدایت می‌شوید.'
              : 'برای دسترسی به چالش‌ها یا پنل ارزیابی شرکت وارد شوید.'}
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
            ورود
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
            ثبت‌نام
          </button>
        </div>

        {mode === 'signup' && (
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700">نوع حساب کاربری</label>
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
                  <div className="text-xs font-bold">کارجو</div>
                  <div className="text-[11px] text-slate-500">انجام چالش</div>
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
                  <div className="text-xs font-bold">شرکت / داور</div>
                  <div className="text-[11px] text-slate-500">ساخت و داوری</div>
                </div>
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">ایمیل</label>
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
            <label className="block text-xs font-semibold text-slate-700 mb-1">رمز عبور</label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="حداقل ۶ کاراکتر"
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
              ? 'در حال پردازش...'
              : mode === 'login'
                ? 'ورود به حساب'
                : 'ساخت حساب کاربری'}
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
          در حال بارگذاری صفحه ورود...
        </div>
      }
    >
      <AuthContent />
    </Suspense>
  );
}