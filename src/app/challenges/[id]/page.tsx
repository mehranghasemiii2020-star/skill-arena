'use client';

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  FileText,
  Link2,
  Play,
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

  const handlePasteCapture = useCallback(
    (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
      if (!isTrackingEnabled) return;
      const pastedText = e.clipboardData?.getData('text') ?? '';
      const len = pastedText.length;

      setIntegrityStats((prev) => ({
        ...prev,
        pasteEventsCount: prev.pasteEventsCount + 1,
        maxPastedChars: Math.max(prev.maxPastedChars, len),
      }));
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
        setSubmissionNotes(latestAttempt.submission_notes || '');
        setSubmissionUrl(latestAttempt.submission_url || '');
        setPortfolioFiles(
          Array.isArray(latestAttempt.portfolio_files)
            ? latestAttempt.portfolio_files
            : []
        );
        setPortfolioLink(latestAttempt.portfolio_link || '');
        setPortfolioNote(latestAttempt.portfolio_note || '');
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
            text: `Ø³Ù‡Ù…ÛŒÙ‡ Ù…Ø§Ù‡Ø§Ù†Ù‡ Ø§Ø±Ø²ÛŒØ§Ø¨ÛŒ Ø§ÛŒÙ† Ø³Ø§Ø²Ù…Ø§Ù† (${used} Ø§Ø² ${limit}) ØªÚ©Ù…ÛŒÙ„ Ø´Ø¯Ù‡ Ø§Ø³Øª. Ø¨Ø±Ø§ÛŒ Ø´Ø±ÙˆØ¹ Ø§ÛŒÙ† Ú†Ø§Ù„Ø´ Ù†ÛŒØ§Ø² Ø¨Ù‡ Ø§Ø±ØªÙ‚Ø§ÛŒ Ù¾Ù„Ù† Ø§Ø´ØªØ±Ø§Ú©ÛŒ Ø³Ø§Ø²Ù…Ø§Ù† Ø§Ø³Øª.`,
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
          error?.message || 'Ø§Ù…Ú©Ø§Ù† Ø´Ø±ÙˆØ¹ Ú†Ø§Ù„Ø´ ÙˆØ¬ÙˆØ¯ Ù†Ø¯Ø§Ø±Ø¯ (Ù…Ù…Ú©Ù† Ø§Ø³Øª Ø³Ù‡Ù…ÛŒÙ‡ Ø³Ø§Ø²Ù…Ø§Ù† ØªÚ©Ù…ÛŒÙ„ Ø´Ø¯Ù‡ Ø¨Ø§Ø´Ø¯).'
        );
      }

      setPortfolioFiles([]);
      setPortfolioLink('');
      setPortfolioNote('');
      awaySinceRef.current = null;
      setIntegrityStats({
        tabSwitchCount: 0,
        totalAwaySeconds: 0,
        pasteEventsCount: 0,
        maxPastedChars: 0,
      });
      setAttempt(createdAttempt as AttemptItem);
      setFeedback({
        type: 'ok',
        text: `ØªÙ„Ø§Ø´ Ø¬Ø¯ÛŒØ¯ Ø´Ø±ÙˆØ¹ Ø´Ø¯. Ù…Ù‡Ù„Øª Ø§Ù†Ø¬Ø§Ù… Ø´Ù…Ø§ ${durationMin} Ø¯Ù‚ÛŒÙ‚Ù‡ Ø§Ø³Øª.`,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Ø®Ø·Ø§ Ø¯Ø± Ø´Ø±ÙˆØ¹ Ú†Ø§Ù„Ø´';
      setFeedback({ type: 'err', text: msg });
    } finally {
      setStarting(false);
    }
  };

  const handleSubmitAttempt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!attempt || !userId) return;

    if (!submissionNotes.trim()) {
      setFeedback({ type: 'err', text: 'Ù„Ø·ÙØ§Ù‹ Ù…ØªÙ† Ú¯Ø²Ø§Ø±Ø´ ÛŒØ§ Ø±Ø§Ù‡â€ŒØ­Ù„ Ø®ÙˆØ¯ Ø±Ø§ ÙˆØ§Ø±Ø¯ Ú©Ù†ÛŒØ¯.' });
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
        text: 'Ø¨Ø±Ø§ÛŒ Ø§Ø±Ø³Ø§Ù„ Ø§ÛŒÙ† Ú†Ø§Ù„Ø´ØŒ Ø¨Ø§Ø±Ú¯Ø°Ø§Ø±ÛŒ Ù†Ù…ÙˆÙ†Ù‡ Ú©Ø§Ø± ÛŒØ§ ÙˆØ§Ø±Ø¯ Ú©Ø±Ø¯Ù† Ù„ÛŒÙ†Ú© Ø¢Ù† Ø§Ù„Ø²Ø§Ù…ÛŒ Ø§Ø³Øª.',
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
        text: 'Ø®Ø·Ø§ Ø¯Ø± Ø«Ø¨Øª Ù¾Ø§Ø³Ø®: ' + (error?.message || 'Ù†Ø§Ù…Ø´Ø®Øµ'),
      });
      return;
    }

    setAttempt(updated as AttemptItem);
    setFeedback({
      type: 'ok',
      text: 'Ù¾Ø§Ø³Ø® Ø´Ù…Ø§ Ø¨Ø§ Ù…ÙˆÙÙ‚ÛŒØª Ø§Ø±Ø³Ø§Ù„ Ø´Ø¯ Ùˆ Ø¯Ø± Ø§Ù†ØªØ¸Ø§Ø± Ø¯Ø§ÙˆØ±ÛŒ Ù‚Ø±Ø§Ø± Ú¯Ø±ÙØª.',
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-600 text-sm">
        Ø¯Ø± Ø­Ø§Ù„ Ø¨Ø§Ø±Ú¯Ø°Ø§Ø±ÛŒ Ø¬Ø²Ø¦ÛŒØ§Øª Ú†Ø§Ù„Ø´...
      </div>
    );
  }

  if (!scenario) {
    return (
      <div className="max-w-3xl mx-auto p-6 text-center text-slate-600 text-sm">
        Ú†Ø§Ù„Ø´ Ù…ÙˆØ±Ø¯ Ù†Ø¸Ø± ÛŒØ§ÙØª Ù†Ø´Ø¯.
      </div>
    );
  }

  const maxTotalScore = criteria.reduce((sum, c) => sum + (Number(c.max_score) || 0), 0);

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => router.push('/challenges')}
          className="flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          <span>Ø¨Ø§Ø²Ú¯Ø´Øª Ø¨Ù‡ Ù„ÛŒØ³Øª Ú†Ø§Ù„Ø´â€ŒÙ‡Ø§</span>
        </button>

        <LogoutButton />
      </div>

      <section className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-indigo-50 text-indigo-700">
              {scenario.category || 'Ø¹Ù…ÙˆÙ…ÛŒ'}
            </span>
            {scenario.difficulty && (
              <span className="text-xs font-medium px-3 py-1 rounded-full bg-slate-100 text-slate-700">
                Ø³Ø·Ø­: {scenario.difficulty}
              </span>
            )}
          </div>

          <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
            <Clock className="w-3.5 h-3.5" />
            <span>Ù…Ù‡Ù„Øª: {scenario.duration_minutes ?? 60} Ø¯Ù‚ÛŒÙ‚Ù‡</span>
          </span>
        </div>

        <h1 className="text-2xl font-bold text-slate-900">{scenario.title}</h1>

        <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 whitespace-pre-line text-sm leading-7 text-slate-700">
          {scenario.problem_statement || 'Ø´Ø±Ø­ Ù…Ø³Ø¦Ù„Ù‡ Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.'}
        </div>

        {scenario.dataset_url && (
          <a
            href={scenario.dataset_url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:underline"
          >
            <Link2 className="w-4 h-4" />
            <span>Ø¯Ø§Ù†Ù„ÙˆØ¯ Ø¯ÛŒØªØ§Ø³Øª ÛŒØ§ Ù…Ø´Ø§Ù‡Ø¯Ù‡ ÙØ§ÛŒÙ„ Ø¶Ù…ÛŒÙ…Ù‡</span>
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
            <h2 className="text-lg font-bold text-slate-900">Ø¢Ù…Ø§Ø¯Ù‡ Ø´Ø±ÙˆØ¹ Ù‡Ø³ØªÛŒØ¯ØŸ</h2>
            <p className="text-sm text-slate-500">
              Ø¨Ø§ Ø²Ø¯Ù† Ø¯Ú©Ù…Ù‡ Ø´Ø±ÙˆØ¹ØŒ ØªØ§ÛŒÙ…Ø± ØªÙ„Ø§Ø´ Ø´Ù…Ø§ ÙØ¹Ø§Ù„ Ù…ÛŒâ€ŒØ´ÙˆØ¯ Ùˆ Ù¾Ø³ Ø§Ø² Ø§ØªÙ…Ø§Ù… Ù…ÛŒâ€ŒØªÙˆØ§Ù†ÛŒØ¯ Ú¯Ø²Ø§Ø±Ø´ Ø±Ø§ Ø§Ø±Ø³Ø§Ù„ Ú©Ù†ÛŒØ¯.
            </p>
          </div>

          <button
            type="button"
            disabled={starting}
            onClick={handleStartAttempt}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition disabled:opacity-50 cursor-pointer"
          >
            <Play className="w-4 h-4" />
            <span>{starting ? 'Ø¯Ø± Ø­Ø§Ù„ Ø´Ø±ÙˆØ¹...' : 'Ø´Ø±ÙˆØ¹ Ú†Ø§Ù„Ø´'}</span>
          </button>
        </section>
      )}

      {attempt && attempt.status === 'in_progress' && (
        <form
          onSubmit={handleSubmitAttempt}
          className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Ø§Ø±Ø³Ø§Ù„ Ú¯Ø²Ø§Ø±Ø´ Ùˆ Ø±Ø§Ù‡â€ŒØ­Ù„</h2>
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
              Ø¯Ø± Ø­Ø§Ù„ Ø§Ù†Ø¬Ø§Ù…
            </span>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Ø´Ø±Ø­ Ø±Ø§Ù‡â€ŒØ­Ù„ØŒ ØªØ­Ù„ÛŒÙ„ Ùˆ Ù…Ø±Ø§Ø­Ù„ Ø§Ù†Ø¬Ø§Ù… Ú©Ø§Ø± *
            </label>
            <textarea
              rows={6}
              required
              value={submissionNotes}
              onPaste={handlePasteCapture}
              onChange={(e) => setSubmissionNotes(e.target.value)}
              placeholder="Ú¯Ø²Ø§Ø±Ø´ Ù†Ù‡Ø§ÛŒÛŒØŒ ØªØµÙ…ÛŒÙ…â€ŒÙ‡Ø§ Ùˆ Ø®Ø±ÙˆØ¬ÛŒ Ú©Ø§Ø± Ø®ÙˆØ¯ Ø±Ø§ Ø¨Ù†ÙˆÛŒØ³ÛŒØ¯..."
              className="w-full p-3.5 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Ù„ÛŒÙ†Ú© Ù¾Ø±ÙˆÚ˜Ù‡ / Ù…Ø®Ø²Ù† / Ø¯Ø§Ú©ÛŒÙˆÙ…Ù†Øª (Ø§Ø®ØªÛŒØ§Ø±ÛŒ)
            </label>
            <input
              type="url"
              value={submissionUrl}
              onChange={(e) => setSubmissionUrl(e.target.value)}
              placeholder="https://github.com/..."
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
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
            disabled={submitting}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition disabled:opacity-50 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>{submitting ? 'Ø¯Ø± Ø­Ø§Ù„ Ø§Ø±Ø³Ø§Ù„...' : 'Ø§Ø±Ø³Ø§Ù„ Ù†Ù‡Ø§ÛŒÛŒ Ù¾Ø§Ø³Ø®'}</span>
          </button>
        </form>
      )}

      {attempt && attempt.status !== 'in_progress' && (
        <section className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <h2 className="text-lg font-bold text-slate-900">ÙˆØ¶Ø¹ÛŒØª Ø§Ø±Ø³Ø§Ù„ Ùˆ Ú©Ø§Ø±Ù†Ø§Ù…Ù‡</h2>
            </div>

            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-100 text-slate-800">
              ÙˆØ¶Ø¹ÛŒØª: {attempt.status === 'evaluated' ? 'Ø§Ø±Ø²ÛŒØ§Ø¨ÛŒâ€ŒØ´Ø¯Ù‡' : 'Ø§Ø±Ø³Ø§Ù„â€ŒØ´Ø¯Ù‡ (Ø¯Ø± Ø§Ù†ØªØ¸Ø§Ø± Ø¯Ø§ÙˆØ±ÛŒ)'}
            </span>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <FileText className="w-4 h-4 text-indigo-600" />
              <span>Ú¯Ø²Ø§Ø±Ø´ Ø«Ø¨Øªâ€ŒØ´Ø¯Ù‡ Ø´Ù…Ø§</span>
            </div>
            <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 whitespace-pre-line text-sm leading-7 text-slate-700">
              {attempt.submission_notes || 'Ù…ØªÙ†ÛŒ Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.'}
            </div>
            {attempt.submission_url && (
              <a
                href={attempt.submission_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline"
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>Ù„ÛŒÙ†Ú© Ø¶Ù…ÛŒÙ…Ù‡â€ŒØ´Ø¯Ù‡</span>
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
                  <h3 className="text-base font-bold text-slate-900">Ù†ØªÛŒØ¬Ù‡ Ø§Ø±Ø²ÛŒØ§Ø¨ÛŒ</h3>
                </div>
                <div className="text-sm font-extrabold px-4 py-1.5 rounded-xl bg-indigo-50 text-indigo-700">
                  Ù†Ù…Ø±Ù‡ Ú©Ù„: {attempt.total_score ?? 0}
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
                  <div className="text-xs font-bold text-amber-900">Ø¨Ø§Ø²Ø®ÙˆØ±Ø¯ Ø¯Ø§ÙˆØ±</div>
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
          Ø¯Ø± Ø­Ø§Ù„ Ø¨Ø§Ø±Ú¯Ø°Ø§Ø±ÛŒ Ú†Ø§Ù„Ø´...
        </div>
      }
    >
      <ChallengeDetailContent />
    </Suspense>
  );
}
