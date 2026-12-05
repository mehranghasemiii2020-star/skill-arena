'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase';
import {
  SimpleCandidateChallenge,
  SimpleCandidateChallengeList,
} from '@/components/SimpleCandidateChallengeList';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Clock,
  FolderKanban,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useUserRole } from '@/hooks/useUserRole';
import { LogoutButton } from '@/components/LogoutButton';

interface ScenarioItem {
  id: string;
  title: string;
  category: string;
  difficulty: string | null;
  duration_minutes: number | null;
  problem_statement: string | null;
  organization_id?: string | null;
}

interface RawCandidateInvitation {
  id: string;
  scenario_id: string;
  expires_at: string | null;
  hidden_for_candidate: boolean | null;
  scenarios:
    | {
        title: string | null;
        organizations: { name: string | null } | { name: string | null }[] | null;
      }
    | {
        title: string | null;
        organizations: { name: string | null } | { name: string | null }[] | null;
      }[]
    | null;
}

function extractScenarioMeta(scenarios: RawCandidateInvitation['scenarios']) {
  const sc = Array.isArray(scenarios) ? scenarios[0] : scenarios;
  const orgRaw = sc?.organizations;
  const org = Array.isArray(orgRaw) ? orgRaw[0] : orgRaw;

  return {
    title: sc?.title ?? 'Ú†Ø§Ù„Ø´ Ø¨Ø¯ÙˆÙ† Ø¹Ù†ÙˆØ§Ù†',
    organization_name: org?.name ?? null,
  };
}

export default function ChallengesPage() {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();
  const { role, isReviewer, loading: roleLoading } = useUserRole();

  const canManageScenarios = Boolean(
    isReviewer || role === 'company' || role === 'admin'
  );

  const [scenarios, setScenarios] = useState<ScenarioItem[]>([]);
  const [candidateChallenges, setCandidateChallenges] = useState<SimpleCandidateChallenge[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  // State Ù…Ø±Ø¨ÙˆØ· Ø¨Ù‡ ÙˆÛŒØ±Ø§ÛŒØ´ Ú†Ø§Ù„Ø´
  const [editingScenario, setEditingScenario] = useState<ScenarioItem | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editDifficulty, setEditDifficulty] = useState('');
  const [editDuration, setEditDuration] = useState<number>(60);
  const [editProblemStatement, setEditProblemStatement] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // State Ù…Ø±Ø¨ÙˆØ· Ø¨Ù‡ Ø­Ø°Ù Ú†Ø§Ù„Ø´
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadScenarios = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.replace('/auth');
      return;
    }

    if (canManageScenarios) {
      const { data, error } = await supabase
        .from('scenarios')
        .select(
          'id, title, category, difficulty, duration_minutes, problem_statement, organization_id'
        )
        .order('title', { ascending: true });

      setLoading(false);
      if (error) {
        setErrorMsg('Ø®Ø·Ø§ Ø¯Ø± Ø¯Ø±ÛŒØ§ÙØª Ù„ÛŒØ³Øª Ú†Ø§Ù„Ø´â€ŒÙ‡Ø§: ' + error.message);
        return;
      }

      setScenarios((data as ScenarioItem[]) || []);
      return;
    }

    if (!user.email) {
      setCandidateChallenges([]);
      setLoading(false);
      return;
    }

    const { data: invData, error: invError } = await supabase
      .from('challenge_invitations')
      .select(
        `
        id,
        scenario_id,
        expires_at,
        hidden_for_candidate,
        scenarios (
          title,
          organizations (
            name
          )
        )
      `
      )
      .ilike('candidate_email', user.email.trim())
      .eq('hidden_for_candidate', false)
      .order('created_at', { ascending: false });

    setLoading(false);

    if (invError) {
      setErrorMsg('Ø®Ø·Ø§ Ø¯Ø± Ø¯Ø±ÛŒØ§ÙØª Ù„ÛŒØ³Øª Ø¯Ø¹ÙˆØªâ€ŒÙ‡Ø§: ' + invError.message);
      return;
    }

    const formatted: SimpleCandidateChallenge[] = ((invData ?? []) as RawCandidateInvitation[]).map(
      (row) => {
        const meta = extractScenarioMeta(row.scenarios);
        return {
          id: row.id,
          title: meta.title,
          organization_name: meta.organization_name,
          expires_at: row.expires_at,
          hidden_for_candidate: Boolean(row.hidden_for_candidate),
        };
      }
    );

    setCandidateChallenges(formatted);
  }, [canManageScenarios, router, supabase]);

  useEffect(() => {
    if (roleLoading) return;
    loadScenarios();
  }, [loadScenarios, roleLoading]);

  const handleHideCandidateChallenge = async (invitationId: string) => {
    setErrorMsg(null);
    setActionMsg(null);

    const { error } = await supabase
      .from('challenge_invitations')
      .update({ hidden_for_candidate: true })
      .eq('id', invitationId);

    if (error) {
      setErrorMsg('Ø®Ø·Ø§ Ø¯Ø± Ø­Ø°Ù Ú†Ø§Ù„Ø´ Ø§Ø² Ù„ÛŒØ³Øª: ' + error.message);
      return;
    }

    setCandidateChallenges((prev) => prev.filter((item) => item.id !== invitationId));
    setActionMsg('Ú†Ø§Ù„Ø´ Ø§Ø² Ù„ÛŒØ³Øª Ø´Ù…Ø§ Ø­Ø°Ù Ø´Ø¯.');
  };

  const handleOpenCandidateChallenge = (item: SimpleCandidateChallenge) => {
    router.push(`/challenge/${item.id}`);
  };

  const openEditModal = (e: React.MouseEvent, item: ScenarioItem) => {
    e.stopPropagation();
    setActionMsg(null);
    setErrorMsg(null);
    setEditingScenario(item);
    setEditTitle(item.title || '');
    setEditCategory(item.category || '');
    setEditDifficulty(item.difficulty || '');
    setEditDuration(item.duration_minutes ?? 60);
    setEditProblemStatement(item.problem_statement || '');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingScenario) return;

    if (!editTitle.trim()) {
      setErrorMsg('Ø¹Ù†ÙˆØ§Ù† Ú†Ø§Ù„Ø´ Ø§Ù„Ø²Ø§Ù…ÛŒ Ø§Ø³Øª.');
      return;
    }

    setSavingEdit(true);
    setErrorMsg(null);
    setActionMsg(null);

    const payload = {
      title: editTitle.trim(),
      category: editCategory.trim() || 'Ø¹Ù…ÙˆÙ…ÛŒ',
      difficulty: editDifficulty.trim() || null,
      duration_minutes: Number(editDuration) > 0 ? Number(editDuration) : 60,
      problem_statement: editProblemStatement.trim() || null,
    };

    const { error } = await supabase
      .from('scenarios')
      .update(payload)
      .eq('id', editingScenario.id);

    setSavingEdit(false);

    if (error) {
      setErrorMsg('Ø®Ø·Ø§ Ø¯Ø± ÙˆÛŒØ±Ø§ÛŒØ´ Ú†Ø§Ù„Ø´: ' + error.message);
      return;
    }

    setScenarios((prev) =>
      prev.map((s) => (s.id === editingScenario.id ? { ...s, ...payload } : s))
    );
    setEditingScenario(null);
    setActionMsg('Ú†Ø§Ù„Ø´ Ø¨Ø§ Ù…ÙˆÙÙ‚ÛŒØª ÙˆÛŒØ±Ø§ÛŒØ´ Ø´Ø¯.');
  };

  const handleDeleteScenario = async (e: React.MouseEvent, item: ScenarioItem) => {
    e.stopPropagation();
    setErrorMsg(null);
    setActionMsg(null);

    const confirmed = window.confirm(
      `Ø¢ÛŒØ§ Ø§Ø² Ø­Ø°Ù Ú†Ø§Ù„Ø´ Â«${item.title}Â» Ù…Ø·Ù…Ø¦Ù† Ù‡Ø³ØªÛŒØ¯ØŸ Ø§ÛŒÙ† Ø¹Ù…Ù„ÛŒØ§Øª Ù‚Ø§Ø¨Ù„ Ø¨Ø§Ø²Ú¯Ø´Øª Ù†ÛŒØ³Øª.`
    );
    if (!confirmed) return;

    setDeletingId(item.id);

    const { error } = await supabase
      .from('scenarios')
      .delete()
      .eq('id', item.id);

    setDeletingId(null);

    if (error) {
      if (error.code === '23503') {
        setErrorMsg(
          'Ø§ÛŒÙ† Ú†Ø§Ù„Ø´ Ø¯Ø§Ø±Ø§ÛŒ Ø¯Ø¹ÙˆØªâ€ŒÙ†Ø§Ù…Ù‡ ÛŒØ§ ØªÙ„Ø§Ø´ Ø«Ø¨Øªâ€ŒØ´Ø¯Ù‡ Ø§Ø³Øª Ùˆ Ø§Ù…Ú©Ø§Ù† Ø­Ø°Ù Ù…Ø³ØªÙ‚ÛŒÙ… Ø¢Ù† ÙˆØ¬ÙˆØ¯ Ù†Ø¯Ø§Ø±Ø¯. Ø§Ø¨ØªØ¯Ø§ Ù…ÙˆØ§Ø±Ø¯ ÙˆØ§Ø¨Ø³ØªÙ‡ Ø±Ø§ Ø­Ø°Ù Ú©Ù†ÛŒØ¯.'
        );
      } else {
        setErrorMsg('Ø®Ø·Ø§ Ø¯Ø± Ø­Ø°Ù Ú†Ø§Ù„Ø´: ' + error.message);
      }
      return;
    }

    setScenarios((prev) => prev.filter((s) => s.id !== item.id));
    setActionMsg('Ú†Ø§Ù„Ø´ Ø¨Ø§ Ù…ÙˆÙÙ‚ÛŒØª Ø­Ø°Ù Ø´Ø¯.');
  };

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
            <FolderKanban className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              {canManageScenarios ? 'Ú†Ø§Ù„Ø´â€ŒÙ‡Ø§ Ùˆ Ø³Ù†Ø§Ø±ÛŒÙˆÙ‡Ø§ÛŒ Ø³Ù†Ø¬Ø´' : 'Ú†Ø§Ù„Ø´â€ŒÙ‡Ø§ÛŒ Ù…Ù†'}
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              {canManageScenarios
                ? 'ÛŒÚ© Ø³Ù†Ø§Ø±ÛŒÙˆ Ø±Ø§ Ø§Ù†ØªØ®Ø§Ø¨ Ú©Ù†ÛŒØ¯ ØªØ§ ÙˆØ§Ø±Ø¯ Ù…Ø­ÛŒØ· Ø­Ù„ Ù…Ø³Ø¦Ù„Ù‡ Ùˆ Ø§Ø±Ø³Ø§Ù„ Ú¯Ø²Ø§Ø±Ø´ Ø´ÙˆÛŒØ¯'
                : 'Ú†Ø§Ù„Ø´â€ŒÙ‡Ø§ÛŒ ÙØ¹Ø§Ù„ Ùˆ Ø¯Ø± Ù…Ù‡Ù„Øª Ù…Ù‚Ø±Ø± Ø¨Ø±Ø§ÛŒ Ø´Ù…Ø§'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {canManageScenarios && (
            <button
              type="button"
              onClick={() => router.push('/challenges/new')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Ø³Ø§Ø®Øª Ú†Ø§Ù„Ø´ Ø¬Ø¯ÛŒØ¯</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => router.push('/dashboard')}
            className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <span>Ø¨Ø§Ø²Ú¯Ø´Øª Ø¨Ù‡ Ø¯Ø§Ø´Ø¨ÙˆØ±Ø¯</span>
            <ArrowLeft className="w-4 h-4" />
          </button>

          <LogoutButton />
        </div>
      </div>

      {actionMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-sm">
          {actionMsg}
        </div>
      )}

      {(loading || roleLoading) && (
        <div className="py-12 text-center text-slate-500">Ø¯Ø± Ø­Ø§Ù„ Ø¨Ø§Ø±Ú¯Ø°Ø§Ø±ÛŒ Ú†Ø§Ù„Ø´â€ŒÙ‡Ø§...</div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-sm">
          {errorMsg}
        </div>
      )}

      {/* Ù†Ù…Ø§ÛŒ Ú©Ø§Ø±Ø¬Ùˆ: Ù„ÛŒØ³Øª Ø³Ø§Ø¯Ù‡ Ø¨Ø§ ØªØ§ÛŒÙ… Ø§Ù†Ù‚Ø¶Ø§ Ùˆ Ø¯Ú©Ù…Ù‡ Ø­Ø°Ù */}
      {!loading && !roleLoading && !errorMsg && !canManageScenarios && (
        <SimpleCandidateChallengeList
          items={candidateChallenges}
          onOpenChallenge={handleOpenCandidateChallenge}
          onHideChallenge={handleHideCandidateChallenge}
        />
      )}

      {/* Ù†Ù…Ø§ÛŒ Ù…Ø¯ÛŒØ±/Ø³Ø§Ø²Ù…Ø§Ù†/Ø¯Ø§ÙˆØ±: Ù…Ø¯ÛŒØ±ÛŒØª Ø³Ù†Ø§Ø±ÛŒÙˆÙ‡Ø§ */}
      {!loading && !roleLoading && !errorMsg && canManageScenarios && scenarios.length === 0 && (
        <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 text-slate-500 text-sm space-y-3">
          <p>Ù‡ÛŒÚ† Ø³Ù†Ø§Ø±ÛŒÙˆÛŒÛŒ Ø¯Ø± Ø¯ÛŒØªØ§Ø¨ÛŒØ³ Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.</p>
          <button
            type="button"
            onClick={() => router.push('/challenges/new')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Ø§ÙˆÙ„ÛŒÙ† Ú†Ø§Ù„Ø´ Ø±Ø§ Ø¨Ø³Ø§Ø²ÛŒØ¯</span>
          </button>
        </div>
      )}

      {!loading && !roleLoading && canManageScenarios && scenarios.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {scenarios.map((item) => (
            <div
              key={item.id}
              onClick={() => router.push(`/challenges/${item.id}`)}
              className="cursor-pointer bg-white hover:border-indigo-300 hover:shadow-md transition rounded-2xl p-5 border border-slate-200 shadow-2xs flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold px-3 py-1 rounded-full bg-indigo-50 text-indigo-700">
                    {item.category || 'Ø¹Ù…ÙˆÙ…ÛŒ'}
                  </span>

                  <div className="flex items-center gap-1.5">
                    {item.difficulty && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                        <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                        <span>{item.difficulty}</span>
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={(e) => openEditModal(e, item)}
                      title="ÙˆÛŒØ±Ø§ÛŒØ´ Ú†Ø§Ù„Ø´"
                      className="p-1.5 rounded-lg text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 transition cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === item.id}
                      onClick={(e) => handleDeleteScenario(e, item)}
                      title="Ø­Ø°Ù Ú†Ø§Ù„Ø´"
                      className="p-1.5 rounded-lg text-slate-600 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-50 transition cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <h2 className="text-lg font-bold text-slate-900">{item.title}</h2>

                {item.problem_statement && (
                  <p className="text-sm text-slate-600 line-clamp-3 leading-6">
                    {item.problem_statement}
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-slate-400" />
                  <span>Ù…Ù‡Ù„Øª: {item.duration_minutes ?? 60} Ø¯Ù‚ÛŒÙ‚Ù‡</span>
                </span>
                <span className="font-semibold text-indigo-600">Ù…Ø´Ø§Ù‡Ø¯Ù‡ Ùˆ Ø´Ø±ÙˆØ¹ â†</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Ù…ÙˆØ¯Ø§Ù„ ÙˆÛŒØ±Ø§ÛŒØ´ Ú†Ø§Ù„Ø´ */}
      {editingScenario && (
        <div
          onClick={() => setEditingScenario(null)}
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-2xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-bold text-slate-900">ÙˆÛŒØ±Ø§ÛŒØ´ Ú†Ø§Ù„Ø´</h3>
              <button
                type="button"
                onClick={() => setEditingScenario(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Ø¹Ù†ÙˆØ§Ù† Ú†Ø§Ù„Ø´
                </label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Ø¯Ø³ØªÙ‡â€ŒØ¨Ù†Ø¯ÛŒ
                  </label>
                  <input
                    type="text"
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Ø³Ø·Ø­ Ø¯Ø´ÙˆØ§Ø±ÛŒ
                  </label>
                  <input
                    type="text"
                    value={editDifficulty}
                    onChange={(e) => setEditDifficulty(e.target.value)}
                    placeholder="Ù…Ø«Ù„Ø§Ù‹ Ù…ØªÙˆØ³Ø·"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Ù…Ø¯Øª (Ø¯Ù‚ÛŒÙ‚Ù‡)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={editDuration}
                    onChange={(e) => setEditDuration(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Ø´Ø±Ø­ Ù…Ø³Ø¦Ù„Ù‡
                </label>
                <textarea
                  rows={4}
                  value={editProblemStatement}
                  onChange={(e) => setEditProblemStatement(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingScenario(null)}
                  className="px-4 py-2 rounded-xl text-xs sm:text-sm font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Ø§Ù†ØµØ±Ø§Ù
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white cursor-pointer"
                >
                  {savingEdit ? 'Ø¯Ø± Ø­Ø§Ù„ Ø°Ø®ÛŒØ±Ù‡...' : 'Ø°Ø®ÛŒØ±Ù‡ ØªØºÛŒÛŒØ±Ø§Øª'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
