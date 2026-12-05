'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase';
import { useParams, useRouter } from 'next/navigation';
import { ArrowRight, CheckCircle2, FileText, Link2 } from 'lucide-react';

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
}

interface ScenarioRecord {
  id: string;
  title: string;
  category: string;
}

function ReviewContent() {
  const supabase = useMemo(() => createClient(), []);
  const params = useParams<{ attemptId: string }>();
  const router = useRouter();
  const attemptId = params.attemptId;

  const [reviewerId, setReviewerId] = useState<string | null>(null);
  const [attempt, setAttempt] = useState<AttemptRecord | null>(null);
  const [scenario, setScenario] = useState<ScenarioRecord | null>(null);
  const [criteria, setCriteria] = useState<RubricCriterion[]>([]);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [overallFeedback, setOverallFeedback] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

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

      const [{ data: scData }, { data: rubData }, { data: evalData }] = await Promise.all([
        supabase
          .from('scenarios')
          .select('id, title, category')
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
      ]);

      setScenario((scData as ScenarioRecord) || null);
      const list = (rubData as RubricCriterion[]) || [];
      setCriteria(list);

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
      setMessage({ type: 'ok', text: 'Ø§Ø±Ø²ÛŒØ§Ø¨ÛŒ Ùˆ Ù†Ù…Ø±Ù‡â€ŒØ¯Ù‡ÛŒ Ø¨Ø§ Ù…ÙˆÙÙ‚ÛŒØª Ø«Ø¨Øª Ø´Ø¯.' });
    } catch (err: unknown) {
      const supabaseErr = err as { message?: string };
      const msg =
        err instanceof Error
          ? err.message
          : supabaseErr?.message || 'Ø®Ø·Ø§ÛŒ Ù†Ø§Ù…Ø´Ø®Øµ Ø¯Ø± Ø«Ø¨Øª Ø§Ø±Ø²ÛŒØ§Ø¨ÛŒ';
      setMessage({ type: 'err', text: msg });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-600">
        Ø¯Ø± Ø­Ø§Ù„ Ø¨Ø§Ø±Ú¯Ø°Ø§Ø±ÛŒ Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ø§Ø±Ø²ÛŒØ§Ø¨ÛŒ...
      </div>
    );
  }

  if (!attempt) {
    return (
      <div className="max-w-3xl mx-auto p-6 text-center text-slate-600">
        ØªÙ„Ø§Ø´ Ù…ÙˆØ±Ø¯ Ù†Ø¸Ø± ÛŒØ§ÙØª Ù†Ø´Ø¯.
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <button
        onClick={() => router.push('/dashboard')}
        className="flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900"
      >
        <ArrowRight className="w-4 h-4" />
        <span>Ø¨Ø§Ø²Ú¯Ø´Øª Ø¨Ù‡ Ø¯Ø§Ø´Ø¨ÙˆØ±Ø¯</span>
      </button>

      <section className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-indigo-50 text-indigo-700">
              {scenario?.category || 'Ø§Ø±Ø²ÛŒØ§Ø¨ÛŒ'}
            </span>
            <h1 className="text-xl font-bold text-slate-900 mt-2">
              {scenario?.title || 'Ø¨Ø±Ø±Ø³ÛŒ Ù¾Ø§Ø³Ø® Ú†Ø§Ù„Ø´'}
            </h1>
          </div>
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-100 text-slate-800">
            ÙˆØ¶Ø¹ÛŒØª: {attempt.status}
          </span>
        </div>

        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <FileText className="w-4 h-4 text-indigo-600" />
            <span>Ú¯Ø²Ø§Ø±Ø´ Ø§Ø±Ø³Ø§Ù„â€ŒØ´Ø¯Ù‡ ØªÙˆØ³Ø· Ú©Ø§Ø±Ø¬Ùˆ</span>
          </div>
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 whitespace-pre-line text-sm leading-7 text-slate-700">
            {attempt.submission_notes || 'Ù…ØªÙ† Ú¯Ø²Ø§Ø±Ø´ÛŒ Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.'}
          </div>

          {attempt.submission_url && (
            <a
              href={attempt.submission_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 text-sm text-indigo-600 hover:underline"
            >
              <Link2 className="w-4 h-4" />
              <span>Ù…Ø´Ø§Ù‡Ø¯Ù‡ Ù„ÛŒÙ†Ú© Ø±Ø§Ù‡â€ŒØ­Ù„ Ú©Ø§Ø±Ø¬Ùˆ</span>
            </a>
          )}
        </div>
      </section>

      <form
        onSubmit={handleSaveEvaluation}
        className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Ù†Ù…Ø±Ù‡â€ŒØ¯Ù‡ÛŒ Ø¨Ø± Ø§Ø³Ø§Ø³ Ù…Ø¹ÛŒØ§Ø±Ù‡Ø§</h2>
          <div className="text-sm font-bold px-4 py-1.5 rounded-xl bg-indigo-50 text-indigo-700">
            Ø¬Ù…Ø¹ Ø§Ù…ØªÛŒØ§Ø²: {totalScore}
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
            Ø¬Ù…Ø¹â€ŒØ¨Ù†Ø¯ÛŒ Ùˆ Ø¨Ø§Ø²Ø®ÙˆØ±Ø¯ Ù†Ù‡Ø§ÛŒÛŒ Ø¯Ø§ÙˆØ±
          </label>
          <textarea
            rows={4}
            value={overallFeedback}
            onChange={(e) => setOverallFeedback(e.target.value)}
            placeholder="Ù†Ù‚Ø§Ø· Ù‚ÙˆØªØŒ Ù…ÙˆØ§Ø±Ø¯ Ù‚Ø§Ø¨Ù„ Ø¨Ù‡Ø¨ÙˆØ¯ Ùˆ Ø¬Ù…Ø¹â€ŒØ¨Ù†Ø¯ÛŒ Ù†Ù‡Ø§ÛŒÛŒ Ø±Ø§ Ø¨Ù†ÙˆÛŒØ³ÛŒØ¯..."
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
          <span>{saving ? 'Ø¯Ø± Ø­Ø§Ù„ Ø«Ø¨Øª Ø§Ø±Ø²ÛŒØ§Ø¨ÛŒ...' : 'Ø«Ø¨Øª Ù†Ù‡Ø§ÛŒÛŒ Ø§Ø±Ø²ÛŒØ§Ø¨ÛŒ'}</span>
        </button>
      </form>
    </div>
  );
}

export default function ReviewAttemptPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-slate-600">
          Ø¯Ø± Ø­Ø§Ù„ Ø¨Ø§Ø±Ú¯Ø°Ø§Ø±ÛŒ ØµÙØ­Ù‡ Ø¯Ø§ÙˆØ±ÛŒ...
        </div>
      }
    >
      <ReviewContent />
    </Suspense>
  );
}
