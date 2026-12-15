'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import * as supabaseModule from '@/lib/supabase';
import { SkillBadgeCard, SkillBadgeData } from '@/components/SkillBadgeCard';

function getSupabaseClient() {
  const mod = supabaseModule as unknown as {
    createClient?: () => ReturnType<typeof import('@supabase/supabase-js').createClient>;
    supabase?: ReturnType<typeof import('@supabase/supabase-js').createClient>;
    default?:
      | (() => ReturnType<typeof import('@supabase/supabase-js').createClient>)
      | ReturnType<typeof import('@supabase/supabase-js').createClient>;
  };

  if (typeof mod.createClient === 'function') {
    return mod.createClient();
  }
  if (mod.supabase) {
    return mod.supabase;
  }
  if (typeof mod.default === 'function') {
    return mod.default();
  }
  if (mod.default) {
    return mod.default;
  }

  throw new Error('Supabase client not found in @/lib/supabase');
}

function BadgeDetailContent() {
  const params = useParams<{ attemptId: string }>();
  const router = useRouter();
  const attemptId = params?.attemptId;

  const supabase = useMemo(() => getSupabaseClient(), []);

  const [badge, setBadge] = useState<SkillBadgeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadBadge() {
      if (!attemptId) {
        setErrorMsg('شناسه گواهی معتبر نیست.');
        setLoading(false);
        return;
      }

      setLoading(true);
      setErrorMsg(null);

      const { data: attemptRow, error: attemptError } = await supabase
        .from('attempts')
        .select('*')
        .eq('id', attemptId)
        .maybeSingle();

      if (!active) return;

      if (attemptError || !attemptRow) {
        setErrorMsg('اطلاعات این گواهی پیدا نشد.');
        setLoading(false);
        return;
      }

      const record = attemptRow as Record<string, unknown>;
      const ownerId = String(record.candidate_id ?? record.user_id ?? '').trim();
      const scenarioId = String(record.scenario_id ?? '').trim();
      const rawScore = record.total_score;
      const numericScore =
        typeof rawScore === 'number'
          ? rawScore
          : rawScore !== null && rawScore !== undefined && rawScore !== ''
            ? Number(rawScore)
            : null;

      let candidateName = 'کاربر پلتفرم';
      if (ownerId) {
        const { data: profileRow } = await supabase
          .from('profiles')
          .select('ful_name')
          .eq('id', ownerId)
          .maybeSingle();

        const profRecord = profileRow as Record<string, unknown> | null;
        if (profRecord?.ful_name && String(profRecord.ful_name).trim()) {
          candidateName = String(profRecord.ful_name).trim();
        }
      }

      let challengeTitle = 'چالش مهارتی';
      let organizationName: string | null = null;

      if (scenarioId) {
        const { data: scenarioRow } = await supabase
          .from('scenarios')
          .select('title, organizations(name)')
          .eq('id', scenarioId)
          .maybeSingle();

        const scenRecord = scenarioRow as Record<string, unknown> | null;
        if (scenRecord?.title) {
          challengeTitle = String(scenRecord.title);
        }

        const orgField = scenRecord?.organizations;
        if (Array.isArray(orgField) && orgField[0] && typeof orgField[0] === 'object') {
          organizationName = String((orgField[0] as { name?: string }).name || '') || null;
        } else if (orgField && typeof orgField === 'object') {
          organizationName = String((orgField as { name?: string }).name || '') || null;
        }
      }

      if (!active) return;

      const completedDate =
        (record.completed_at as string | undefined) ||
        (record.submitted_at as string | undefined) ||
        (record.created_at as string | undefined) ||
        null;

      setBadge({
        attemptId: String(record.id ?? attemptId),
        candidateName,
        challengeTitle,
        organizationName,
        totalScore: numericScore !== null && !Number.isNaN(numericScore) ? numericScore : null,
        completedAt: completedDate,
        status: String(record.status ?? 'completed'),
      });
      setLoading(false);
    }

    loadBadge();

    return () => {
      active = false;
    };
  }, [attemptId, supabase]);

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4" dir="rtl">
      <div className="max-w-2xl mx-auto mb-5 print:hidden">
        <button
          type="button"
          onClick={() => router.push('/challenges')}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 hover:text-slate-900 transition"
        >
          <ArrowRight className="w-4 h-4" />
          <span>بازگشت به لیست چالش‌ها</span>
        </button>
      </div>

      {loading ? (
        <div className="max-w-2xl mx-auto bg-white rounded-3xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          در حال بارگذاری گواهی مهارت...
        </div>
      ) : errorMsg || !badge ? (
        <div className="max-w-2xl mx-auto bg-white rounded-3xl border border-rose-200 p-8 text-center text-sm text-rose-600">
          {errorMsg || 'گواهی یافت نشد.'}
        </div>
      ) : (
        <SkillBadgeCard badge={badge} />
      )}
    </div>
  );
}

export default function BadgeDetailPage() {
  return (
    <Suspense
      fallback={
        <div
          className="min-h-screen bg-slate-50 py-8 px-4 flex items-center justify-center text-sm text-slate-500"
          dir="rtl"
        >
          در حال بارگذاری گواهی مهارت...
        </div>
      }
    >
      <BadgeDetailContent />
    </Suspense>
  );
}