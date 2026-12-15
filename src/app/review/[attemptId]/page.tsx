'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  EyeOff,
  FileText,
  GraduationCap,
  Link2,
  Send,
  ShieldAlert,
  User,
} from 'lucide-react';
import { PortfolioViewer } from '@/components/PortfolioViewer';

interface RubricCriterion {
  id: string;
  scenario_id: string;
  title: string;
  max_score: number;
  guide_text: string | null;
  sort_order: number | null;
}

interface AttemptRecord {
  id: string;
  scenario_id: string;
  candidate_id: string;
  status: string;
  submission_url: string | null;
  submission_notes: string | null;
  total_score: number | null;
  tab_switch_count?: number | null;
  total_away_seconds?: number | null;
  paste_events_count?: number | null;
  max_pasted_chars?: number | null;
  portfolio_files?: PortfolioFileItem[] | null;
  portfolio_link?: string | null;
  portfolio_note?: string | null;
}

interface PortfolioFileItem {
  name?: string;
  url?: string;
  size?: number;
  [key: string]: unknown;
}

interface CandidateUserRecord {
  id: string;
  full_name: string | null;
  email: string | null;
  birth_date: string | null;
  field_of_study: string | null;
}

interface ScenarioRecord {
  id: string;
  title: string;
  category: string;
  organization_id?: string | null;
}

interface InterviewRequestRecord {
  id: string;
  status?: string | null;
  scheduled_at?: string | null;
  mode?: string | null;
  notes?: string | null;
  created_at?: string | null;
}

function gregorianToJalali(gy: number, gm: number, gd: number) {
  const gDm = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  let gy2 = gm > 2 ? gy + 1 : gy;
  let days =
    355666 +
    365 * gy +
    Math.floor((gy2 + 3) / 4) -
    Math.floor((gy2 + 99) / 100) +
    Math.floor((gy2 + 399) / 400) +
    gd +
    gDm[gm - 1];

  let jy = -1595 + 33 * Math.floor(days / 12053);
  days %= 12053;
  jy += 4 * Math.floor(days / 1461);
  days %= 1461;

  if (days > 365) {
    jy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }

  let jm: number;
  let jd: number;
  if (days < 186) {
    jm = 1 + Math.floor(days / 31);
    jd = 1 + (days % 31);
  } else {
    jm = 7 + Math.floor((days - 186) / 30);
    jd = 1 + ((days - 186) % 30);
  }

  return { jy, jm, jd };
}

function formatJalaliBirthDate(isoDate: string | null | undefined): string {
  if (!isoDate) return 'ثبت نشده';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate.trim());
  if (!match) return isoDate;
  const gy = Number(match[1]);
  const gm = Number(match[2]);
  const gd = Number(match[3]);
  if (!gy || !gm || !gd) return isoDate;
  const { jy, jm, jd } = gregorianToJalali(gy, gm, gd);
  return `${jy}/${String(jm).padStart(2, '0')}/${String(jd).padStart(2, '0')}`;
}

function calculateAgeFromIsoDate(isoDate: string | null | undefined): number | null {
  if (!isoDate) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate.trim());
  if (!match) return null;
  const gy = Number(match[1]);
  const gm = Number(match[2]);
  const gd = Number(match[3]);
  if (!gy || !gm || !gd) return null;

  const today = new Date();
  let age = today.getFullYear() - gy;
  const monthDiff = today.getMonth() + 1 - gm;
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < gd)) {
    age--;
  }
  return age >= 0 ? age : null;
}

function formatAwayDuration(seconds: number): string {
  const safeSec = Math.max(0, Math.round(seconds));
  if (safeSec < 60) return `${safeSec} ثانیه`;
  const mins = Math.floor(safeSec / 60);
  const remSec = safeSec % 60;
  return remSec > 0 ? `${mins} دقیقه و ${remSec} ثانیه` : `${mins} دقیقه`;
}

function ReviewContent() {
  const supabase = useMemo(() => createClient(), []);
  const params = useParams<{ attemptId: string }>();
  const router = useRouter();
  const attemptId = params.attemptId;

  const [reviewerId, setReviewerId] = useState<string | null>(null);
  const [attempt, setAttempt] = useState<AttemptRecord | null>(null);
  const [candidate, setCandidate] = useState<CandidateUserRecord | null>(null);
  const [scenario, setScenario] = useState<ScenarioRecord | null>(null);
  const [criteria, setCriteria] = useState<RubricCriterion[]>([]);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [overallFeedback, setOverallFeedback] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // State مربوط به دعوت به مصاحبه
  const [existingInterview, setExistingInterview] = useState<InterviewRequestRecord | null>(null);
  const [interviewMode, setInterviewMode] = useState<'online' | 'in_person' | 'phone'>('online');
  const [interviewScheduledAt, setInterviewScheduledAt] = useState('');
  const [interviewNotes, setInterviewNotes] = useState('');
  const [sendingInterview, setSendingInterview] = useState(false);
  const [interviewMessage, setInterviewMessage] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!attemptId) return;

    async function loadReviewData() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push('/auth');
        return;
      }
      setReviewerId(user.id);

      const { data: attData, error: attErr } = await supabase
        .from('attempts')
        .select('*')
        .eq('id', attemptId)
        .single();

      if (attErr || !attData) {
        setLoading(false);
        return;
      }

      const currentAttempt = attData as AttemptRecord;
      setAttempt(currentAttempt);

      const [{ data: scData }, { data: rubData }, { data: evalData }, { data: candData }, { data: invData }] =
        await Promise.all([
          supabase
            .from('scenarios')
            .select('id, title, category, organization_id')
            .eq('id', currentAttempt.scenario_id)
            .single(),
          supabase
            .from('rubric_criteria')
            .select('*')
            .eq('scenario_id', currentAttempt.scenario_id)
            .order('sort_order', { ascending: true }),
          supabase
            .from('evaluations')
            .select('*')
            .eq('attempt_id', currentAttempt.id)
            .maybeSingle(),
          supabase
            .from('users')
            .select('id, full_name, email, birth_date, field_of_study')
            .eq('id', currentAttempt.candidate_id)
            .maybeSingle(),
          supabase
            .from('interview_requests')
            .select('*')
            .eq('attempt_id', currentAttempt.id)
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle(),
        ]);

      setScenario((scData as ScenarioRecord) || null);
      setCandidate((candData as CandidateUserRecord) || null);
      const list = (rubData as RubricCriterion[]) || [];
      setCriteria(list);

      if (invData) {
        const typedInv = invData as InterviewRequestRecord;
        setExistingInterview(typedInv);
        if (typedInv.mode === 'in_person' || typedInv.mode === 'phone' || typedInv.mode === 'online') {
          setInterviewMode(typedInv.mode);
        }
        if (typedInv.notes) {
          setInterviewNotes(typedInv.notes);
        }
        if (typedInv.scheduled_at) {
          const dt = new Date(typedInv.scheduled_at);
          if (!Number.isNaN(dt.getTime())) {
            const localIso = new Date(dt.getTime() - dt.getTimezoneOffset() * 60000)
              .toISOString()
              .slice(0, 16);
            setInterviewScheduledAt(localIso);
          }
        }
      }

      const initialScores: Record<string, number> = {};
      for (const item of list) {
        initialScores[item.id] = 0;
      }

      if (evalData) {
        setOverallFeedback(evalData.overall_feedback || '');
        const { data: existingScores } = await supabase
          .from('evaluation_scores')
          .select('criterion_id, score')
          .eq('evaluation_id', evalData.id);

        if (existingScores) {
          for (const row of existingScores) {
            initialScores[row.criterion_id] = Number(row.score) || 0;
          }
        }
      }

      setScores(initialScores);
      setLoading(false);
    }

    loadReviewData();
  }, [attemptId, router, supabase]);

  const totalScore = useMemo(() => {
    return criteria.reduce((sum, c) => sum + (Number(scores[c.id]) || 0), 0);
  }, [criteria, scores]);

  const handleScoreChange = (criterionId: string, maxScore: number, rawValue: string) => {
    const parsed = Number(rawValue);
    const clamped = Number.isNaN(parsed) ? 0 : Math.max(0, Math.min(maxScore, parsed));
    setScores((prev) => ({ ...prev, [criterionId]: clamped }));
  };

  const handleSaveEvaluation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!attempt || !reviewerId) return;

    setSaving(true);
    setMessage(null);

    try {
      const { data: existingEval } = await supabase
        .from('evaluations')
        .select('id')
        .eq('attempt_id', attempt.id)
        .maybeSingle();

      let evaluationId = existingEval?.id;

      if (evaluationId) {
        const { error: updEvalErr } = await supabase
          .from('evaluations')
          .update({
            reviewer_id: reviewerId,
            overall_feedback: overallFeedback.trim(),
            evaluated_at: new Date().toISOString(),
          })
          .eq('id', evaluationId);

        if (updEvalErr) throw updEvalErr;
      } else {
        const { data: insEval, error: insEvalErr } = await supabase
          .from('evaluations')
          .insert({
            attempt_id: attempt.id,
            reviewer_id: reviewerId,
            overall_feedback: overallFeedback.trim(),
          })
          .select('id')
          .single();

        if (insEvalErr) throw insEvalErr;
        evaluationId = insEval.id;
      }

      if (criteria.length > 0 && evaluationId) {
        await supabase.from('evaluation_scores').delete().eq('evaluation_id', evaluationId);

        const scoreRows = criteria.map((c) => ({
          evaluation_id: evaluationId,
          criterion_id: c.id,
          score: Number(scores[c.id]) || 0,
        }));

        const { error: scoreErr } = await supabase.from('evaluation_scores').insert(scoreRows);
        if (scoreErr) throw scoreErr;
      }

      const { data: updatedAttempt, error: attUpdErr } = await supabase
        .from('attempts')
        .update({
          status: 'evaluated',
          total_score: totalScore,
        })
        .eq('id', attempt.id)
        .select('*')
        .single();

      if (attUpdErr) throw attUpdErr;

      setAttempt(updatedAttempt as AttemptRecord);
      setMessage({ type: 'ok', text: 'ارزیابی و نمره‌دهی با موفقیت ثبت شد.' });
    } catch (err: unknown) {
      const supabaseErr = err as { message?: string };
      const msg =
        err instanceof Error
          ? err.message
          : supabaseErr?.message || 'خطای نامشخص در ثبت ارزیابی';
      setMessage({ type: 'err', text: msg });
    } finally {
      setSaving(false);
    }
  };

  const handleSendInterviewRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!attempt || !reviewerId) return;

    setSendingInterview(true);
    setInterviewMessage(null);

    try {
      const scheduledIso = interviewScheduledAt
        ? new Date(interviewScheduledAt).toISOString()
        : null;

      const payload: Record<string, unknown> = {
        attempt_id: attempt.id,
        scenario_id: attempt.scenario_id,
        candidate_id: attempt.candidate_id,
        requested_by: reviewerId,
        status: 'pending',
        mode: interviewMode,
        scheduled_at: scheduledIso,
        notes: interviewNotes.trim() || null,
      };

      if (scenario?.organization_id) {
        payload.organization_id = scenario.organization_id;
      }

      const { data: createdInv, error: invErr } = await supabase
        .from('interview_requests')
        .insert(payload)
        .select('*')
        .single();

      if (invErr) throw invErr;

      setExistingInterview(createdInv as InterviewRequestRecord);
      setInterviewMessage({
        type: 'ok',
        text: 'دعوت به مصاحبه با موفقیت برای کارجو ثبت شد.',
      });
    } catch (err: unknown) {
      const supabaseErr = err as { message?: string };
      const msg =
        err instanceof Error
          ? err.message
          : supabaseErr?.message || 'خطا در ثبت درخواست مصاحبه';
      setInterviewMessage({ type: 'err', text: msg });
    } finally {
      setSendingInterview(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-600">
        در حال بارگذاری اطلاعات ارزیابی...
      </div>
    );
  }

  if (!attempt) {
    return (
      <div className="max-w-3xl mx-auto p-6 text-center text-slate-600">
        تلاش مورد نظر یافت نشد.
      </div>
    );
  }

  const tabSwitchCount = Number(attempt.tab_switch_count) || 0;
  const totalAwaySeconds = Number(attempt.total_away_seconds) || 0;
  const pasteEventsCount = Number(attempt.paste_events_count) || 0;
  const candidateAge = calculateAgeFromIsoDate(candidate?.birth_date);

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <button
        onClick={() => router.push('/dashboard')}
        className="flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900"
      >
        <ArrowRight className="w-4 h-4" />
        <span>بازگشت به داشبورد</span>
      </button>

      <section className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-indigo-50 text-indigo-700">
              {scenario?.category || 'ارزیابی'}
            </span>
            <h1 className="text-xl font-bold text-slate-900 mt-2">
              {scenario?.title || 'بررسی پاسخ چالش'}
            </h1>
          </div>
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-100 text-slate-800">
            وضعیت: {attempt.status}
          </span>
        </div>

        {/* مشخصات کارجو */}
        <div className="p-4 rounded-xl bg-slate-50/90 border border-slate-200 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
            <User className="w-4 h-4 text-indigo-600" />
            <span>مشخصات کارجو</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="bg-white p-3 rounded-lg border border-slate-200/80">
              <span className="text-slate-500 block mb-0.5">نام و نام خانوادگی</span>
              <span className="font-bold text-slate-900">
                {candidate?.full_name?.trim() || 'ثبت نشده'}
              </span>
            </div>
            <div className="bg-white p-3 rounded-lg border border-slate-200/80">
              <span className="text-slate-500 block mb-0.5">رشته تحصیلی</span>
              <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                <GraduationCap className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                <span>{candidate?.field_of_study?.trim() || 'ثبت نشده'}</span>
              </span>
            </div>
            <div className="bg-white p-3 rounded-lg border border-slate-200/80">
              <span className="text-slate-500 block mb-0.5">تاریخ تولد (شمسی)</span>
              <span className="font-semibold text-slate-800">
                {formatJalaliBirthDate(candidate?.birth_date)}
                {candidateAge !== null ? ` (${candidateAge} سال)` : ''}
              </span>
            </div>
            <div className="bg-white p-3 rounded-lg border border-slate-200/80">
              <span className="text-slate-500 block mb-0.5">ایمیل</span>
              <span className="font-medium text-slate-700 break-all">
                {candidate?.email || 'ثبت نشده'}
              </span>
            </div>
          </div>
        </div>

        {/* گزارش سلامت آزمون */}
        <div className="p-4 rounded-xl bg-amber-50/50 border border-amber-200/80 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-950">
              <ShieldAlert className="w-4 h-4 text-amber-600" />
              <span>گزارش سلامت آزمون</span>
            </div>
            <span className="text-[11px] font-medium text-amber-800">
              ثبت‌شده در حین حل چالش
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="bg-white p-3 rounded-lg border border-amber-200/70 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-slate-600">
                <EyeOff className="w-3.5 h-3.5 text-amber-600" />
                <span>خروج از تب</span>
              </span>
              <span className="font-bold text-slate-900">{tabSwitchCount} بار</span>
            </div>

            <div className="bg-white p-3 rounded-lg border border-amber-200/70 flex items-center justify-between">
              <span className="text-slate-600">مجموع زمان دوری</span>
              <span className="font-bold text-slate-900">
                {formatAwayDuration(totalAwaySeconds)}
              </span>
            </div>

            <div className="bg-white p-3 rounded-lg border border-amber-200/70 flex items-center justify-between">
              <span className="text-slate-600">تلاش برای Paste</span>
              <span className="font-bold text-slate-900">{pasteEventsCount} بار</span>
            </div>
          </div>
        </div>

        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <FileText className="w-4 h-4 text-indigo-600" />
            <span>گزارش ارسال‌شده توسط کارجو</span>
          </div>
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 whitespace-pre-line text-sm leading-7 text-slate-700">
            {attempt.submission_notes || 'متن گزارشی ثبت نشده است.'}
          </div>

          {attempt.submission_url && (
            <a
              href={attempt.submission_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 text-sm text-indigo-600 hover:underline"
            >
              <Link2 className="w-4 h-4" />
              <span>مشاهده لینک راه‌حل کارجو</span>
            </a>
          )}
        </div>

        {/* نمایش نمونه‌کار و فایل‌های آپلودشده */}
     <PortfolioViewer
          files={attempt.portfolio_files as never}
          portfolioLink={attempt.portfolio_link}
          portfolioNote={attempt.portfolio_note}
        />
      </section>

      <form
        onSubmit={handleSaveEvaluation}
        className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">نمره‌دهی بر اساس معیارها</h2>
          <div className="text-sm font-bold px-4 py-1.5 rounded-xl bg-indigo-50 text-indigo-700">
            جمع امتیاز: {totalScore}
          </div>
        </div>

        <div className="space-y-4">
          {criteria.map((criterion) => (
            <div
              key={criterion.id}
              className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2"
            >
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h3 className="font-semibold text-slate-900">{criterion.title}</h3>
                  {criterion.guide_text && (
                    <p className="text-xs text-slate-600 mt-1">{criterion.guide_text}</p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <input
                    type="number"
                    min={0}
                    max={criterion.max_score}
                    value={scores[criterion.id] ?? 0}
                    onChange={(e) =>
                      handleScoreChange(criterion.id, criterion.max_score, e.target.value)
                    }
                    className="w-20 px-2.5 py-1.5 border border-slate-300 rounded-lg text-center font-semibold bg-white"
                  />
                  <span className="text-xs text-slate-500">/ {criterion.max_score}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            جمع‌بندی و بازخورد نهایی داور
          </label>
          <textarea
            rows={4}
            value={overallFeedback}
            onChange={(e) => setOverallFeedback(e.target.value)}
            placeholder="نقاط قوت، موارد قابل بهبود و جمع‌بندی نهایی را بنویسید..."
            className="w-full p-3.5 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {message && (
          <div
            className={`p-3 rounded-xl text-sm border ${
              message.type === 'ok'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-rose-50 text-rose-800 border-rose-200'
            }`}
          >
            {message.text}
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-5 py-2.5 rounded-xl inline-flex items-center gap-2 disabled:opacity-50"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>{saving ? 'در حال ثبت ارزیابی...' : 'ثبت نهایی ارزیابی'}</span>
        </button>
      </form>

      {/* دعوت به مصاحبه */}
      <section className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarClock className="w-5 h-5 text-emerald-600" />
            <h2 className="text-lg font-bold text-slate-900">دعوت به مصاحبه</h2>
          </div>

          {existingInterview && (
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              درخواست ثبت‌شده (وضعیت: {existingInterview.status || 'pending'})
            </span>
          )}
        </div>

        <form onSubmit={handleSendInterviewRequest} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                نوع مصاحبه
              </label>
              <select
                value={interviewMode}
                onChange={(e) =>
                  setInterviewMode(e.target.value as 'online' | 'in_person' | 'phone')
                }
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm bg-white outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="online">آنلاین (تماس تصویری / جلسه اینترنتی)</option>
                <option value="in_person">حضوری در محل سازمان</option>
                <option value="phone">تلفنی</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                زمان پیشنهادی مصاحبه (اختیاری)
              </label>
              <input
                type="datetime-local"
                value={interviewScheduledAt}
                onChange={(e) => setInterviewScheduledAt(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              پیام یا هماهنگی‌های لازم برای کارجو
            </label>
            <textarea
              rows={3}
              value={interviewNotes}
              onChange={(e) => setInterviewNotes(e.target.value)}
              placeholder="لینک جلسه، آدرس یا توضیح کوتاه برای هماهنگی مصاحبه..."
              className="w-full p-3.5 border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {interviewMessage && (
            <div
              className={`p-3 rounded-xl text-sm border ${
                interviewMessage.type === 'ok'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-rose-50 text-rose-800 border-rose-200'
              }`}
            >
              {interviewMessage.text}
            </div>
          )}

          <button
            type="submit"
            disabled={sendingInterview}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-5 py-2.5 rounded-xl inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>
              {sendingInterview ? 'در حال ارسال دعوت...' : 'ارسال دعوت به مصاحبه'}
            </span>
          </button>
        </form>
      </section>
    </div>
  );
}

export default function ReviewAttemptPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-slate-600">
          در حال بارگذاری صفحه داوری...
        </div>
      }
    >
      <ReviewContent />
    </Suspense>
  );
}