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
  Layers,
  ShieldCheck,
  Trophy,
  UserCheck,
} from 'lucide-react';
import { useUserRole } from '@/hooks/useUserRole';
import { LogoutButton } from '@/components/LogoutButton';

export default function HomePage() {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();
  const { userId, isReviewer, loading: roleLoading } = useUserRole();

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
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold shadow-xs">
              <Layers className="w-5 h-5" />
            </div>
            <span className="font-extrabold text-lg tracking-tight text-slate-900">
              اسکیل‌آرنا
            </span>
          </div>

          <div className="flex items-center gap-3">
            {!checkingAuth && !roleLoading && isAuthenticated ? (
              <>
                <button
                  type="button"
                  onClick={() => router.push('/challenges')}
                  className="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                >
                  چالش‌ها
                </button>
                <button
                  type="button"
                  onClick={() => router.push('/dashboard')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition cursor-pointer"
                >
                  <span>ورود به داشبورد</span>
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
                  ورود کارجو
                </button>
                <button
                  type="button"
                  onClick={() => router.push('/auth?intent=company')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition cursor-pointer"
                >
                  <Building2 className="w-4 h-4" />
                  <span>شروع برای شرکت‌ها</span>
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
            <span>سنجش مهارت عملی و ارزیابی ساختاریافته استخدامی</span>
          </div>

          <h1 className="text-3xl md:text-5xl font-extrabold text-slate-900 leading-tight max-w-4xl">
            استخدام و ارزیابی کارجوها بر اساس{' '}
            <span className="text-indigo-600">عملکرد واقعی</span>، نه صرفاً رزومه
          </h1>

          <p className="text-base text-slate-600 leading-8 max-w-3xl">
            سناریوهای شغلی واقعی بسازید، معیارهای نمره‌دهی دقیق تعریف کنید، کارجوها را با لینک
            دعوت اختصاصی وارد چالش کنید و در نهایت با جدول مقایسه و گزارش خروجی، بهترین گزینه را
            با اطمینان انتخاب کنید.
          </p>

          <div className="flex flex-wrap items-center gap-3.5 pt-2">
            <button
              type="button"
              onClick={handleCompanyCta}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold transition shadow-xs cursor-pointer"
            >
              <Building2 className="w-4 h-4" />
              <span>{isAuthenticated ? 'مدیریت ارزیابی‌ها' : 'ورود / ثبت‌نام شرکت'}</span>
            </button>

            <button
              type="button"
              onClick={handlePrimaryCta}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-sm font-bold transition cursor-pointer"
            >
              <UserCheck className="w-4 h-4 text-indigo-600" />
              <span>{isAuthenticated ? 'مشاهده چالش‌ها' : 'ورود کارجو و شروع چالش'}</span>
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
                <h2 className="text-lg font-bold text-slate-900">ویژه شرکت‌ها و تیم استخدام</h2>
                <p className="text-xs text-slate-500">
                  ساخت سناریو، نمره‌دهی مبتنی بر معیار و مقایسه نفرات برتر
                </p>
              </div>
            </div>

            <ul className="space-y-2.5 text-sm text-slate-700">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-1" />
                <span>تعریف چالش‌های اختصاصی همراه با معیارهای امتیازدهی و راهنمای داور</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-1" />
                <span>تولید لینک دعوت اختصاصی برای هر چالش و کنترل سهمیه ماهانه سازمان</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-1" />
                <span>مقایسه کارجوها بر اساس نمره کل، امتیاز هر معیار، یادداشت داور و خروجی CSV</span>
              </li>
            </ul>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Trophy className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">ویژه کارجوها</h2>
                <p className="text-xs text-slate-500">
                  نمایش توانمندی عملی در شرایط شبیه‌سازی‌شده و دریافت بازخورد شفاف
                </p>
              </div>
            </div>

            <ul className="space-y-2.5 text-sm text-slate-700">
              <li className="flex items-start gap-2">
                <FolderKanban className="w-4 h-4 text-indigo-600 shrink-0 mt-1" />
                <span>مشاهده صورت مسئله، مهلت مشخص و منابع چالش در محیطی متمرکز</span>
              </li>
              <li className="flex items-start gap-2">
                <FolderKanban className="w-4 h-4 text-indigo-600 shrink-0 mt-1" />
                <span>ارسال گزارش تحلیلی و لینک پروژه پیش از پایان زمان مقرر</span>
              </li>
              <li className="flex items-start gap-2">
                <FolderKanban className="w-4 h-4 text-indigo-600 shrink-0 mt-1" />
                <span>مشاهده وضعیت ارزیابی، امتیاز معیارها و بازخورد نهایی داور</span>
              </li>
            </ul>
          </div>
        </section>
      </main>
    </div>
  );
}