<<<<<<< HEAD
'use client';

import { useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import { ArrowRight, Download, Trophy } from 'lucide-react';
import { useUserRole } from '@/hooks/useUserRole';
import { LogoutButton } from '@/components/LogoutButton';

interface ScenarioItem {
  id: string;
  title: string;
  category: string;
}

interface CriterionItem {
  id: string;
  title: string;
  max_score: number;
}

interface EvaluationScoreRow {
  criterion_id: string;
  score: number;
}

interface EvaluationRow {
  id?: string;
  evaluation_scores?: EvaluationScoreRow[];
}

interface RankedAttempt {
  id: string;
  candidate_id: string;
  status: string;
  submitted_at: string | null;
  total_score: number;
  scoresByCriterion: Record<string, number>;
}

export default function LeaderboardPage() {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();
  const { isReviewer, loading: roleLoading } = useUserRole();

  const [scenarios, setScenarios] = useState<ScenarioItem[]>([]);
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>('');
  const [criteria, setCriteria] = useState<CriterionItem[]>([]);
  const [attempts, setAttempts] = useState<RankedAttempt[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!roleLoading && !isReviewer) {
      router.replace('/challenges');
    }
  }, [isReviewer, roleLoading, router]);

  useEffect(() => {
    if (roleLoading || !isReviewer) return;

    let active = true;

    async function loadScenarios() {
      const { data, error } = await supabase
        .from('scenarios')
        .select('id, title, category')
        .order('created_at', { ascending: false });

      if (!active) return;

      if (error) {
        setErrorMsg('خطا در دریافت چالش‌ها: ' + error.message);
        setLoading(false);
        return;
      }

      const list = (data as ScenarioItem[]) || [];
      setScenarios(list);
      if (list.length > 0) {
        setSelectedScenarioId((prev) => prev || list[0].id);
      } else {
        setLoading(false);
      }
    }

    loadScenarios();

    return () => {
      active = false;
    };
  }, [isReviewer, roleLoading, supabase]);

  useEffect(() => {
    if (!selectedScenarioId || roleLoading || !isReviewer) return;

    let active = true;

    async function loadLeaderboardData() {
      setLoading(true);
      setErrorMsg(null);

      const [{ data: critData, error: critErr }, { data: attData, error: attErr }] =
        await Promise.all([
          supabase
            .from('rubric_criteria')
            .select('id, title, max_score')
            .eq('scenario_id', selectedScenarioId),
          supabase
            .from('attempts')
            .select(
              `
              id,
              candidate_id,
              status,
              submitted_at,
              total_score,
              evaluations (
                id,
                evaluation_scores (
                  criterion_id,
                  score
                )
              )
            `
            )
            .eq('scenario_id', selectedScenarioId)
            .eq('status', 'evaluated')
            .order('total_score', { ascending: false }),
        ]);

      if (!active) return;

      if (critErr || attErr) {
        setErrorMsg(
          'خطا در دریافت اطلاعات مقایسه: ' + (critErr?.message || attErr?.message || '')
        );
        setLoading(false);
        return;
      }

      setCriteria((critData as CriterionItem[]) || []);

      const normalized: RankedAttempt[] = ((attData as unknown[]) || []).map((row) => {
        const r = row as Record<string, unknown>;
        const rawEvals = r.evaluations;
        const evalList = Array.isArray(rawEvals)
          ? (rawEvals as EvaluationRow[])
          : rawEvals
            ? [rawEvals as EvaluationRow]
            : [];

        const firstEval = evalList[0];
        const scoresMap: Record<string, number> = {};
        if (firstEval?.evaluation_scores) {
          for (const sc of firstEval.evaluation_scores) {
            scoresMap[sc.criterion_id] = Number(sc.score);
          }
        }

        return {
          id: String(r.id),
          candidate_id: String(r.candidate_id),
          status: String(r.status),
          submitted_at: (r.submitted_at as string | null) ?? null,
          total_score: Number(r.total_score ?? 0),
          scoresByCriterion: scoresMap,
        };
      });

      normalized.sort((a, b) => b.total_score - a.total_score);
      setAttempts(normalized);
      setLoading(false);
    }

    loadLeaderboardData();

    return () => {
      active = false;
    };
  }, [isReviewer, roleLoading, selectedScenarioId, supabase]);

  const maxTotalScore = useMemo(
    () => criteria.reduce((sum, c) => sum + Number(c.max_score || 0), 0),
    [criteria]
  );

  const selectedScenarioTitle = useMemo(
    () => scenarios.find((s) => s.id === selectedScenarioId)?.title || 'چالش',
    [scenarios, selectedScenarioId]
  );

  const handleExportCsv = () => {
    if (attempts.length === 0) return;

    const escapeCsv = (val: string | number) => {
      const str = String(val ?? '');
      if (str.includes('"') || str.includes(',') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const headers = [
      'رتبه',
      'شناسه تلاش',
      'شناسه کارجو',
      ...criteria.map((c) => `${c.title} (از ${c.max_score})`),
      `نمره کل (از ${maxTotalScore})`,
    ];

    const rows = attempts.map((att, idx) => [
      idx + 1,
      att.id.slice(0, 8),
      att.candidate_id.slice(0, 8),
      ...criteria.map((c) => att.scoresByCriterion[c.id] ?? 0),
      att.total_score,
    ]);

    const csvContent =
      '\uFEFF' +
      [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `leaderboard-${selectedScenarioId.slice(0, 8)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (roleLoading || !isReviewer) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-600 text-sm">
        در حال بارگذاری...
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => router.push('/dashboard')}
          className="flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          <span>بازگشت به داشبورد</span>
        </button>

        <LogoutButton />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">جدول مقایسه و رتبه‌بندی کارجوها</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              مقایسه نمرات معیارها و خروجی گزارش برای هر چالش
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedScenarioId}
            onChange={(e) => setSelectedScenarioId(e.target.value)}
            className="px-3.5 py-2.5 border border-slate-300 rounded-xl bg-white text-sm font-medium outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {scenarios.map((sc) => (
              <option key={sc.id} value={sc.id}>
                {sc.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={attempts.length === 0}
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold transition disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>خروجی CSV</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-sm">
          {errorMsg}
        </div>
      )}

      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-bold text-slate-900 text-sm sm:text-base">
            نتایج ارزیابی: {selectedScenarioTitle}
          </h2>
          <span className="text-xs text-slate-500">{attempts.length} کارجوی ارزیابی‌شده</span>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            در حال بارگذاری جدول مقایسه...
          </div>
        ) : attempts.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            هنوز هیچ پاسخ ارزیابی‌شده‌ای برای این چالش ثبت نشده است.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 text-xs">
                  <th className="py-3.5 px-4 font-bold">رتبه</th>
                  <th className="py-3.5 px-4 font-bold">شناسه کارجو / تلاش</th>
                  {criteria.map((c) => (
                    <th key={c.id} className="py-3.5 px-4 font-bold">
                      {c.title}{' '}
                      <span className="text-slate-400 font-normal">(از {c.max_score})</span>
                    </th>
                  ))}
                  <th className="py-3.5 px-4 font-bold">
                    نمره کل{' '}
                    {maxTotalScore > 0 && (
                      <span className="text-slate-400 font-normal">(از {maxTotalScore})</span>
                    )}
                  </th>
                  <th className="py-3.5 px-4 font-bold">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {attempts.map((att, index) => (
                  <tr key={att.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3.5 px-4 font-extrabold text-indigo-700">#{index + 1}</td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900 text-xs">
                        کارجو: {att.candidate_id.slice(0, 8)}...
                      </div>
                      <div className="text-[11px] text-slate-400">
                        تلاش: {att.id.slice(0, 8)}...
                      </div>
                    </td>
                    {criteria.map((c) => (
                      <td key={c.id} className="py-3.5 px-4 text-slate-700 font-medium">
                        {att.scoresByCriterion[c.id] ?? 0}
                      </td>
                    ))}
                    <td className="py-3.5 px-4">
                      <span className="inline-flex px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 font-bold text-xs">
                        {att.total_score}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => router.push(`/review/${att.id}`)}
                        className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                      >
                        مشاهده / ویرایش داوری
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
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
import { ArrowRight, Download, Trophy } from 'lucide-react';
import { useUserRole } from '@/hooks/useUserRole';
import { LogoutButton } from '@/components/LogoutButton';

interface ScenarioItem {
  id: string;
  title: string;
  category: string;
}

interface CriterionItem {
  id: string;
  title: string;
  max_score: number;
}

interface EvaluationScoreRow {
  criterion_id: string;
  score: number;
}

interface EvaluationRow {
  id?: string;
  evaluation_scores?: EvaluationScoreRow[];
}

interface RankedAttempt {
  id: string;
  candidate_id: string;
  status: string;
  submitted_at: string | null;
  total_score: number;
  scoresByCriterion: Record<string, number>;
}

export default function LeaderboardPage() {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();
  const { isReviewer, loading: roleLoading } = useUserRole();

  const [scenarios, setScenarios] = useState<ScenarioItem[]>([]);
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>('');
  const [criteria, setCriteria] = useState<CriterionItem[]>([]);
  const [attempts, setAttempts] = useState<RankedAttempt[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!roleLoading && !isReviewer) {
      router.replace('/challenges');
    }
  }, [isReviewer, roleLoading, router]);

  useEffect(() => {
    if (roleLoading || !isReviewer) return;

    let active = true;

    async function loadScenarios() {
      const { data, error } = await supabase
        .from('scenarios')
        .select('id, title, category')
        .order('created_at', { ascending: false });

      if (!active) return;

      if (error) {
        setErrorMsg('خطا در دریافت چالش‌ها: ' + error.message);
        setLoading(false);
        return;
      }

      const list = (data as ScenarioItem[]) || [];
      setScenarios(list);
      if (list.length > 0) {
        setSelectedScenarioId((prev) => prev || list[0].id);
      } else {
        setLoading(false);
      }
    }

    loadScenarios();

    return () => {
      active = false;
    };
  }, [isReviewer, roleLoading, supabase]);

  useEffect(() => {
    if (!selectedScenarioId || roleLoading || !isReviewer) return;

    let active = true;

    async function loadLeaderboardData() {
      setLoading(true);
      setErrorMsg(null);

      const [{ data: critData, error: critErr }, { data: attData, error: attErr }] =
        await Promise.all([
          supabase
            .from('rubric_criteria')
            .select('id, title, max_score')
            .eq('scenario_id', selectedScenarioId),
          supabase
            .from('attempts')
            .select(
              `
              id,
              candidate_id,
              status,
              submitted_at,
              total_score,
              evaluations (
                id,
                evaluation_scores (
                  criterion_id,
                  score
                )
              )
            `
            )
            .eq('scenario_id', selectedScenarioId)
            .eq('status', 'evaluated')
            .order('total_score', { ascending: false }),
        ]);

      if (!active) return;

      if (critErr || attErr) {
        setErrorMsg(
          'خطا در دریافت اطلاعات مقایسه: ' + (critErr?.message || attErr?.message || '')
        );
        setLoading(false);
        return;
      }

      setCriteria((critData as CriterionItem[]) || []);

      const normalized: RankedAttempt[] = ((attData as unknown[]) || []).map((row) => {
        const r = row as Record<string, unknown>;
        const rawEvals = r.evaluations;
        const evalList = Array.isArray(rawEvals)
          ? (rawEvals as EvaluationRow[])
          : rawEvals
            ? [rawEvals as EvaluationRow]
            : [];

        const firstEval = evalList[0];
        const scoresMap: Record<string, number> = {};
        if (firstEval?.evaluation_scores) {
          for (const sc of firstEval.evaluation_scores) {
            scoresMap[sc.criterion_id] = Number(sc.score);
          }
        }

        return {
          id: String(r.id),
          candidate_id: String(r.candidate_id),
          status: String(r.status),
          submitted_at: (r.submitted_at as string | null) ?? null,
          total_score: Number(r.total_score ?? 0),
          scoresByCriterion: scoresMap,
        };
      });

      normalized.sort((a, b) => b.total_score - a.total_score);
      setAttempts(normalized);
      setLoading(false);
    }

    loadLeaderboardData();

    return () => {
      active = false;
    };
  }, [isReviewer, roleLoading, selectedScenarioId, supabase]);

  const maxTotalScore = useMemo(
    () => criteria.reduce((sum, c) => sum + Number(c.max_score || 0), 0),
    [criteria]
  );

  const selectedScenarioTitle = useMemo(
    () => scenarios.find((s) => s.id === selectedScenarioId)?.title || 'چالش',
    [scenarios, selectedScenarioId]
  );

  const handleExportCsv = () => {
    if (attempts.length === 0) return;

    const escapeCsv = (val: string | number) => {
      const str = String(val ?? '');
      if (str.includes('"') || str.includes(',') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const headers = [
      'رتبه',
      'شناسه تلاش',
      'شناسه کارجو',
      ...criteria.map((c) => `${c.title} (از ${c.max_score})`),
      `نمره کل (از ${maxTotalScore})`,
    ];

    const rows = attempts.map((att, idx) => [
      idx + 1,
      att.id.slice(0, 8),
      att.candidate_id.slice(0, 8),
      ...criteria.map((c) => att.scoresByCriterion[c.id] ?? 0),
      att.total_score,
    ]);

    const csvContent =
      '\uFEFF' +
      [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `leaderboard-${selectedScenarioId.slice(0, 8)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (roleLoading || !isReviewer) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-600 text-sm">
        در حال بارگذاری...
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => router.push('/dashboard')}
          className="flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          <span>بازگشت به داشبورد</span>
        </button>

        <LogoutButton />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">جدول مقایسه و رتبه‌بندی کارجوها</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              مقایسه نمرات معیارها و خروجی گزارش برای هر چالش
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedScenarioId}
            onChange={(e) => setSelectedScenarioId(e.target.value)}
            className="px-3.5 py-2.5 border border-slate-300 rounded-xl bg-white text-sm font-medium outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {scenarios.map((sc) => (
              <option key={sc.id} value={sc.id}>
                {sc.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={attempts.length === 0}
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold transition disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>خروجی CSV</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-sm">
          {errorMsg}
        </div>
      )}

      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-bold text-slate-900 text-sm sm:text-base">
            نتایج ارزیابی: {selectedScenarioTitle}
          </h2>
          <span className="text-xs text-slate-500">{attempts.length} کارجوی ارزیابی‌شده</span>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            در حال بارگذاری جدول مقایسه...
          </div>
        ) : attempts.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            هنوز هیچ پاسخ ارزیابی‌شده‌ای برای این چالش ثبت نشده است.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 text-xs">
                  <th className="py-3.5 px-4 font-bold">رتبه</th>
                  <th className="py-3.5 px-4 font-bold">شناسه کارجو / تلاش</th>
                  {criteria.map((c) => (
                    <th key={c.id} className="py-3.5 px-4 font-bold">
                      {c.title}{' '}
                      <span className="text-slate-400 font-normal">(از {c.max_score})</span>
                    </th>
                  ))}
                  <th className="py-3.5 px-4 font-bold">
                    نمره کل{' '}
                    {maxTotalScore > 0 && (
                      <span className="text-slate-400 font-normal">(از {maxTotalScore})</span>
                    )}
                  </th>
                  <th className="py-3.5 px-4 font-bold">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {attempts.map((att, index) => (
                  <tr key={att.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3.5 px-4 font-extrabold text-indigo-700">#{index + 1}</td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900 text-xs">
                        کارجو: {att.candidate_id.slice(0, 8)}...
                      </div>
                      <div className="text-[11px] text-slate-400">
                        تلاش: {att.id.slice(0, 8)}...
                      </div>
                    </td>
                    {criteria.map((c) => (
                      <td key={c.id} className="py-3.5 px-4 text-slate-700 font-medium">
                        {att.scoresByCriterion[c.id] ?? 0}
                      </td>
                    ))}
                    <td className="py-3.5 px-4">
                      <span className="inline-flex px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 font-bold text-xs">
                        {att.total_score}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => router.push(`/review/${att.id}`)}
                        className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                      >
                        مشاهده / ویرایش داوری
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
>>>>>>> 485f749d0654fce5897d5af2782a18867abc169a
}