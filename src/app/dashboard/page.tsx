'use client';

import { useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Award,
  BarChart3,
  Building2,
  ClipboardList,
  Clock,
  Eye,
  Plus,
  Trophy,
  User,
} from 'lucide-react';
import { useUserRole } from '@/hooks/useUserRole';
import { LogoutButton } from '@/components/LogoutButton';

interface AttemptItem {
  id: string;
  scenario_id: string;
  candidate_id: string;
  status: string;
  submitted_at: string | null;
  total_score: number | null;
  scenarios: {
    title: string;
    category: string;
  } | null;
}

interface OrganizationInfo {
  name: string;
  logo_url: string | null;
}

export default function DashboardPage() {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();
  const { userId, userEmail, organizationId, isReviewer, loading: roleLoading } = useUserRole();

  const [fullName, setFullName] = useState<string>('');
  const [organization, setOrganization] = useState<OrganizationInfo | null>(null);
  const [attempts, setAttempts] = useState<AttemptItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) {
      setFullName('');
      return;
    }

    let active = true;

    async function loadUserName() {
      const { data: userRow } = await supabase
        .from('users')
        .select('full_name')
        .eq('id', userId)
        .maybeSingle();

      if (!active) return;

      const resolvedName =
        typeof userRow?.full_name === 'string' && userRow.full_name.trim()
          ? userRow.full_name.trim()
          : '';

      setFullName(resolvedName);
    }

    loadUserName();

    return () => {
      active = false;
    };
  }, [userId, supabase]);

  useEffect(() => {
    if (!organizationId || !isReviewer) {
      setOrganization(null);
      return;
    }

    let active = true;

    async function loadOrganization() {
      const { data } = await supabase
        .from('organizations')
        .select('name, logo_url')
        .eq('id', organizationId)
        .maybeSingle();

      if (!active || !data) return;
      setOrganization({
        name: String(data.name || ''),
        logo_url: (data.logo_url as string | null) || null,
      });
    }

    loadOrganization();

    return () => {
      active = false;
    };
  }, [organizationId, isReviewer, supabase]);

  useEffect(() => {
    if (roleLoading) return;

    if (!isReviewer && !userId) {
      setAttempts([]);
      setErrorMsg(null);
      setLoading(false);
      return;
    }

    let active = true;

    async function loadAttempts() {
      setLoading(true);
      setErrorMsg(null);

      let query = supabase
        .from('attempts')
        .select(
          `
          id,
          scenario_id,
          candidate_id,
          status,
          submitted_at,
          total_score,
          scenarios (
            title,
            category
          )
        `
        )
        .in('status', ['submitted', 'evaluated'])
        .order('submitted_at', { ascending: false });

      if (!isReviewer && userId) {
        query = query.eq('candidate_id', userId);
      }

      const { data, error } = await query;

      if (!active) return;

      if (error) {
        setErrorMsg('خطا در دریافت لیست پاسخ‌ها: ' + error.message);
        setLoading(false);
        return;
      }

      const normalized = ((data as unknown[]) || []).map((row) => {
        const r = row as Record<string, unknown>;
        const rawScenario = r.scenarios;
        const scenarioObj = Array.isArray(rawScenario)
          ? (rawScenario[0] as { title: string; category: string } | undefined) ?? null
          : (rawScenario as { title: string; category: string } | null);

        return {
          id: String(r.id),
          scenario_id: String(r.scenario_id),
          candidate_id: String(r.candidate_id),
          status: String(r.status),
          submitted_at: (r.submitted_at as string | null) ?? null,
          total_score:
            r.total_score === null || r.total_score === undefined
              ? null
              : Number(r.total_score),
          scenarios: scenarioObj,
        };
      });

      setAttempts(normalized);
      setLoading(false);
    }

    loadAttempts();

    return () => {
      active = false;
    };
  }, [isReviewer, roleLoading, userId, supabase]);

  const stats = useMemo(() => {
    const total = attempts.length;
    const evaluatedList = attempts.filter((item) => item.status === 'evaluated');
    const evaluatedCount = evaluatedList.length;
    const pendingCount = attempts.filter((item) => item.status !== 'evaluated').length;

    const scoredItems = evaluatedList.filter(
      (item) => item.total_score !== null && !Number.isNaN(item.total_score)
    );
    const avgScore =
      scoredItems.length > 0
        ? Number(
            (
              scoredItems.reduce((sum, item) => sum + (item.total_score ?? 0), 0) /
              scoredItems.length
            ).toFixed(1)
          )
        : null;

    return {
      total,
      evaluatedCount,
      pendingCount,
      avgScore,
    };
  }, [attempts]);

  if (roleLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-600 text-sm">
        در حال بارگذاری داشبورد...
      </div>
    );
  }

  const displayUserName = fullName || userEmail || 'کاربر';

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {isReviewer ? 'داشبورد ارزیابی و داوری' : 'داشبورد کارجو و نتایج ارزیابی'}
          </h1>
          <p className="text-sm text-slate-500 mt-2 leading-relaxed">
            {isReviewer
              ? 'مدیریت پاسخ‌های ارسال‌شده، بررسی وضعیت ارزیابی و دسترسی به چالش‌ها'
              : 'مشاهده وضعیت چالش‌های ارسال‌شده، نمرات و نتایج ارزیابی شما'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isReviewer && organization?.name && (
            <div className="flex items-center gap-3 bg-white px-4 py-2.5 rounded-2xl border border-slate-200 shadow-2xs">
              <span className="text-xl sm:text-2xl font-extrabold text-indigo-700">
                {organization.name}
              </span>
              {organization.logo_url ? (
                <img
                  src={organization.logo_url}
                  alt={organization.name}
                  className="w-11 h-11 rounded-xl object-contain bg-slate-50 border border-slate-200 p-1 shrink-0"
                />
              ) : (
                <div className="w-11 h-11 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 font-extrabold flex items-center justify-center text-base shrink-0">
                  {organization.name.slice(0, 1)}
                </div>
              )}
            </div>
          )}

          <div className="flex items-center gap-2.5 bg-white px-4 py-2.5 rounded-2xl border border-slate-200 shadow-2xs">
            <div className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 flex items-center justify-center shrink-0">
              <User className="w-4 h-4" />
            </div>
            <div className="text-right">
              <div className="text-sm font-bold text-slate-900">{displayUserName}</div>
              <div className="text-[11px] text-slate-500">
                {isReviewer ? 'حساب شرکت / داور' : 'حساب کارجو'}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {isReviewer && (
          <>
            <button
              type="button"
              onClick={() => router.push('/organization')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 transition cursor-pointer"
            >
              <Building2 className="w-4 h-4 text-indigo-600" />
              <span>سازمان و پلن‌ها</span>
            </button>

            <button
              type="button"
              onClick={() => router.push('/leaderboard')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 transition cursor-pointer"
            >
              <Trophy className="w-4 h-4 text-amber-600" />
              <span>مقایسه کارجوها</span>
            </button>

            <button
              type="button"
              onClick={() => router.push('/challenges/new')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>ساخت چالش جدید</span>
            </button>
          </>
        )}

        <button
          type="button"
          onClick={() => router.push('/challenges')}
          className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <span>مشاهده چالش‌ها</span>
          <ArrowLeft className="w-4 h-4" />
        </button>

        <LogoutButton />
      </div>

      {!errorMsg && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-500 font-medium">
                {isReviewer ? 'کل پاسخ‌ها' : 'چالش‌های ارسال‌شده'}
              </p>
              <p className="text-xl font-extrabold text-slate-900 mt-1">
                {loading ? '—' : stats.total}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
              <ClipboardList className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-500 font-medium">ارزیابی‌شده</p>
              <p className="text-xl font-extrabold text-emerald-700 mt-1">
                {loading ? '—' : stats.evaluatedCount}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-500 font-medium">در انتظار داوری</p>
              <p className="text-xl font-extrabold text-amber-700 mt-1">
                {loading ? '—' : stats.pendingCount}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-500 font-medium">میانگین نمرات</p>
              <p className="text-xl font-extrabold text-indigo-700 mt-1">
                {loading ? '—' : stats.avgScore !== null ? stats.avgScore : '—'}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <BarChart3 className="w-5 h-5" />
            </div>
          </div>
        </div>
      )}

      <section className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <ClipboardList className="w-5 h-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900">
              {isReviewer ? 'پاسخ‌های ارسال‌شده کارجوها' : 'چالش‌ها و پاسخ‌های من'}
            </h2>
            <span
              className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                isReviewer
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'bg-emerald-50 text-emerald-700'
              }`}
            >
              {isReviewer ? 'حساب شرکت / داور' : 'حساب کارجو'}
            </span>
          </div>

          <div className="text-xs text-slate-500">
            {userEmail && <span>حساب فعال: {userEmail} · </span>}
            <span>{attempts.length} مورد</span>
          </div>
        </div>

        {loading && (
          <div className="py-8 text-center text-sm text-slate-500">
            در حال دریافت لیست پاسخ‌ها...
          </div>
        )}

        {errorMsg && (
          <div className="p-4 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-sm">
            {errorMsg}
          </div>
        )}

        {!loading && !errorMsg && attempts.length === 0 && (
          <div className="py-8 text-center text-sm text-slate-500">
            {isReviewer
              ? 'هنوز هیچ پاسخی توسط کارجوها ارسال نشده است.'
              : 'هنوز هیچ چالشی توسط شما ارسال نشده است.'}
          </div>
        )}

        {!loading && !errorMsg && attempts.length > 0 && (
          <div className="divide-y divide-slate-100">
            {attempts.map((att) => {
              const isEvaluated = att.status === 'evaluated';
              return (
                <div
                  key={att.id}
                  className="py-4 flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-slate-900 text-sm sm:text-base">
                        {att.scenarios?.title || 'چالش بدون عنوان'}
                      </span>
                      {att.scenarios?.category && (
                        <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
                          {att.scenarios.category}
                        </span>
                      )}
                      {isEvaluated ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <Award className="w-3.5 h-3.5" />
                          <span>ارزیابی‌شده</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                          <Clock className="w-3.5 h-3.5" />
                          <span>در انتظار داوری</span>
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-slate-500 flex flex-wrap items-center gap-3">
                      <span>شناسه تلاش: {att.id.slice(0, 8)}...</span>
                      {isEvaluated && att.total_score !== null && (
                        <span className="font-semibold text-indigo-700">
                          نمره ثبت‌شده: {att.total_score}
                        </span>
                      )}
                    </div>
                  </div>

                  {isReviewer ? (
                    <button
                      type="button"
                      onClick={() => router.push(`/review/${att.id}`)}
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold transition cursor-pointer"
                    >
                      ورود به پنل داوری
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!isEvaluated}
                      onClick={() => router.push(`/attempts/${att.id}`)}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition ${
                        isEvaluated
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
                          : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                      }`}
                    >
                      <Eye className="w-4 h-4" />
                      <span>{isEvaluated ? 'مشاهده جزئیات' : 'در انتظار ثبت نتیجه'}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}