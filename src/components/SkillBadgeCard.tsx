'use client';

import { useState } from 'react';
import { Award, Check, Copy, Printer, ShieldCheck } from 'lucide-react';

export interface SkillBadgeData {
  attemptId: string;
  candidateName: string;
  challengeTitle: string;
  organizationName?: string | null;
  totalScore?: number | null;
  completedAt?: string | null;
  status?: string | null;
}

export function SkillBadgeCard({ badge }: { badge: SkillBadgeData }) {
  const [copied, setCopied] = useState(false);

  const formattedDate = badge.completedAt
    ? new Date(badge.completedAt).toLocaleDateString('fa-IR')
    : new Date().toLocaleDateString('fa-IR');

  const scoreText =
    typeof badge.totalScore === 'number' && !Number.isNaN(badge.totalScore)
      ? `${badge.totalScore} از ۱۰۰`
      : 'تکمیل و تأییدشده';

  async function handleCopyLink() {
    try {
      const shareUrl = window.location.href;
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden print:shadow-none print:border-slate-300">
        <div className="bg-gradient-to-l from-indigo-600 via-indigo-700 to-slate-900 px-6 py-7 text-white flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center">
              <Award className="w-6 h-6 text-amber-300" />
            </div>
            <div>
              <p className="text-xs text-indigo-200">گواهی تأیید مهارت</p>
              <h1 className="text-lg font-extrabold mt-0.5">نشان مهارت چالش</h1>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 text-xs font-semibold">
            <ShieldCheck className="w-4 h-4" />
            <span>معتبر</span>
          </span>
        </div>

        <div className="p-6 sm:p-8 space-y-6 text-right" dir="rtl">
          <div className="space-y-2">
            <p className="text-xs text-slate-500">این گواهی تقدیم می‌شود به:</p>
            <h2 className="text-2xl font-black text-slate-900">{badge.candidateName}</h2>
          </div>

          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-2">
            <p className="text-xs text-slate-500">بابت تکمیل موفقیت‌آمیز چالش:</p>
            <p className="text-base font-bold text-indigo-700">{badge.challengeTitle}</p>
            {badge.organizationName && (
              <p className="text-xs text-slate-600">سازمان / شرکت: {badge.organizationName}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-2xl border border-slate-200 p-3.5">
              <span className="text-slate-400 block mb-1">امتیاز ثبت‌شده</span>
              <span className="text-sm font-bold text-slate-900">{scoreText}</span>
            </div>

            <div className="rounded-2xl border border-slate-200 p-3.5">
              <span className="text-slate-400 block mb-1">تاریخ ثبت</span>
              <span className="text-sm font-bold text-slate-900">{formattedDate}</span>
            </div>

            <div className="rounded-2xl border border-slate-200 p-3.5">
              <span className="text-slate-400 block mb-1">کد پیگیری تلاش</span>
              <span className="text-xs font-mono font-semibold text-slate-700 break-all">
                {badge.attemptId}
              </span>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 print:hidden">
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'لینک گواهی کپی شد' : 'کپی لینک گواهی'}</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition"
            >
              <Printer className="w-4 h-4" />
              <span>چاپ / ذخیره PDF</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}