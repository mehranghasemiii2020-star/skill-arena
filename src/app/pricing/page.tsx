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
    name: 'Ø´Ø±ÙˆØ¹ (Starter)',
    priceLabel: 'Û³Û¹Û°,Û°Û°Û° ØªÙˆÙ…Ø§Ù†',
    subLabel: 'Ù…Ø§Ù‡Ø§Ù†Ù‡ â€” Ù…Ù†Ø§Ø³Ø¨ ØªÛŒÙ…â€ŒÙ‡Ø§ÛŒ Ú©ÙˆÚ†Ú© Ùˆ Ø§Ø³ØªØ®Ø¯Ø§Ù… Ù…Ù‚Ø·Ø¹ÛŒ',
    features: [
      'Û±Ûµ Ø¯Ø¹ÙˆØª / Ø§Ø±Ø²ÛŒØ§Ø¨ÛŒ Ù…Ø§Ù‡Ø§Ù†Ù‡',
      'Ø­Ø¯Ø§Ú©Ø«Ø± Ûµ Ø³Ù†Ø§Ø±ÛŒÙˆ ÙØ¹Ø§Ù„',
      'ØªØ§ Û² Ø¯Ø§ÙˆØ± / Ø§Ø±Ø²ÛŒØ§Ø¨',
      'Ø§Ù…Ú©Ø§Ù† Ø®Ø±ÛŒØ¯ ØªÙˆÚ©Ù† Ø§Ø¶Ø§ÙÙ‡ (ÛµÛ°,Û°Û°Û° ØªÙˆÙ…Ø§Ù† / ØªÙˆÚ©Ù†)',
    ],
    ctaLabel: 'Ø§Ù†ØªØ®Ø§Ø¨ Ù¾Ù„Ù† Ø´Ø±ÙˆØ¹',
  },
  {
    id: 'growth',
    name: 'Ø±Ø´Ø¯ (Growth)',
    priceLabel: 'Û¹Û¹Û°,Û°Û°Û° ØªÙˆÙ…Ø§Ù†',
    subLabel: 'Ù…Ø§Ù‡Ø§Ù†Ù‡ â€” Ù…Ù†Ø§Ø³Ø¨ Ø´Ø±Ú©Øªâ€ŒÙ‡Ø§ÛŒ ÙØ¹Ø§Ù„ Ùˆ ØªÛŒÙ…â€ŒÙ‡Ø§ÛŒ Ø¯Ø± Ø­Ø§Ù„ Ø±Ø´Ø¯',
    highlighted: true,
    features: [
      'Û¶Û° Ø¯Ø¹ÙˆØª / Ø§Ø±Ø²ÛŒØ§Ø¨ÛŒ Ù…Ø§Ù‡Ø§Ù†Ù‡',
      'Ø­Ø¯Ø§Ú©Ø«Ø± Û²Û° Ø³Ù†Ø§Ø±ÛŒÙˆ ÙØ¹Ø§Ù„',
      'ØªØ§ Û¸ Ø¯Ø§ÙˆØ± / Ø§Ø±Ø²ÛŒØ§Ø¨',
      'Ù†Ù…Ø§ÛŒØ´ Ù„ÙˆÚ¯Ùˆ Ùˆ Ù†Ø§Ù… Ø´Ø±Ú©Øª + Ù…Ù‚Ø§ÛŒØ³Ù‡ Ú©Ø§Ø±Ø¬ÙˆÙ‡Ø§ Ùˆ Ø®Ø±ÙˆØ¬ÛŒ Ú¯Ø²Ø§Ø±Ø´',
    ],
    ctaLabel: 'Ø§Ù†ØªØ®Ø§Ø¨ Ù¾Ù„Ù† Ø±Ø´Ø¯',
  },
  {
    id: 'enterprise',
    name: 'Ø³Ø§Ø²Ù…Ø§Ù†ÛŒ (Enterprise)',
    priceLabel: 'ØªÙˆØ§ÙÙ‚ÛŒ',
    subLabel: 'Ø³ÙØ§Ø±Ø´ÛŒ â€” Ù…Ù†Ø§Ø³Ø¨ Ø³Ø§Ø²Ù…Ø§Ù†â€ŒÙ‡Ø§ Ùˆ Ø­Ø¬Ù… Ø¨Ø§Ù„Ø§ÛŒ Ø§Ø³ØªØ®Ø¯Ø§Ù…',
    features: [
      'Ø³Ù‡Ù…ÛŒÙ‡ Ø¯Ø¹ÙˆØª Ùˆ Ø³Ù†Ø§Ø±ÛŒÙˆ Ø³ÙØ§Ø±Ø´ÛŒ ÛŒØ§ Ù†Ø§Ù…Ø­Ø¯ÙˆØ¯',
      'ØªØ¹Ø¯Ø§Ø¯ Ø¯Ø§ÙˆØ± Ù†Ø§Ù…Ø­Ø¯ÙˆØ¯',
      'ØªÙ†Ø¸ÛŒÙ…Ø§Øª Ø§Ø®ØªØµØ§ØµÛŒ Ùˆ Ø¨Ø±Ù†Ø¯ÛŒÙ†Ú¯ Ú©Ø§Ù…Ù„',
      'Ú¯Ø²Ø§Ø±Ø´ Ù¾ÛŒØ´Ø±ÙØªÙ‡ Ùˆ Ù¾Ø´ØªÛŒØ¨Ø§Ù†ÛŒ Ø§Ø®ØªØµØ§ØµÛŒ',
    ],
    ctaLabel: 'Ø¯Ø±Ø®ÙˆØ§Ø³Øª Ù…Ø´Ø§ÙˆØ±Ù‡ Ø³Ø§Ø²Ù…Ø§Ù†ÛŒ',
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
        console.error('Ø®Ø·Ø§ Ø¯Ø± Ø¯Ø±ÛŒØ§ÙØª Ø³Ù‡Ù…ÛŒÙ‡ Ø³Ø§Ø²Ù…Ø§Ù†:', error.message);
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
        'Ø¯Ø±Ø®ÙˆØ§Ø³Øª Ù¾Ù„Ù† Ø³Ø§Ø²Ù…Ø§Ù†ÛŒ Ø«Ø¨Øª Ø´Ø¯. Ø¨Ø±Ø§ÛŒ ØªÙ†Ø¸ÛŒÙ… Ø³Ù‡Ù…ÛŒÙ‡ Ø³ÙØ§Ø±Ø´ÛŒ Ø§Ø² Ø¨Ø®Ø´ Ù¾Ø´ØªÛŒØ¨Ø§Ù†ÛŒ ÛŒØ§ Ø¯Ø§Ø´Ø¨ÙˆØ±Ø¯ Ø§Ù‚Ø¯Ø§Ù… Ú©Ù†ÛŒØ¯.'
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
        `Ù¾Ù„Ù† Â«${plan.name}Â» (${plan.priceLabel}) Ø§Ù†ØªØ®Ø§Ø¨ Ø´Ø¯. Ø¯Ø± Ù…Ø±Ø­Ù„Ù‡ Ø¨Ø¹Ø¯ Ø¨Ù‡ Ø¯Ø±Ú¯Ø§Ù‡ Ù¾Ø±Ø¯Ø§Ø®Øª Ù…ØªØµÙ„ Ù…ÛŒâ€ŒØ´ÙˆØ¯.`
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
        `Ø¯Ø±Ø®ÙˆØ§Ø³Øª Ø®Ø±ÛŒØ¯ ${tokenCount.toLocaleString('fa-IR')} ØªÙˆÚ©Ù† Ø§Ø¶Ø§ÙÙ‡ Ø¨Ù‡ Ù…Ø¨Ù„Øº ${totalToman.toLocaleString('fa-IR')} ØªÙˆÙ…Ø§Ù† Ø¢Ù…Ø§Ø¯Ù‡ Ø§Ø±Ø³Ø§Ù„ Ø¨Ù‡ Ø¯Ø±Ú¯Ø§Ù‡ Ø§Ø³Øª.`
      );
    } catch {
      setErrorMessage('Ø®Ø·Ø§ÛŒÛŒ Ø¯Ø± Ø«Ø¨Øª Ø¯Ø±Ø®ÙˆØ§Ø³Øª Ø®Ø±ÛŒØ¯ ØªÙˆÚ©Ù† Ø±Ø® Ø¯Ø§Ø¯.');
    } finally {
      setBuyingTokens(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="max-w-6xl mx-auto px-6 py-10 space-y-10">
        {/* Ù‡Ø¯Ø± ØµÙØ­Ù‡ */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900">
              ØªØ¹Ø±ÙÙ‡â€ŒÙ‡Ø§ Ùˆ Ø´Ø§Ø±Ú˜ ØªÙˆÚ©Ù† Ø§Ø¶Ø§ÙÙ‡
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Ù¾Ù„Ù† Ù…Ø§Ù‡Ø§Ù†Ù‡ Ù…Ù†Ø§Ø³Ø¨ ØªÛŒÙ… Ø®ÙˆØ¯ Ø±Ø§ Ø§Ù†ØªØ®Ø§Ø¨ Ú©Ù†ÛŒØ¯ ÛŒØ§ Ø¯Ø± ØµÙˆØ±Øª Ø§ØªÙ…Ø§Ù… Ø³Ù‡Ù…ÛŒÙ‡ ÙˆØ³Ø· Ù…Ø§Ù‡ØŒ ØªÙˆÚ©Ù† Ø§Ø¶Ø§ÙÙ‡ Ø¨Ø®Ø±ÛŒØ¯
            </p>
          </div>

          <button
            type="button"
            onClick={() => router.push('/dashboard')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            <span>Ø¨Ø§Ø²Ú¯Ø´Øª Ø¨Ù‡ Ø¯Ø§Ø´Ø¨ÙˆØ±Ø¯</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>

        {/* Ø¨Ø§Ú©Ø³ ÙˆØ¶Ø¹ÛŒØª Ø³Ù‡Ù…ÛŒÙ‡ Ùˆ ØªÙˆÚ©Ù† Ø³Ø§Ø²Ù…Ø§Ù† */}
        {!loadingQuota && orgQuota && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Gauge className="w-4 h-4 text-indigo-600" />
                <span className="text-sm font-bold text-slate-900">
                  ÙˆØ¶Ø¹ÛŒØª Ø³Ù‡Ù…ÛŒÙ‡ {orgQuota.name ? `Â«${orgQuota.name}Â»` : 'Ø³Ø§Ø²Ù…Ø§Ù†'}
                </span>
              </div>
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-indigo-50 text-indigo-700">
                Ù¾Ù„Ù† ÙØ¹Ù„ÛŒ: {orgQuota.plan_slug || 'starter'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
              <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-200/70">
                <span className="block text-xs text-slate-500">Ø³Ù‡Ù…ÛŒÙ‡ Ù…Ø§Ù‡Ø§Ù†Ù‡ (Ù…ØµØ±Ùâ€ŒØ´Ø¯Ù‡ / Ú©Ù„)</span>
                <span className="text-base font-extrabold text-slate-900 mt-1 block">
                  {orgQuota.used_monthly_invitations.toLocaleString('fa-IR')} Ø§Ø²{' '}
                  {orgQuota.monthly_invitation_quota.toLocaleString('fa-IR')} Ø¯Ø¹ÙˆØª
                </span>
              </div>

              <div className="rounded-xl bg-amber-50/60 p-3.5 border border-amber-200/80">
                <span className="block text-xs text-amber-800 flex items-center gap-1">
                  <Coins className="w-3.5 h-3.5" />
                  <span>Ù…ÙˆØ¬ÙˆØ¯ÛŒ ØªÙˆÚ©Ù† Ø§Ø¶Ø§ÙÙ‡</span>
                </span>
                <span className="text-base font-extrabold text-amber-900 mt-1 block">
                  {orgQuota.extra_tokens_balance.toLocaleString('fa-IR')} ØªÙˆÚ©Ù†
                </span>
              </div>

              <div className="rounded-xl bg-emerald-50/60 p-3.5 border border-emerald-200/80">
                <span className="block text-xs text-emerald-800">Ú©Ù„ Ø¯Ø¹ÙˆØª Ù‚Ø§Ø¨Ù„ Ø§Ø±Ø³Ø§Ù„</span>
                <span className="text-base font-extrabold text-emerald-900 mt-1 block">
                  {totalAvailableInvitations.toLocaleString('fa-IR')} Ø¯Ø¹ÙˆØª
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

        {/* Ú©Ø§Ø±Øªâ€ŒÙ‡Ø§ÛŒ Ù¾Ù„Ù†â€ŒÙ‡Ø§ÛŒ Ù…Ø§Ù‡Ø§Ù†Ù‡ */}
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
                      <span>Ù¾ÛŒØ´Ù†Ù‡Ø§Ø¯ÛŒ</span>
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
                {submittingPlan === plan.id ? 'Ø¯Ø± Ø­Ø§Ù„ Ù¾Ø±Ø¯Ø§Ø²Ø´...' : plan.ctaLabel}
              </button>
            </div>
          ))}
        </div>

        {/* Ø¨Ø®Ø´ Ø®Ø±ÛŒØ¯ ØªÙˆÚ©Ù† Ø§Ø¶Ø§ÙÙ‡ ÙˆØ³Ø· Ù…Ø§Ù‡ */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-3 bg-white rounded-2xl border border-slate-200 p-6">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-indigo-700 bg-indigo-50 px-3 py-1 rounded-full">
              <Building2 className="w-3.5 h-3.5" />
              <span>Ø´Ø§Ø±Ú˜ ÙÙˆØ±ÛŒ Ù…ÛŒØ§Ù†â€ŒØ¯ÙˆØ±Ù‡</span>
            </div>
            <h3 className="text-lg font-extrabold text-slate-900">
              Ø³Ù‡Ù…ÛŒÙ‡ Ù…Ø§Ù‡Ø§Ù†Ù‡â€ŒØªØ§Ù† ØªÙ…Ø§Ù… Ø´Ø¯ØŸ
            </h3>
            <p className="text-sm text-slate-600 leading-7">
              Ø§Ú¯Ø± ÙˆØ³Ø· Ù…Ø§Ù‡ Ù†ÛŒØ§Ø² Ø¨Ù‡ Ø¯Ø¹ÙˆØª Ú©Ø§Ø±Ø¬ÙˆÙ‡Ø§ÛŒ Ø¨ÛŒØ´ØªØ±ÛŒ Ø¯Ø§Ø´ØªÛŒØ¯ØŒ Ø¨Ø¯ÙˆÙ† ØªØºÛŒÛŒØ± Ù¾Ù„Ù† Ù…ÛŒâ€ŒØªÙˆØ§Ù†ÛŒØ¯ Ø¨Ù‡ ØªØ¹Ø¯Ø§Ø¯
              Ø¯Ù„Ø®ÙˆØ§Ù‡ ØªÙˆÚ©Ù† Ø§Ø¶Ø§ÙÙ‡ Ø¨Ø®Ø±ÛŒØ¯. Ù‡Ø²ÛŒÙ†Ù‡ Ù‡Ø± ØªÙˆÚ©Ù† <strong>ÛµÛ°,Û°Û°Û° ØªÙˆÙ…Ø§Ù†</strong> Ø§Ø³Øª Ùˆ Ø¨Ù„Ø§ÙØ§ØµÙ„Ù‡
              Ù¾Ø³ Ø§Ø² Ù¾Ø±Ø¯Ø§Ø®Øª Ø¨Ù‡ Ù…ÙˆØ¬ÙˆØ¯ÛŒ Ø¯Ø¹ÙˆØªâ€ŒÙ‡Ø§ÛŒ Ø³Ø§Ø²Ù…Ø§Ù† Ø§Ø¶Ø§ÙÙ‡ Ù…ÛŒâ€ŒØ´ÙˆØ¯.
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
}
