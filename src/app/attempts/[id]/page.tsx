'use client';

import Link from 'next/link';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import { createClient } from '@/lib/supabase';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  FileText,
  MessageSquareQuote,
} from 'lucide-react';

export const dynamic = 'force-dynamic';

interface AttemptDetail {
  id: string;
  scenario_id: string;
  candidate_id: string;
  status: string;
  submitted_at: string | null;
  total_score: number | null;
  answer_text: string | null;
  scenarios: {
    title: string;
    category: string | null;
    description: string | null;
  } | null;
}

interface EvaluationRecord {
  id: string;
  feedback: string | null;
  total_score: number | null;
  created_at: string | null;
}

function AttemptDetailsContent() {
  const params = useParams<{ id: string }>();
  const attemptId = params?.id ?? '';
  const supabase = useMemo(() => createClient(), []);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [attempt, setAttempt] = useState<AttemptDetail | null>(null);
  const [evaluations, setEvaluations] = useState<EvaluationRecord[]>([]);

  useEffect(() => {
    if (!attemptId) return;

    let active = true;

    async function loadDetails() {
      setLoading(true);
      setErrorMsg(null);

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!active) return;

      if (!user) {
        setErrorMsg('برای مشاهده جزئیات ارزیابی ابتدا وارد حساب کاربری خود شوید.');
        setLoading(false);
        return;
      }

      const { data: attemptData, error: attemptError } = await supabase
        .from('attempts')
        .select('*')
        .eq('id', attemptId)
        .maybeSingle();

      if (!active) return;

      if (attemptError || !attemptData) {
        setErrorMsg(attemptError?.message || 'تلاش مورد نظر یافت نشد.');
        setLoading(false);
        return;
      }

      const raw = attemptData as Record<string, unknown>;
      const candidateId = String(raw.candidate_id ?? '');

      if (candidateId && candidateId !== user.id) {
        setErrorMsg('شما اجازه دسترسی به جزئیات این تلاش را ندارید.');
        setLoading(false);
        return;
      }

      let scenarioObj: {
        title: string;
        category: string | null;
        description: string | null;
      } | null = null;

      const scenarioId = raw.scenario_id ? String(raw.scenario_id) : '';
      if (scenarioId) {
        const { data: scenarioData } = await supabase
          .from('scenarios')
          .select('*')
          .eq('id', scenarioId)
          .maybeSingle();

        if (scenarioData && active) {
          const s = scenarioData as Record<string, unknown>;
          scenarioObj = {
            title: String(s.title ?? 'چالش بدون عنوان'),
            category: s.category ? String(s.category) : null,
            description: s.description ? String(s.description) : null,
          };
        }
      }

      const answerCandidate =
        raw.answer_text ?? raw.submission_text ?? raw.response_text ?? raw.answer ?? null;

      const parsedAttempt: AttemptDetail = {
        id: String(raw.id),
        scenario_id: scenarioId,
        candidate_id: candidateId,
        status: String(raw.status ?? 'submitted'),
        submitted_at: raw.submitted_at ? String(raw.submitted_at) : null,
        total_score:
          raw.total_score === null || raw.total_score === undefined
            ? null
            : Number(raw.total_score),
        answer_text:
          typeof answerCandidate === 'string' && answerCandidate.trim()
            ? answerCandidate
            : null,
        scenarios: scenarioObj,
      };

      const { data: evalData } = await supabase
        .from('evaluations')
        .select('*')
        .eq('attempt_id', attemptId);

      if (!active) return;

      const parsedEvals: EvaluationRecord[] = ((evalData as unknown[]) || []).map((item) => {
        const e = item as Record<string, unknown>;
        const fb = e.feedback ?? e.comment ?? e.notes ?? e.summary ?? null;
        const score =
          e.total_score !== undefined && e.total_score !== null
            ? Number(e.total_score)
            : e.score !== undefined && e.score !== null
              ? Number(e.score)
              : null;

        return {
          id: String(e.id ?? crypto.randomUUID()),
          feedback: typeof fb === 'string' && fb.trim() ? fb : null,
          total_score: Number.isNaN(score as number) ? null : score,
          created_at: e.created_at ? String(e.created_at) : null,
        };
      });

      setAttempt(parsedAttempt);
      setEvaluations(parsedEvals);
      setLoading(false);
    }

    loadDetails();

    return () => {
      active = false;
    };
  }, [attemptId, supabase]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-600 text-sm">
        در حال بارگذاری جزئیات ارزیابی...
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">جزئیات نتیجه ارزیابی</h1>
          <p className="text-sm text-slate-500 mt-1.5">
            مشاهده وضعیت بررسی، نمره ثبت‌شده و بازخورد چالش ارسال‌شده
          </p>
        </div>

        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 transition cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          <span>بازگشت به داشبورد</span>
        </Link>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-50 text-rose-700 border border-rose-200 text-sm">
          {errorMsg}
        </div>
      )}

      {!errorMsg && attempt && (
        <>
          <section className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold text-slate-900">
                    {attempt.scenarios?.title || 'چالش بدون عنوان'}
                  </h2>
                  {attempt.scenarios?.category && (
                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
                      {attempt.scenarios.category}
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-500 flex flex-wrap items-center gap-4">
                  <span>شناسه تلاش: {attempt.id.slice(0, 8)}...</span>
                  {attempt.submitted_at && (
                    <span>
                      تاریخ ارسال:{' '}
                      {new Date(attempt.submitted_at).toLocaleDateString('fa-IR')}
                    </span>
                  )}
                </div>
              </div>

              {attempt.status === 'evaluated' ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>ارزیابی‌شده</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                  <Clock className="w-4 h-4" />
                  <span>در انتظار داوری</span>
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-100 flex items-center justify-between">
                <div className="flex items-center gap-2.5 text-indigo-900">
                  <Award className="w-5 h-5 text-indigo-600" />
                  <span className="text-sm font-semibold">نمره کل ثبت‌شده</span>
                </div>
                <span className="text-lg font-extrabold text-indigo-700">
                  {attempt.total_score !== null ? attempt.total_score : '—'}
                </span>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-700">وضعیت فعلی</span>
                <span className="text-sm font-bold text-slate-900">
                  {attempt.status === 'evaluated' ? 'نهایی شده' : 'در انتظار بررسی داور'}
                </span>
              </div>
            </div>

            {attempt.scenarios?.description && (
              <div className="pt-2 space-y-1.5">
                <h3 className="text-sm font-bold text-slate-800">شرح چالش</h3>
                <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                  {attempt.scenarios.description}
                </p>
              </div>
            )}
          </section>

          <section className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3">
            <div className="flex items-center gap-2 text-slate-900 font-bold text-base">
              <MessageSquareQuote className="w-5 h-5 text-indigo-600" />
              <h2>بازخورد و نظر داور</h2>
            </div>

            {evaluations.some((item) => item.feedback) ? (
              <div className="space-y-3">
                {evaluations
                  .filter((item) => item.feedback)
                  .map((item) => (
                    <div
                      key={item.id}
                      className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-700 leading-relaxed whitespace-pre-line"
                    >
                      {item.feedback}
                    </div>
                  ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">
                توضیح متنی یا بازخورد جداگانه‌ای برای این ارزیابی ثبت نشده است.
              </p>
            )}
          </section>

          {attempt.answer_text && (
            <section className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-center gap-2 text-slate-900 font-bold text-base">
                <FileText className="w-5 h-5 text-indigo-600" />
                <h2>پاسخ ارسالی شما</h2>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {attempt.answer_text}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}

export default function AttemptDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-slate-600 text-sm">
          در حال بارگذاری جزئیات ارزیابی...
        </div>
      }
    >
      <AttemptDetailsContent />
    </Suspense>
  );
}