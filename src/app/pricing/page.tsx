<<<<<<< HEAD
'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Building2, Check, Coins, Gauge, Sparkles } from 'lucide-react';
import { createClient } from '@/lib/supabase';
import { ExtraTokenSelector } from '@/components/ExtraTokenSelector';

interface PricingPlan {
  id: 'starter' | 'growth' | 'enterprise';
  name: string;
  priceLabel: string;
  subLabel: string;
  highlighted?: boolean;
  features: string[];
  ctaLabel: string;
}

interface OrganizationQuota {
  id: string;
  name: string | null;
  plan_slug: string | null;
  monthly_invitation_quota: number;
  used_monthly_invitations: number;
  extra_tokens_balance: number;
}

const PLANS: PricingPlan[] = [
  {
    id: 'starter',
    name: 'شروع (Starter)',
    priceLabel: '۳۹۰,۰۰۰ تومان',
    subLabel: 'ماهانه — مناسب تیم‌های کوچک و استخدام مقطعی',
    features: [
      '۱۵ دعوت / ارزیابی ماهانه',
      'حداکثر ۵ سناریو فعال',
      'تا ۲ داور / ارزیاب',
      'امکان خرید توکن اضافه (۵۰,۰۰۰ تومان / توکن)',
    ],
    ctaLabel: 'انتخاب پلن شروع',
  },
  {
    id: 'growth',
    name: 'رشد (Growth)',
    priceLabel: '۹۹۰,۰۰۰ تومان',
    subLabel: 'ماهانه — مناسب شرکت‌های فعال و تیم‌های در حال رشد',
    highlighted: true,
    features: [
      '۶۰ دعوت / ارزیابی ماهانه',
      'حداکثر ۲۰ سناریو فعال',
      'تا ۸ داور / ارزیاب',
      'نمایش لوگو و نام شرکت + مقایسه کارجوها و خروجی گزارش',
    ],
    ctaLabel: 'انتخاب پلن رشد',
  },
  {
    id: 'enterprise',
    name: 'سازمانی (Enterprise)',
    priceLabel: 'توافقی',
    subLabel: 'سفارشی — مناسب سازمان‌ها و حجم بالای استخدام',
    features: [
      'سهمیه دعوت و سناریو سفارشی یا نامحدود',
      'تعداد داور نامحدود',
      'تنظیمات اختصاصی و برندینگ کامل',
      'گزارش پیشرفته و پشتیبانی اختصاصی',
    ],
    ctaLabel: 'درخواست مشاوره سازمانی',
  },
];

export default function PricingPage() {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();

  const [orgQuota, setOrgQuota] = useState<OrganizationQuota | null>(null);
  const [loadingQuota, setLoadingQuota] = useState(true);
  const [submittingPlan, setSubmittingPlan] = useState<string | null>(null);
  const [buyingTokens, setBuyingTokens] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadOrganizationQuota() {
      setLoadingQuota(true);

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!active) return;

      if (!user) {
        setOrgQuota(null);
        setLoadingQuota(false);
        return;
      }

      const { data, error } = await supabase
        .from('organizations')
        .select(
          'id, name, plan_slug, monthly_invitation_quota, used_monthly_invitations, extra_tokens_balance'
        )
        .eq('id', user.id)
        .maybeSingle();

      if (!active) return;

      if (error) {
        console.error('خطا در دریافت سهمیه سازمان:', error.message);
        setOrgQuota(null);
        setLoadingQuota(false);
        return;
      }

      if (data) {
        setOrgQuota({
          id: data.id,
          name: data.name ?? null,
          plan_slug: data.plan_slug ?? 'starter',
          monthly_invitation_quota: Number(data.monthly_invitation_quota ?? 0),
          used_monthly_invitations: Number(data.used_monthly_invitations ?? 0),
          extra_tokens_balance: Number(data.extra_tokens_balance ?? 0),
        });
      } else {
        setOrgQuota(null);
      }

      setLoadingQuota(false);
    }

    loadOrganizationQuota();

    return () => {
      active = false;
    };
  }, [supabase]);

  const remainingMonthlyQuota = orgQuota
    ? Math.max(0, orgQuota.monthly_invitation_quota - orgQuota.used_monthly_invitations)
    : 0;

  const totalAvailableInvitations =
    remainingMonthlyQuota + (orgQuota?.extra_tokens_balance ?? 0);

  async function handleSelectPlan(plan: PricingPlan) {
    setErrorMessage(null);
    setStatusMessage(null);

    if (plan.id === 'enterprise') {
      setStatusMessage(
        'درخواست پلن سازمانی ثبت شد. برای تنظیم سهمیه سفارشی از بخش پشتیبانی یا داشبورد اقدام کنید.'
      );
      return;
    }

    setSubmittingPlan(plan.id);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push('/auth?intent=company');
        return;
      }

      setStatusMessage(
        `پلن «${plan.name}» (${plan.priceLabel}) انتخاب شد. در مرحله بعد به درگاه پرداخت متصل می‌شود.`
      );
    } finally {
      setSubmittingPlan(null);
    }
  }

  async function handleBuyExtraTokens(tokenCount: number, totalToman: number) {
    setErrorMessage(null);
    setStatusMessage(null);
    setBuyingTokens(true);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push('/auth?intent=company');
        return;
      }

      setStatusMessage(
        `درخواست خرید ${tokenCount.toLocaleString('fa-IR')} توکن اضافه به مبلغ ${totalToman.toLocaleString('fa-IR')} تومان آماده ارسال به درگاه است.`
      );
    } catch {
      setErrorMessage('خطایی در ثبت درخواست خرید توکن رخ داد.');
    } finally {
      setBuyingTokens(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="max-w-6xl mx-auto px-6 py-10 space-y-10">
        {/* هدر صفحه */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900">
              تعرفه‌ها و شارژ توکن اضافه
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              پلن ماهانه مناسب تیم خود را انتخاب کنید یا در صورت اتمام سهمیه وسط ماه، توکن اضافه بخرید
            </p>
          </div>

          <button
            type="button"
            onClick={() => router.push('/dashboard')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            <span>بازگشت به داشبورد</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>

        {/* باکس وضعیت سهمیه و توکن سازمان */}
        {!loadingQuota && orgQuota && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Gauge className="w-4 h-4 text-indigo-600" />
                <span className="text-sm font-bold text-slate-900">
                  وضعیت سهمیه {orgQuota.name ? `«${orgQuota.name}»` : 'سازمان'}
                </span>
              </div>
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-indigo-50 text-indigo-700">
                پلن فعلی: {orgQuota.plan_slug || 'starter'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
              <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-200/70">
                <span className="block text-xs text-slate-500">سهمیه ماهانه (مصرف‌شده / کل)</span>
                <span className="text-base font-extrabold text-slate-900 mt-1 block">
                  {orgQuota.used_monthly_invitations.toLocaleString('fa-IR')} از{' '}
                  {orgQuota.monthly_invitation_quota.toLocaleString('fa-IR')} دعوت
                </span>
              </div>

              <div className="rounded-xl bg-amber-50/60 p-3.5 border border-amber-200/80">
                <span className="block text-xs text-amber-800 flex items-center gap-1">
                  <Coins className="w-3.5 h-3.5" />
                  <span>موجودی توکن اضافه</span>
                </span>
                <span className="text-base font-extrabold text-amber-900 mt-1 block">
                  {orgQuota.extra_tokens_balance.toLocaleString('fa-IR')} توکن
                </span>
              </div>

              <div className="rounded-xl bg-emerald-50/60 p-3.5 border border-emerald-200/80">
                <span className="block text-xs text-emerald-800">کل دعوت قابل ارسال</span>
                <span className="text-base font-extrabold text-emerald-900 mt-1 block">
                  {totalAvailableInvitations.toLocaleString('fa-IR')} دعوت
                </span>
              </div>
            </div>
          </div>
        )}

        {statusMessage && (
          <div className="p-4 rounded-2xl bg-indigo-50 text-indigo-800 border border-indigo-200 text-sm">
            {statusMessage}
          </div>
        )}

        {errorMessage && (
          <div className="p-4 rounded-2xl bg-rose-50 text-rose-700 border border-rose-200 text-sm">
            {errorMessage}
          </div>
        )}

        {/* کارت‌های پلن‌های ماهانه */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PLANS.map((plan) => (
            <div
              key={plan.id}
              className={`rounded-3xl p-6 border flex flex-col justify-between gap-6 bg-white ${
                plan.highlighted
                  ? 'border-indigo-500 ring-2 ring-indigo-500/15 shadow-md'
                  : 'border-slate-200 shadow-2xs'
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-extrabold text-slate-900">{plan.name}</h2>
                  {plan.highlighted && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>پیشنهادی</span>
                    </span>
                  )}
                </div>

                <div>
                  <div className="text-2xl font-extrabold text-slate-900">
                    {plan.priceLabel}
                  </div>
                  <p className="text-xs text-slate-500 mt-1 leading-5">{plan.subLabel}</p>
                </div>

                <ul className="space-y-2.5 pt-2 border-t border-slate-100 text-xs sm:text-sm text-slate-700">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                disabled={submittingPlan === plan.id}
                onClick={() => handleSelectPlan(plan)}
                className={`w-full py-3 px-4 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer disabled:opacity-50 ${
                  plan.highlighted
                    ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                    : 'bg-slate-900 hover:bg-slate-800 text-white'
                }`}
              >
                {submittingPlan === plan.id ? 'در حال پردازش...' : plan.ctaLabel}
              </button>
            </div>
          ))}
        </div>

        {/* بخش خرید توکن اضافه وسط ماه */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-3 bg-white rounded-2xl border border-slate-200 p-6">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-indigo-700 bg-indigo-50 px-3 py-1 rounded-full">
              <Building2 className="w-3.5 h-3.5" />
              <span>شارژ فوری میان‌دوره</span>
            </div>
            <h3 className="text-lg font-extrabold text-slate-900">
              سهمیه ماهانه‌تان تمام شد؟
            </h3>
            <p className="text-sm text-slate-600 leading-7">
              اگر وسط ماه نیاز به دعوت کارجوهای بیشتری داشتید، بدون تغییر پلن می‌توانید به تعداد
              دلخواه توکن اضافه بخرید. هزینه هر توکن <strong>۵۰,۰۰۰ تومان</strong> است و بلافاصله
              پس از پرداخت به موجودی دعوت‌های سازمان اضافه می‌شود.
            </p>
          </div>

          <div className="lg:col-span-7">
            <ExtraTokenSelector
              currentExtraTokens={orgQuota?.extra_tokens_balance ?? 0}
              loading={buyingTokens}
              onConfirmPurchase={handleBuyExtraTokens}
            />
          </div>
        </div>
      </div>
    </div>
  );
=======
'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Building2, Check, Coins, Gauge, Sparkles } from 'lucide-react';
import { createClient } from '@/lib/supabase';
import { ExtraTokenSelector } from '@/components/ExtraTokenSelector';

interface PricingPlan {
  id: 'starter' | 'growth' | 'enterprise';
  name: string;
  priceLabel: string;
  subLabel: string;
  highlighted?: boolean;
  features: string[];
  ctaLabel: string;
}

interface OrganizationQuota {
  id: string;
  name: string | null;
  plan_slug: string | null;
  monthly_invitation_quota: number;
  used_monthly_invitations: number;
  extra_tokens_balance: number;
}

const PLANS: PricingPlan[] = [
  {
    id: 'starter',
    name: 'شروع (Starter)',
    priceLabel: '۳۹۰,۰۰۰ تومان',
    subLabel: 'ماهانه — مناسب تیم‌های کوچک و استخدام مقطعی',
    features: [
      '۱۵ دعوت / ارزیابی ماهانه',
      'حداکثر ۵ سناریو فعال',
      'تا ۲ داور / ارزیاب',
      'امکان خرید توکن اضافه (۵۰,۰۰۰ تومان / توکن)',
    ],
    ctaLabel: 'انتخاب پلن شروع',
  },
  {
    id: 'growth',
    name: 'رشد (Growth)',
    priceLabel: '۹۹۰,۰۰۰ تومان',
    subLabel: 'ماهانه — مناسب شرکت‌های فعال و تیم‌های در حال رشد',
    highlighted: true,
    features: [
      '۶۰ دعوت / ارزیابی ماهانه',
      'حداکثر ۲۰ سناریو فعال',
      'تا ۸ داور / ارزیاب',
      'نمایش لوگو و نام شرکت + مقایسه کارجوها و خروجی گزارش',
    ],
    ctaLabel: 'انتخاب پلن رشد',
  },
  {
    id: 'enterprise',
    name: 'سازمانی (Enterprise)',
    priceLabel: 'توافقی',
    subLabel: 'سفارشی — مناسب سازمان‌ها و حجم بالای استخدام',
    features: [
      'سهمیه دعوت و سناریو سفارشی یا نامحدود',
      'تعداد داور نامحدود',
      'تنظیمات اختصاصی و برندینگ کامل',
      'گزارش پیشرفته و پشتیبانی اختصاصی',
    ],
    ctaLabel: 'درخواست مشاوره سازمانی',
  },
];

export default function PricingPage() {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();

  const [orgQuota, setOrgQuota] = useState<OrganizationQuota | null>(null);
  const [loadingQuota, setLoadingQuota] = useState(true);
  const [submittingPlan, setSubmittingPlan] = useState<string | null>(null);
  const [buyingTokens, setBuyingTokens] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadOrganizationQuota() {
      setLoadingQuota(true);

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!active) return;

      if (!user) {
        setOrgQuota(null);
        setLoadingQuota(false);
        return;
      }

      const { data, error } = await supabase
        .from('organizations')
        .select(
          'id, name, plan_slug, monthly_invitation_quota, used_monthly_invitations, extra_tokens_balance'
        )
        .eq('id', user.id)
        .maybeSingle();

      if (!active) return;

      if (error) {
        console.error('خطا در دریافت سهمیه سازمان:', error.message);
        setOrgQuota(null);
        setLoadingQuota(false);
        return;
      }

      if (data) {
        setOrgQuota({
          id: data.id,
          name: data.name ?? null,
          plan_slug: data.plan_slug ?? 'starter',
          monthly_invitation_quota: Number(data.monthly_invitation_quota ?? 0),
          used_monthly_invitations: Number(data.used_monthly_invitations ?? 0),
          extra_tokens_balance: Number(data.extra_tokens_balance ?? 0),
        });
      } else {
        setOrgQuota(null);
      }

      setLoadingQuota(false);
    }

    loadOrganizationQuota();

    return () => {
      active = false;
    };
  }, [supabase]);

  const remainingMonthlyQuota = orgQuota
    ? Math.max(0, orgQuota.monthly_invitation_quota - orgQuota.used_monthly_invitations)
    : 0;

  const totalAvailableInvitations =
    remainingMonthlyQuota + (orgQuota?.extra_tokens_balance ?? 0);

  async function handleSelectPlan(plan: PricingPlan) {
    setErrorMessage(null);
    setStatusMessage(null);

    if (plan.id === 'enterprise') {
      setStatusMessage(
        'درخواست پلن سازمانی ثبت شد. برای تنظیم سهمیه سفارشی از بخش پشتیبانی یا داشبورد اقدام کنید.'
      );
      return;
    }

    setSubmittingPlan(plan.id);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push('/auth?intent=company');
        return;
      }

      setStatusMessage(
        `پلن «${plan.name}» (${plan.priceLabel}) انتخاب شد. در مرحله بعد به درگاه پرداخت متصل می‌شود.`
      );
    } finally {
      setSubmittingPlan(null);
    }
  }

  async function handleBuyExtraTokens(tokenCount: number, totalToman: number) {
    setErrorMessage(null);
    setStatusMessage(null);
    setBuyingTokens(true);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push('/auth?intent=company');
        return;
      }

      setStatusMessage(
        `درخواست خرید ${tokenCount.toLocaleString('fa-IR')} توکن اضافه به مبلغ ${totalToman.toLocaleString('fa-IR')} تومان آماده ارسال به درگاه است.`
      );
    } catch {
      setErrorMessage('خطایی در ثبت درخواست خرید توکن رخ داد.');
    } finally {
      setBuyingTokens(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="max-w-6xl mx-auto px-6 py-10 space-y-10">
        {/* هدر صفحه */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900">
              تعرفه‌ها و شارژ توکن اضافه
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              پلن ماهانه مناسب تیم خود را انتخاب کنید یا در صورت اتمام سهمیه وسط ماه، توکن اضافه بخرید
            </p>
          </div>

          <button
            type="button"
            onClick={() => router.push('/dashboard')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            <span>بازگشت به داشبورد</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>

        {/* باکس وضعیت سهمیه و توکن سازمان */}
        {!loadingQuota && orgQuota && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Gauge className="w-4 h-4 text-indigo-600" />
                <span className="text-sm font-bold text-slate-900">
                  وضعیت سهمیه {orgQuota.name ? `«${orgQuota.name}»` : 'سازمان'}
                </span>
              </div>
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-indigo-50 text-indigo-700">
                پلن فعلی: {orgQuota.plan_slug || 'starter'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
              <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-200/70">
                <span className="block text-xs text-slate-500">سهمیه ماهانه (مصرف‌شده / کل)</span>
                <span className="text-base font-extrabold text-slate-900 mt-1 block">
                  {orgQuota.used_monthly_invitations.toLocaleString('fa-IR')} از{' '}
                  {orgQuota.monthly_invitation_quota.toLocaleString('fa-IR')} دعوت
                </span>
              </div>

              <div className="rounded-xl bg-amber-50/60 p-3.5 border border-amber-200/80">
                <span className="block text-xs text-amber-800 flex items-center gap-1">
                  <Coins className="w-3.5 h-3.5" />
                  <span>موجودی توکن اضافه</span>
                </span>
                <span className="text-base font-extrabold text-amber-900 mt-1 block">
                  {orgQuota.extra_tokens_balance.toLocaleString('fa-IR')} توکن
                </span>
              </div>

              <div className="rounded-xl bg-emerald-50/60 p-3.5 border border-emerald-200/80">
                <span className="block text-xs text-emerald-800">کل دعوت قابل ارسال</span>
                <span className="text-base font-extrabold text-emerald-900 mt-1 block">
                  {totalAvailableInvitations.toLocaleString('fa-IR')} دعوت
                </span>
              </div>
            </div>
          </div>
        )}

        {statusMessage && (
          <div className="p-4 rounded-2xl bg-indigo-50 text-indigo-800 border border-indigo-200 text-sm">
            {statusMessage}
          </div>
        )}

        {errorMessage && (
          <div className="p-4 rounded-2xl bg-rose-50 text-rose-700 border border-rose-200 text-sm">
            {errorMessage}
          </div>
        )}

        {/* کارت‌های پلن‌های ماهانه */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PLANS.map((plan) => (
            <div
              key={plan.id}
              className={`rounded-3xl p-6 border flex flex-col justify-between gap-6 bg-white ${
                plan.highlighted
                  ? 'border-indigo-500 ring-2 ring-indigo-500/15 shadow-md'
                  : 'border-slate-200 shadow-2xs'
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-extrabold text-slate-900">{plan.name}</h2>
                  {plan.highlighted && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>پیشنهادی</span>
                    </span>
                  )}
                </div>

                <div>
                  <div className="text-2xl font-extrabold text-slate-900">
                    {plan.priceLabel}
                  </div>
                  <p className="text-xs text-slate-500 mt-1 leading-5">{plan.subLabel}</p>
                </div>

                <ul className="space-y-2.5 pt-2 border-t border-slate-100 text-xs sm:text-sm text-slate-700">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                disabled={submittingPlan === plan.id}
                onClick={() => handleSelectPlan(plan)}
                className={`w-full py-3 px-4 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer disabled:opacity-50 ${
                  plan.highlighted
                    ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                    : 'bg-slate-900 hover:bg-slate-800 text-white'
                }`}
              >
                {submittingPlan === plan.id ? 'در حال پردازش...' : plan.ctaLabel}
              </button>
            </div>
          ))}
        </div>

        {/* بخش خرید توکن اضافه وسط ماه */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-3 bg-white rounded-2xl border border-slate-200 p-6">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-indigo-700 bg-indigo-50 px-3 py-1 rounded-full">
              <Building2 className="w-3.5 h-3.5" />
              <span>شارژ فوری میان‌دوره</span>
            </div>
            <h3 className="text-lg font-extrabold text-slate-900">
              سهمیه ماهانه‌تان تمام شد؟
            </h3>
            <p className="text-sm text-slate-600 leading-7">
              اگر وسط ماه نیاز به دعوت کارجوهای بیشتری داشتید، بدون تغییر پلن می‌توانید به تعداد
              دلخواه توکن اضافه بخرید. هزینه هر توکن <strong>۵۰,۰۰۰ تومان</strong> است و بلافاصله
              پس از پرداخت به موجودی دعوت‌های سازمان اضافه می‌شود.
            </p>
          </div>

          <div className="lg:col-span-7">
            <ExtraTokenSelector
              currentExtraTokens={orgQuota?.extra_tokens_balance ?? 0}
              loading={buyingTokens}
              onConfirmPurchase={handleBuyExtraTokens}
            />
          </div>
        </div>
      </div>
    </div>
  );
>>>>>>> 485f749d0654fce5897d5af2782a18867abc169a
}