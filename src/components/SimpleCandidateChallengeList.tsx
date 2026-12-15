'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Trash2 } from 'lucide-react';

export interface SimpleCandidateChallenge {
  id: string;
  title: string;
  organization_name?: string | null;
  expires_at?: string | null;
  hidden_for_candidate?: boolean;
  is_completed?: boolean;
  is_in_progress?: boolean;
  attempt_id?: string | null;
  status?: string | null;
}

interface SimpleCandidateChallengeListProps {
  items: SimpleCandidateChallenge[];
  onOpenChallenge: (item: SimpleCandidateChallenge) => void;
  onHideChallenge: (itemId: string) => Promise<void> | void;
}

const COMPLETED_STATUSES = new Set([
  'submitted',
  'completed',
  'evaluated',
  'graded',
  'finished',
  'done',
]);

function isExpired(expiresAt?: string | null): boolean {
  if (!expiresAt) return false;
  const targetTime = new Date(expiresAt).getTime();
  if (Number.isNaN(targetTime)) return false;
  return targetTime <= Date.now();
}

function isChallengeCompleted(item: SimpleCandidateChallenge): boolean {
  if (item.is_completed) return true;
  const normalizedStatus = String(item.status || '').trim().toLowerCase();
  return COMPLETED_STATUSES.has(normalizedStatus);
}

export function SimpleCandidateChallengeList({
  items,
  onOpenChallenge,
  onHideChallenge,
}: SimpleCandidateChallengeListProps) {
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(new Set());
  const [removingId, setRemovingId] = useState<string | null>(null);

  const visibleItems = useMemo(() => {
    return items.filter((item) => {
      if (item.hidden_for_candidate) return false;
      if (hiddenIds.has(item.id)) return false;
      return true;
    });
  }, [items, hiddenIds]);

  async function handleDelete(itemId: string) {
    setRemovingId(itemId);
    setHiddenIds((prev) => {
      const next = new Set(prev);
      next.add(itemId);
      return next;
    });

    try {
      await onHideChallenge(itemId);
    } finally {
      setRemovingId(null);
    }
  }

  if (visibleItems.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
        در حال حاضر چالشی در لیست شما وجود ندارد.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {visibleItems.map((item) => {
        const completed = isChallengeCompleted(item);
        const expired = !completed && isExpired(item.expires_at);
        const inProgress = !completed && !expired && Boolean(item.is_in_progress);

        return (
          <div
            key={item.id}
            className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between gap-4"
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                {inProgress && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[11px] font-medium">
                    در حال انجام
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                {item.organization_name && <span>شرکت: {item.organization_name}</span>}
                {item.expires_at && (
                  <span>
                    مهلت: {new Date(item.expires_at).toLocaleDateString('fa-IR')}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {completed ? (
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
                    تکمیل‌شده
                  </span>
                  {item.attempt_id && (
                    <Link
                      href={`/badges/${item.attempt_id}`}
                      className="px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-semibold hover:bg-indigo-100 transition"
                    >
                      گواهی مهارت
                    </Link>
                  )}
                </div>
              ) : expired ? (
                <span className="px-3 py-1.5 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 text-xs font-semibold">
                  منقضی‌شده
                </span>
              ) : inProgress ? (
                <button
                  type="button"
                  onClick={() => onOpenChallenge(item)}
                  className="px-3.5 py-2 rounded-xl bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 transition"
                >
                  ادامه چالش
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenChallenge(item)}
                  className="px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition"
                >
                  شروع
                </button>
              )}

              <button
                type="button"
                disabled={removingId === item.id}
                onClick={() => handleDelete(item.id)}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>حذف</span>
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}