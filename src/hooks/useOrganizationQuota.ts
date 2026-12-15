'use client';

import { useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase';

export type PlanTier = 'free' | 'starter' | 'pro' | 'enterprise';

export interface OrganizationQuota {
  organizationId: string | null;
  organizationName: string | null;
  planTier: PlanTier;
  monthlyLimit: number;
  extraTokensBalance: number;
  usedThisMonth: number;
  remaining: number;
  isQuotaExceeded: boolean;
  loading: boolean;
  refreshQuota: () => Promise<void>;
}

const PLAN_LABELS: Record<PlanTier, string> = {
  free: 'رایگان (Free)',
  starter: 'استارتاپ (Starter)',
  pro: 'حرفه‌ای (Pro)',
  enterprise: 'سازمانی (Enterprise)',
};

export function getPlanLabel(tier: PlanTier): string {
  return PLAN_LABELS[tier] || 'رایگان (Free)';
}

export function useOrganizationQuota(organizationId: string | null): OrganizationQuota {
  const supabase = useMemo(() => createClient(), []);

  const [organizationName, setOrganizationName] = useState<string | null>(null);
  const [planTier, setPlanTier] = useState<PlanTier>('free');
  const [monthlyLimit, setMonthlyLimit] = useState<number>(10);
  const [extraTokensBalance, setExtraTokensBalance] = useState<number>(0);
  const [usedThisMonth, setUsedThisMonth] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);

  const loadQuota = useMemo(() => {
    return async () => {
      if (!organizationId) {
        setOrganizationName(null);
        setPlanTier('free');
        setMonthlyLimit(10);
        setExtraTokensBalance(0);
        setUsedThisMonth(0);
        setLoading(false);
        return;
      }

      setLoading(true);

      const [{ data: orgData }, { data: usageCount }] = await Promise.all([
        supabase
          .from('organizations')
          .select('name, plan_tier, monthly_assessment_limit, extra_tokens_balance')
          .eq('id', organizationId)
          .maybeSingle(),
        supabase.rpc('get_org_monthly_usage', { target_org_id: organizationId }),
      ]);

      if (orgData) {
        setOrganizationName(orgData.name || null);
        setPlanTier((orgData.plan_tier as PlanTier) || 'free');

        const parsedLimit =
          orgData.monthly_assessment_limit !== null &&
          orgData.monthly_assessment_limit !== undefined &&
          !Number.isNaN(Number(orgData.monthly_assessment_limit))
            ? Number(orgData.monthly_assessment_limit)
            : 10;

        const parsedExtra =
          orgData.extra_tokens_balance !== null &&
          orgData.extra_tokens_balance !== undefined &&
          !Number.isNaN(Number(orgData.extra_tokens_balance))
            ? Math.max(0, Number(orgData.extra_tokens_balance))
            : 0;

        setMonthlyLimit(Math.max(0, parsedLimit));
        setExtraTokensBalance(parsedExtra);
      }

      const parsedUsed =
        usageCount !== null && usageCount !== undefined && !Number.isNaN(Number(usageCount))
          ? Math.max(0, Number(usageCount))
          : 0;

      setUsedThisMonth(parsedUsed);
      setLoading(false);
    };
  }, [organizationId, supabase]);

  useEffect(() => {
    let active = true;
    loadQuota().then(() => {
      if (!active) return;
    });
    return () => {
      active = false;
    };
  }, [loadQuota]);

  const monthlyRemaining = Math.max(0, monthlyLimit - usedThisMonth);
  const remaining = monthlyRemaining + extraTokensBalance;
  const isQuotaExceeded = Boolean(organizationId) && remaining <= 0;

  return {
    organizationId,
    organizationName,
    planTier,
    monthlyLimit,
    extraTokensBalance,
    usedThisMonth,
    remaining,
    isQuotaExceeded,
    loading,
    refreshQuota: loadQuota,
  };
}