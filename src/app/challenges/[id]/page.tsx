'use client';

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  EyeOff,
  FileText,
  Link2,
  Play,
  Save,
  Send,
} from 'lucide-react';
import { LogoutButton } from '@/components/LogoutButton';
import {
  PortfolioUploader,
  type UploadedPortfolioFile,
} from '@/components/PortfolioUploader';
import { PortfolioViewer } from '@/components/PortfolioViewer';

interface ScenarioDetail {
  id: string;
  title: string;
  category: string;
  difficulty: string | null;
  duration_minutes: number | null;
  dataset_url: string | null;
  problem_statement: string | null;
  organization_id: string | null;
  allow_portfolio_upload?: boolean | null;
  portfolio_required?: boolean | null;
}

interface AttemptItem {
  id: string;
  scenario_id: string;
  candidate_id: string;
  status: string;
  started_at: string | null;
  expires_at: string | null;
  submitted_at: string | null;
  submission_url: string | null;
  submission_notes: string | null;
  portfolio_files?: UploadedPortfolioFile[] | null;
  portfolio_link?: string | null;
  portfolio_note?: string | null;
  total_score: number | null;
  tab_switch_count?: number | null;
  total_away_seconds?: number | null;
  paste_events_count?: number | null;
  max_pasted_chars?: number | null;
}

interface RubricCriterion {
  id: string;
  title: string;
  max_score: number;
  guide_text: string | null;
  sort_order: number | null;
}

interface EvaluationItem {
  id: string;
  attempt_id: string;
  overall_feedback: string | null;
  evaluated_at: string | null;
}

interface CriterionScoreItem {
  criterion_id: string;
  score: number;
}

interface IntegrityStats {
  tabSwitchCount: number;
  totalAwaySeconds: number;
  pasteEventsCount: number;
  maxPastedChars: number;
}

interface SavedDraftPayload {
  submissionNotes: string;
  submissionUrl: string;
  portfolioNote: string;
  savedAt: string;
}

function getDraftStorageKey(attemptId: string) {
  return `challenge_draft_${attemptId}`;
}

function formatRemainingCountdown(expiresAtIso: string | null | undefined, nowMs: number) {
  if (!expiresAtIso) return { text: '--:--', remainingSec: null };
  const targetMs = new Date(expiresAtIso).getTime();
  if (Number.isNaN(targetMs)) return { text: '--:--', remainingSec: null };

  const diffSec = Math.max(0, Math.floor((targetMs - nowMs) / 1000));
  const hours = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;

  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  if (hours > 0) {
    return { text: `${String(hours).padStart(2, '0')}:${mm}:${ss}`, remainingSec: diffSec };
  }
  return { text: `${mm}:${ss}`, remainingSec: diffSec };
}

function ChallengeDetailContent() {
  const supabase = useMemo(() => createClient(), []);
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const scenarioId = params.id;

  const [userId, setUserId] = useState<string | null>(null);
  const [scenario, setScenario] = useState<ScenarioDetail | null>(null);
  const [attempt, setAttempt] = useState<AttemptItem | null>(null);
  const [criteria, setCriteria] = useState<RubricCriterion[]>([]);
  const [evaluation, setEvaluation] = useState<EvaluationItem | null>(null);
  const [criterionScores, setCriterionScores] = useState<Record<string, number>>({});

  const [submissionNotes, setSubmissionNotes] = useState('');
  const [submissionUrl, setSubmissionUrl] = useState('');
  const [portfolioFiles, setPortfolioFiles] = useState<UploadedPortfolioFile[]>([]);
  const [portfolioLink, setPortfolioLink] = useState('');
  const [portfolioNote, setPortfolioNote] = useState('');

  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const [integrityStats, setIntegrityStats] = useState<IntegrityStats>({
    tabSwitchCount: 0,
    totalAwaySeconds: 0,
    pasteEventsCount: 0,
    maxPastedChars: 0,
  });

  const awaySinceRef = useRef<number | null>(null);
  const integrityRef = useRef<IntegrityStats>(integrityStats);
  integrityRef.current = integrityStats;

  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const isTrackingEnabled = Boolean(attempt && attempt.status === 'in_progress');

  const countdown = useMemo(
    () => formatRemainingCountdown(attempt?.expires_at, nowMs),
    [attempt?.expires_at, nowMs]
  );

  const isExpired =
    Boolean(attempt && attempt.status === 'in_progress') &&
    countdown.remainingSec !== null &&
    countdown.remainingSec <= 0;

  useEffect(() => {
    if (!isTrackingEnabled) return;
    setNowMs(Date.now());
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isTrackingEnabled]);

  // ذخیره خودکار پیش‌نویس در localStorage هنگام تایپ
  useEffect(() => {
    if (!attempt || attempt.status !== 'in_progress') return;

    const timeoutId = window.setTimeout(() => {
      try {
        const nowTime = new Date().toLocaleTimeString('fa-IR', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        });
        const payload: SavedDraftPayload = {
          submissionNotes,
          submissionUrl,
          portfolioNote,
          savedAt: nowTime,
        };
        window.localStorage.setItem(
          getDraftStorageKey(attempt.id),
          JSON.stringify(payload)
        );
        setLastSavedAt(nowTime);
      } catch {
        // در صورت محدودیت فضای مرورگر خطا را نادیده می‌گیریم
      }
    }, 500);

    return () => window.clearTimeout(timeoutId);
  }, [attempt, portfolioNote, submissionNotes, submissionUrl]);

  const markAwayStart = useCallback(() => {
    if (!isTrackingEnabled) return;
    if (awaySinceRef.current === null) {
      awaySinceRef.current = Date.now();
      setIntegrityStats((prev) => ({
        ...prev,
        tabSwitchCount: prev.tabSwitchCount + 1,
      }));
    }
  }, [isTrackingEnabled]);

  const markAwayEnd = useCallback(() => {
    if (awaySinceRef.current !== null) {
      const elapsedSec = Math.max(
        0,
        Math.round((Date.now() - awaySinceRef.current) / 1000)
      );
      awaySinceRef.current = null;
      if (elapsedSec > 0) {
        setIntegrityStats((prev) => ({
          ...prev,
          totalAwaySeconds: prev.totalAwaySeconds + elapsedSec,
        }));
      }
    }
  }, []);

  useEffect(() => {
    if (!isTrackingEnabled) {
      awaySinceRef.current = null;
      return;
    }

    const handleVisibilityChange = () => {
      if (document.hidden) {
        markAwayStart();
      } else {
        markAwayEnd();
      }
    };

    const handleWindowBlur = () => {
      markAwayStart();
    };

    const handleWindowFocus = () => {
      markAwayEnd();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('focus', handleWindowFocus);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('focus', handleWindowFocus);
    };
  }, [isTrackingEnabled, markAwayEnd, markAwayStart]);

  const blockQuestionCopy = useCallback(
    (e: React.ClipboardEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>) => {
      if (!isTrackingEnabled) return;
      e.preventDefault();
      setFeedback({
        type: 'err',
        text: 'کپی کردن متن صورت‌سؤال در حین انجام چالش مجاز نیست.',
      });
    },
    [isTrackingEnabled]
  );

  const handlePasteBlocked = useCallback(
    (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
      if (!isTrackingEnabled) return;
      e.preventDefault();

      const pastedText = e.clipboardData?.getData('text') ?? '';
      const len = pastedText.length;

      setIntegrityStats((prev) => ({
        ...prev,
        pasteEventsCount: prev.pasteEventsCount + 1,
        maxPastedChars: Math.max(prev.maxPastedChars, len),
      }));

      setFeedback({
        type: 'err',
        text: 'امکان Paste کردن در باکس پاسخ بسته شده است؛ لطفاً پاسخ خود را تایپ کنید.',
      });
    },
    [isTrackingEnabled]
  );

  const getCurrentIntegritySnapshot = useCallback((): IntegrityStats => {
    let extraAwaySec = 0;
    if (awaySinceRef.current !== null) {
      extraAwaySec = Math.max(
        0,
        Math.round((Date.now() - awaySinceRef.current) / 1000)
      );
    }
    return {
      ...integrityRef.current,
      totalAwaySeconds: integrityRef.current.totalAwaySeconds + extraAwaySec,
    };
  }, []);

  useEffect(() => {
    if (!scenarioId) return;

    let active = true;

    async function loadChallengeData() {
      setLoading(true);
      setFeedback(null);

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!active) return;

      if (!user) {
        router.replace(`/auth?next=/challenges/${encodeURIComponent(scenarioId)}`);
        return;
      }

      setUserId(user.id);

      const [{ data: scData, error: scErr }, { data: rubData }, { data: attRows }] =
        await Promise.all([
          supabase
            .from('scenarios')
            .select(
              'id, title, category, difficulty, duration_minutes, dataset_url, problem_statement, organization_id, allow_portfolio_upload, portfolio_required'
            )
            .eq('id', scenarioId)
            .single(),
          supabase
            .from('rubric_criteria')
            .select('id, title, max_score, guide_text, sort_order')
            .eq('scenario_id', scenarioId)
            .order('sort_order', { ascending: true }),
          supabase
            .from('attempts')
            .select('*')
            .eq('scenario_id', scenarioId)
            .eq('candidate_id', user.id)
            .order('started_at', { ascending: false })
            .limit(1),
        ]);

      if (!active) return;

      if (scErr || !scData) {
        setScenario(null);
        setLoading(false);
        return;
      }

      setScenario(scData as ScenarioDetail);
      setCriteria((rubData as RubricCriterion[]) || []);

      const latestAttempt = (attRows && attRows[0] ? attRows[0] : null) as AttemptItem | null;
      setAttempt(latestAttempt);

      if (latestAttempt) {
        let initialNotes = latestAttempt.submission_notes || '';
        let initialUrl = latestAttempt.submission_url || '';
        let initialPortfolioNote = latestAttempt.portfolio_note || '';
        let restoredSavedAt: string | null = null;

        if (latestAttempt.status === 'in_progress') {
          try {
            const rawDraft = window.localStorage.getItem(
              getDraftStorageKey(latestAttempt.id)
            );
            if (rawDraft) {
              const parsedDraft = JSON.parse(rawDraft) as Partial<SavedDraftPayload>;
              if (typeof parsedDraft.submissionNotes === 'string' && parsedDraft.submissionNotes) {
                initialNotes = parsedDraft.submissionNotes;
              }
              if (typeof parsedDraft.submissionUrl === 'string' && parsedDraft.submissionUrl) {
                initialUrl = parsedDraft.submissionUrl;
              }
              if (typeof parsedDraft.portfolioNote === 'string' && parsedDraft.portfolioNote) {
                initialPortfolioNote = parsedDraft.portfolioNote;
              }
              if (typeof parsedDraft.savedAt === 'string') {
                restoredSavedAt = parsedDraft.savedAt;
              }
            }
          } catch {
            // نادیده گرفتن خطای خواندن پیش‌نویس
          }
        }

        setSubmissionNotes(initialNotes);
        setSubmissionUrl(initialUrl);
        setPortfolioNote(initialPortfolioNote);
        setLastSavedAt(restoredSavedAt);

        setPortfolioFiles(
          Array.isArray(latestAttempt.portfolio_files)
            ? latestAttempt.portfolio_files
            : []
        );
        setPortfolioLink(latestAttempt.portfolio_link || '');
        awaySinceRef.current = null;
        setIntegrityStats({
          tabSwitchCount: Number(latestAttempt.tab_switch_count) || 0,
          totalAwaySeconds: Number(latestAttempt.total_away_seconds) || 0,
          pasteEventsCount: Number(latestAttempt.paste_events_count) || 0,
          maxPastedChars: Number(latestAttempt.max_pasted_chars) || 0,
        });

        const { data: evalRow } = await supabase
          .from('evaluations')
          .select('id, attempt_id, overall_feedback, evaluated_at')
          .eq('attempt_id', latestAttempt.id)
          .maybeSingle();

        if (!active) return;

        if (evalRow) {
          const evTyped = evalRow as EvaluationItem;
          setEvaluation(evTyped);

          const { data: scoreRows } = await supabase
            .from('evaluation_scores')
            .select('criterion_id, score')
            .eq('evaluation_id', evTyped.id);

          if (!active) return;

          const map: Record<string, number> = {};
          for (const row of (scoreRows as CriterionScoreItem[]) || []) {
            map[row.criterion_id] = Number(row.score) || 0;
          }
          setCriterionScores(map);
        } else {
          setEvaluation(null);
          setCriterionScores({});
        }
      }

      setLoading(false);
    }

    loadChallengeData();

    return () => {
      active = false;
    };
  }, [router, scenarioId, supabase]);

  const handleStartAttempt = async () => {
    if (!userId || !scenario) return;

    setStarting(true);
    setFeedback(null);

    try {
      if (scenario.organization_id) {
        const [{ data: orgInfo }, { data: currentUsage }] = await Promise.all([
          supabase
            .from('organizations')
            .select('monthly_assessment_limit, plan_tier')
            .eq('id', scenario.organization_id)
            .maybeSingle(),
          supabase.rpc('get_org_monthly_usage', { target_org_id: scenario.organization_id }),
        ]);

        const limit = Number(orgInfo?.monthly_assessment_limit) || 10;
        const used = Number(currentUsage) || 0;

        if (used >= limit) {
          setFeedback({
            type: 'err',
            text: `سهمیه ماهانه ارزیابی این سازمان (${used} از ${limit}) تکمیل شده است. برای شروع این چالش نیاز به ارتقای پلن اشتراکی سازمان است.`,
          });
          setStarting(false);
          return;
        }
      }

      const durationMin = Number(scenario.duration_minutes) || 60;
      const now = new Date();
      const expiresAt = new Date(now.getTime() + durationMin * 60 * 1000);

      const { data: createdAttempt, error } = await supabase
        .from('attempts')
        .insert({
          scenario_id: scenario.id,
          candidate_id: userId,
          status: 'in_progress',
          started_at: now.toISOString(),
          expires_at: expiresAt.toISOString(),
          portfolio_files: [],
          portfolio_link: null,
          portfolio_note: null,
          tab_switch_count: 0,
          total_away_seconds: 0,
          paste_events_count: 0,
          max_pasted_chars: 0,
        })
        .select('*')
        .single();

      if (error || !createdAttempt) {
        throw new Error(
          error?.message || 'امکان شروع چالش وجود ندارد (ممکن است سهمیه سازمان تکمیل شده باشد).'
        );
      }

      setSubmissionNotes('');
      setSubmissionUrl('');
      setPortfolioFiles([]);
      setPortfolioLink('');
      setPortfolioNote('');
      setLastSavedAt(null);
      awaySinceRef.current = null;
      setIntegrityStats({
        tabSwitchCount: 0,
        totalAwaySeconds: 0,
        pasteEventsCount: 0,
        maxPastedChars: 0,
      });
      setNowMs(Date.now());
      setAttempt(createdAttempt as AttemptItem);
      setFeedback({
        type: 'ok',
        text: `تلاش جدید شروع شد. مهلت انجام شما ${durationMin} دقیقه است.`,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'خطا در شروع چالش';
      setFeedback({ type: 'err', text: msg });
    } finally {
      setStarting(false);
    }
  };

  const handleSubmitAttempt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!attempt || !userId) return;

    if (isExpired) {
      setFeedback({
        type: 'err',
        text: 'مهلت زمانی این چالش به پایان رسیده و امکان ارسال پاسخ وجود ندارد.',
      });
      return;
    }

    if (!submissionNotes.trim()) {
      setFeedback({ type: 'err', text: 'لطفاً متن گزارش یا راه‌حل خود را وارد کنید.' });
      return;
    }

    if (
      scenario?.allow_portfolio_upload &&
      scenario?.portfolio_required &&
      portfolioFiles.length === 0 &&
      !portfolioLink.trim()
    ) {
      setFeedback({
        type: 'err',
        text: 'برای ارسال این چالش، بارگذاری نمونه کار یا وارد کردن لینک آن الزامی است.',
      });
      return;
    }

    setSubmitting(true);
    setFeedback(null);

    const snapshot = getCurrentIntegritySnapshot();
    awaySinceRef.current = null;
    setIntegrityStats(snapshot);

    const nowIso = new Date().toISOString();
    const { data: updated, error } = await supabase
      .from('attempts')
      .update({
        status: 'submitted',
        submitted_at: nowIso,
        submission_notes: submissionNotes.trim(),
        submission_url: submissionUrl.trim() || null,
        portfolio_files: portfolioFiles,
        portfolio_link: portfolioLink.trim() || null,
        portfolio_note: portfolioNote.trim() || null,
        tab_switch_count: snapshot.tabSwitchCount,
        total_away_seconds: snapshot.totalAwaySeconds,
        paste_events_count: snapshot.pasteEventsCount,
        max_pasted_chars: snapshot.maxPastedChars,
      })
      .eq('id', attempt.id)
      .eq('candidate_id', userId)
      .select('*')
      .single();

    setSubmitting(false);

    if (error || !updated) {
      setFeedback({
        type: 'err',
        text: 'خطا در ثبت پاسخ: ' + (error?.message || 'نامشخص'),
      });
      return;
    }

    try {
      window.localStorage.removeItem(getDraftStorageKey(attempt.id));
    } catch {
      // نادیده گرفتن خطا
    }
    setLastSavedAt(null);
    setAttempt(updated as AttemptItem);
    setFeedback({
      type: 'ok',
      text: 'پاسخ شما با موفقیت ارسال شد و در انتظار داوری قرار گرفت.',
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-600 text-sm">
        در حال بارگذاری جزئیات چالش...
      </div>
    );
  }

  if (!scenario) {
    return (
      <div className="max-w-3xl mx-auto p-6 text-center text-slate-600 text-sm">
        چالش مورد نظر یافت نشد.
      </div>
    );
  }

  const maxTotalScore = criteria.reduce((sum, c) => sum + (Number(c.max_score) || 0), 0);
  const isUrgentTime =
    countdown.remainingSec !== null && countdown.remainingSec > 0 && countdown.remainingSec <= 300;

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => router.push('/challenges')}
          className="flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          <span>بازگشت به لیست چالش‌ها</span>
        </button>

        <LogoutButton />
      </div>

      <section className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-indigo-50 text-indigo-700">
              {scenario.category || 'عمومی'}
            </span>
            {scenario.difficulty && (
              <span className="text-xs font-medium px-3 py-1 rounded-full bg-slate-100 text-slate-700">
                سطح: {scenario.difficulty}
              </span>
            )}
          </div>

          <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
            <Clock className="w-3.5 h-3.5" />
            <span>مهلت: {scenario.duration_minutes ?? 60} دقیقه</span>
          </span>
        </div>

        <h1 className="text-2xl font-bold text-slate-900">{scenario.title}</h1>

        <div
          onCopy={blockQuestionCopy}
          onCut={blockQuestionCopy}
          onContextMenu={blockQuestionCopy}
          className={`bg-slate-50 rounded-xl p-4 border border-slate-200 whitespace-pre-line text-sm leading-7 text-slate-700 ${
            isTrackingEnabled ? 'select-none' : ''
          }`}
        >
          {scenario.problem_statement || 'شرح مسئله ثبت نشده است.'}
        </div>

        {scenario.dataset_url && (
          <a
            href={scenario.dataset_url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:underline"
          >
            <Link2 className="w-4 h-4" />
            <span>دانلود دیتاست یا مشاهده فایل ضمیمه</span>
          </a>
        )}
      </section>

      {feedback && (
        <div
          className={`p-4 rounded-xl text-sm border ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {!attempt && (
        <section className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-900">آماده شروع هستید؟</h2>
            <p className="text-sm text-slate-500">
              با زدن دکمه شروع، تایمر تلاش شما فعال می‌شود و پس از اتمام می‌توانید گزارش را ارسال کنید.
            </p>
          </div>

          <button
            type="button"
            disabled={starting}
            onClick={handleStartAttempt}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition disabled:opacity-50 cursor-pointer"
          >
            <Play className="w-4 h-4" />
            <span>{starting ? 'در حال شروع...' : 'شروع چالش'}</span>
          </button>
        </section>
      )}

      {attempt && attempt.status === 'in_progress' && (
        <form
          onSubmit={handleSubmitAttempt}
          className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-900">ارسال گزارش و راه‌حل</h2>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full border ${
                  isExpired
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : isUrgentTime
                    ? 'bg-amber-100 text-amber-900 border-amber-300'
                    : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>
                  {isExpired ? 'مهلت تمام شد' : `زمان باقی‌مانده: ${countdown.text}`}
                </span>
              </span>

              <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                <EyeOff className="w-3.5 h-3.5" />
                <span>
                  خروج از تب: {integrityStats.tabSwitchCount} بار ({integrityStats.totalAwaySeconds} ثانیه)
                </span>
              </span>
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
                در حال انجام
              </span>
            </div>
          </div>

          {isExpired && (
            <div className="p-3.5 rounded-xl bg-rose-50 text-rose-800 border border-rose-200 text-xs font-semibold">
              مهلت زمانی این چالش به پایان رسیده است.
            </div>
          )}

          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <label className="block text-sm font-medium text-slate-700">
                شرح راه‌حل، تحلیل و مراحل انجام کار *
              </label>
              {lastSavedAt && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                  <Save className="w-3 h-3" />
                  <span>پیش‌نویس ذخیره شد ({lastSavedAt})</span>
                </span>
              )}
            </div>
            <textarea
              rows={6}
              required
              disabled={isExpired}
              value={submissionNotes}
              onPaste={handlePasteBlocked}
              onChange={(e) => setSubmissionNotes(e.target.value)}
              placeholder="گزارش نهایی، تصمیم‌ها و خروجی کار خود را بنویسید (امکان Paste غیرفعال است)..."
              className="w-full p-3.5 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-slate-50"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              لینک پروژه / مخزن / داکیومنت (اختیاری)
            </label>
            <input
              type="url"
              disabled={isExpired}
              value={submissionUrl}
              onChange={(e) => setSubmissionUrl(e.target.value)}
              placeholder="https://github.com/..."
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-slate-50"
            />
          </div>

          {scenario.allow_portfolio_upload && userId && (
            <PortfolioUploader
              scenarioId={scenario.id}
              userId={userId}
              required={Boolean(scenario.portfolio_required)}
              maxFiles={3}
              maxSizeMb={20}
              value={portfolioFiles}
              onChange={setPortfolioFiles}
              portfolioLink={portfolioLink}
              onPortfolioLinkChange={setPortfolioLink}
              portfolioNote={portfolioNote}
              onPortfolioNoteChange={setPortfolioNote}
            />
          )}

          <button
            type="submit"
            disabled={submitting || isExpired}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition disabled:opacity-50 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>{submitting ? 'در حال ارسال...' : 'ارسال نهایی پاسخ'}</span>
          </button>
        </form>
      )}

      {attempt && attempt.status !== 'in_progress' && (
        <section className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <h2 className="text-lg font-bold text-slate-900">وضعیت ارسال و کارنامه</h2>
            </div>

            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-100 text-slate-800">
              وضعیت: {attempt.status === 'evaluated' ? 'ارزیابی‌شده' : 'ارسال‌شده (در انتظار داوری)'}
            </span>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <FileText className="w-4 h-4 text-indigo-600" />
              <span>گزارش ثبت‌شده شما</span>
            </div>
            <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 whitespace-pre-line text-sm leading-7 text-slate-700">
              {attempt.submission_notes || 'متنی ثبت نشده است.'}
            </div>
            {attempt.submission_url && (
              <a
                href={attempt.submission_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline"
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>لینک ضمیمه‌شده</span>
              </a>
            )}
          </div>

          <PortfolioViewer
            files={attempt.portfolio_files}
            portfolioLink={attempt.portfolio_link}
            portfolioNote={attempt.portfolio_note}
          />

          {attempt.status === 'evaluated' && (
            <div className="pt-4 border-t border-slate-200 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-amber-500" />
                  <h3 className="text-base font-bold text-slate-900">نتیجه ارزیابی</h3>
                </div>
                <div className="text-sm font-extrabold px-4 py-1.5 rounded-xl bg-indigo-50 text-indigo-700">
                  نمره کل: {attempt.total_score ?? 0}
                  {maxTotalScore > 0 && ` / ${maxTotalScore}`}
                </div>
              </div>

              {criteria.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {criteria.map((c) => (
                    <div
                      key={c.id}
                      className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 flex items-center justify-between"
                    >
                      <span className="text-xs font-semibold text-slate-800">{c.title}</span>
                      <span className="text-xs font-bold text-indigo-700">
                        {criterionScores[c.id] ?? 0} / {c.max_score}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {evaluation?.overall_feedback && (
                <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-200 space-y-1">
                  <div className="text-xs font-bold text-amber-900">بازخورد داور</div>
                  <p className="text-sm text-slate-800 leading-6 whitespace-pre-line">
                    {evaluation.overall_feedback}
                  </p>
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export default function ChallengeDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-slate-600 text-sm">
          در حال بارگذاری چالش...
        </div>
      }
    >
      <ChallengeDetailContent />
    </Suspense>
  );
}