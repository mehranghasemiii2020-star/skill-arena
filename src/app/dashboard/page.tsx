<<<<<<< HEAD
'use client';

import { useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Award,
  Building2,
  ClipboardList,
  Clock,
  Plus,
  Trophy,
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
  const { userEmail, organizationId, isReviewer, loading: roleLoading } = useUserRole();

  const [organization, setOrganization] = useState<OrganizationInfo | null>(null);
  const [attempts, setAttempts] = useState<AttemptItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!organizationId) {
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
  }, [organizationId, supabase]);

  useEffect(() => {
    if (roleLoading) return;

    if (!isReviewer) {
      router.replace('/challenges');
      return;
    }

    let active = true;

    async function loadAttempts() {
      setLoading(true);
      setErrorMsg(null);

      const { data, error } = await supabase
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
  }, [isReviewer, roleLoading, supabase, router]);

  if (roleLoading || !isReviewer) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-600 text-sm">
        در حال بارگذاری داشبورد...
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">داشبورد ارزیابی و داوری</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            مدیریت پاسخ‌های ارسال‌شده، بررسی وضعیت ارزیابی و دسترسی به چالش‌ها
          </p>
        </div>

        {organization?.name && (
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
      </div>

      <div className="flex flex-wrap items-center gap-3">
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

      <section className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <ClipboardList className="w-5 h-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900">پاسخ‌های ارسال‌شده کارجوها</h2>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-semibold">
              حساب شرکت / داور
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
            هنوز هیچ پاسخی توسط کارجوها ارسال نشده است.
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

                  <button
                    type="button"
                    onClick={() => router.push(`/review/${att.id}`)}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold transition cursor-pointer"
                  >
                    ورود به پنل داوری
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
=======
'use client';

import { useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Award,
  Building2,
  ClipboardList,
  Clock,
  Plus,
  Trophy,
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
  const { userEmail, organizationId, isReviewer, loading: roleLoading } = useUserRole();

  const [organization, setOrganization] = useState<OrganizationInfo | null>(null);
  const [attempts, setAttempts] = useState<AttemptItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!organizationId) {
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
  }, [organizationId, supabase]);

  useEffect(() => {
    if (roleLoading) return;

    if (!isReviewer) {
      router.replace('/challenges');
      return;
    }

    let active = true;

    async function loadAttempts() {
      setLoading(true);
      setErrorMsg(null);

      const { data, error } = await supabase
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
  }, [isReviewer, roleLoading, supabase, router]);

  if (roleLoading || !isReviewer) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-600 text-sm">
        در حال بارگذاری داشبورد...
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">داشبورد ارزیابی و داوری</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            مدیریت پاسخ‌های ارسال‌شده، بررسی وضعیت ارزیابی و دسترسی به چالش‌ها
          </p>
        </div>

        {organization?.name && (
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
      </div>

      <div className="flex flex-wrap items-center gap-3">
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

      <section className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <ClipboardList className="w-5 h-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900">پاسخ‌های ارسال‌شده کارجوها</h2>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-semibold">
              حساب شرکت / داور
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
            هنوز هیچ پاسخی توسط کارجوها ارسال نشده است.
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

                  <button
                    type="button"
                    onClick={() => router.push(`/review/${att.id}`)}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold transition cursor-pointer"
                  >
                    ورود به پنل داوری
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
>>>>>>> 485f749d0654fce5897d5af2782a18867abc169a
}