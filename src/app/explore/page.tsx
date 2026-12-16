'use client';

import Link from 'next/link';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase';
import {
  ArrowRight,
  Check,
  Clock,
  Compass,
  Filter,
  Layers,
  RotateCcw,
  Search,
  Share2,
  Sparkles,
} from 'lucide-react';

type ExpiryState = 'active' | 'expiring_soon' | 'expired' | 'no_deadline';

interface ExploreChallengeItem {
  id: string;
  title: string;
  field: string;
  difficulty: string;
  durationMinutes: number | null;
  description: string;
  expiresAt: string | null;
  createdAt: string | null;
}

function normalizeField(raw: unknown): string {
  if (typeof raw !== 'string') return 'عمومی و چندرشته‌ای';
  const cleaned = raw.trim();
  return cleaned.length > 0 ? cleaned : 'عمومی و چندرشته‌ای';
}

function classifyExpiry(expiresAt: string | null, nowMs: number | null): ExpiryState {
  if (!expiresAt) return 'no_deadline';
  const targetMs = new Date(expiresAt).getTime();
  if (Number.isNaN(targetMs)) return 'no_deadline';
  if (nowMs === null) return 'active';

  const diffMs = targetMs - nowMs;
  if (diffMs <= 0) return 'expired';

  const threeDaysMs = 3 * 24 * 60 * 60 * 1000;
  if (diffMs <= threeDaysMs) return 'expiring_soon';

  return 'active';
}

function formatDuration(minutes: number | null): string {
  if (!minutes || minutes <= 0) return 'زمان منعطف';
  if (minutes < 60) return `${minutes} دقیقه`;
  const hours = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return rem > 0 ? `${hours} ساعت و ${rem} دقیقه` : `${hours} ساعت`;
}

function ExploreContent() {
  const supabase = useMemo(() => createClient(), []);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [challenges, setChallenges] = useState<ExploreChallengeItem[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedField, setSelectedField] = useState<string>('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('all');
  const [selectedExpiry, setSelectedExpiry] = useState<'all' | ExpiryState>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    setNowMs(Date.now());
  }, []);

  useEffect(() => {
    let active = true;

    async function loadChallenges() {
      setLoading(true);
      setErrorMsg(null);

      // تلاش برای خواندن از جدول scenarios؛ در صورت خطا می‌توان نام جدول را با پروژه هماهنگ کرد
      const { data, error } = await supabase
        .from('scenarios')
        .select('*')
        .order('created_at', { ascending: false });

      if (!active) return;

      if (error) {
        setErrorMsg(error.message || 'خطا در دریافت لیست چالش‌ها.');
        setLoading(false);
        return;
      }

      const rows = (data as Record<string, unknown>[] | null) ?? [];
      const mapped: ExploreChallengeItem[] = rows.map((row, index) => {
        const rawField =
          row.field ?? row.category ?? row.track ?? row.domain ?? 'عمومی و چندرشته‌ای';
        const rawDifficulty = row.difficulty ?? row.level ?? 'متوسط';
        const rawDuration = row.duration_minutes ?? row.duration ?? row.time_limit ?? null;
        const rawExpires = row.expires_at ?? row.deadline ?? null;
        const rawDesc = row.description ?? row.problem_statement ?? row.summary ?? '';

        const parsedDuration =
          rawDuration === null || rawDuration === undefined || Number.isNaN(Number(rawDuration))
            ? null
            : Number(rawDuration);

        return {
          id: String(row.id ?? `challenge-${index}`),
          title: String(row.title ?? 'چالش بدون عنوان'),
          field: normalizeField(rawField),
          difficulty: String(rawDifficulty || 'متوسط'),
          durationMinutes: parsedDuration,
          description: typeof rawDesc === 'string' ? rawDesc : '',
          expiresAt: typeof rawExpires === 'string' && rawExpires.trim() ? rawExpires : null,
          createdAt: typeof row.created_at === 'string' ? row.created_at : null,
        };
      });

      setChallenges(mapped);
      setLoading(false);
    }

    loadChallenges();

    return () => {
      active = false;
    };
  }, [supabase]);

  const availableFields = useMemo(() => {
    const set = new Set<string>();
    for (const item of challenges) {
      set.add(item.field);
    }
    return Array.from(set);
  }, [challenges]);

  const availableDifficulties = useMemo(() => {
    const set = new Set<string>();
    for (const item of challenges) {
      if (item.difficulty.trim()) {
        set.add(item.difficulty.trim());
      }
    }
    return Array.from(set);
  }, [challenges]);

  const filteredChallenges = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return challenges.filter((item) => {
      if (selectedField !== 'all' && item.field !== selectedField) {
        return false;
      }

      if (selectedDifficulty !== 'all' && item.difficulty !== selectedDifficulty) {
        return false;
      }

      if (selectedExpiry !== 'all') {
        const state = classifyExpiry(item.expiresAt, nowMs);
        if (state !== selectedExpiry) {
          return false;
        }
      }

      if (!q) return true;

      const haystack = `${item.title} ${item.field} ${item.difficulty} ${item.description}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [challenges, selectedField, selectedDifficulty, selectedExpiry, searchQuery, nowMs]);

  async function handleCopyShareLink(id: string) {
    if (typeof window === 'undefined') return;
    const shareUrl = `${window.location.origin}/challenges/${id}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedId(id);
      setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 2000);
    } catch {
      // اگر دسترسی کلیپ‌بورد محدود بود، خطای مخرب ایجاد نمی‌کند
    }
  }

  function handleResetFilters() {
    setSearchQuery('');
    setSelectedField('all');
    setSelectedDifficulty('all');
    setSelectedExpiry('all');
  }

  const hasActiveFilter =
    searchQuery.trim().length > 0 ||
    selectedField !== 'all' ||
    selectedDifficulty !== 'all' ||
    selectedExpiry !== 'all';

  return (
    <div dir="rtl" className="min-h-screen bg-slate-50 text-slate-900">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* هدر صفحه اکسپلور */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold">
              <Compass className="w-4 h-4" />
              <span>اکسپلور چالش‌های مهارت‌بان</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
              چالش‌های متناسب با رشته و مهارت خود را پیدا کنید
            </h1>
            <p className="text-sm text-slate-600 max-w-2xl leading-relaxed">
              رشته یا مهارت مورد نظرتان را فیلتر کنید، چالش‌های منتشرشده را بررسی کنید و با یک
              کلیک لینک چالش را برای دیگران به اشتراک بگذارید.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              href="/challenges"
              className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 transition"
            >
              مدیریت و لیست چالش‌ها
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-indigo-600 hover:bg-indigo-700 text-white transition"
            >
              <span>داشبورد</span>
              <ArrowRight className="w-4 h-4 rotate-180" />
            </Link>
          </div>
        </div>

        {/* پنل جستجو و فیلتر رشته */}
        <section className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
            <div className="lg:col-span-6 relative">
              <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="جستجو در عنوان چالش، رشته یا شرح سناریو..."
                className="w-full pr-10 pl-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-indigo-500 focus:outline-none text-sm text-slate-900 transition"
              />
            </div>

            <div className="lg:col-span-3">
              <select
                value={selectedDifficulty}
                onChange={(e) => setSelectedDifficulty(e.target.value)}
                aria-label="فیلتر سطح دشواری"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-indigo-500 focus:outline-none text-sm text-slate-800 transition"
              >
                <option value="all">همه سطوح دشواری</option>
                {availableDifficulties.map((diff) => (
                  <option key={diff} value={diff}>
                    سطح: {diff}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-3">
              <select
                value={selectedExpiry}
                onChange={(e) => setSelectedExpiry(e.target.value as 'all' | ExpiryState)}
                aria-label="فیلتر وضعیت مهلت"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-indigo-500 focus:outline-none text-sm text-slate-800 transition"
              >
                <option value="all">همه وضعیت‌های مهلت</option>
                <option value="active">فعال</option>
                <option value="expiring_soon">نزدیک به اتمام مهلت</option>
                <option value="no_deadline">بدون محدودیت زمانی</option>
                <option value="expired">پایان‌یافته</option>
              </select>
            </div>
          </div>

          {/* چیپ‌های انتخاب رشته */}
          <div className="space-y-2.5 pt-1 border-t border-slate-100">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
                <Filter className="w-3.5 h-3.5 text-indigo-600" />
                <span>فیلتر بر اساس رشته / حوزه تخصصی</span>
              </div>

              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>پاک کردن فیلترها</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedField('all')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                  selectedField === 'all'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                همه رشته‌ها ({challenges.length})
              </button>

              {availableFields.map((field) => {
                const count = challenges.filter((c) => c.field === field).length;
                const active = selectedField === field;
                return (
                  <button
                    key={field}
                    type="button"
                    onClick={() => setSelectedField(field)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                      active
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {field} ({count})
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* خلاصه تعداد نتایج */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-slate-600">
          <div className="inline-flex items-center gap-2 font-semibold">
            <Sparkles className="w-4 h-4 text-indigo-600" />
            <span>
              {loading
                ? 'در حال بارگذاری چالش‌ها...'
                : `${filteredChallenges.length} چالش نمایش داده می‌شود`}
              {selectedField !== 'all' ? ` در رشته «${selectedField}»` : ''}
            </span>
          </div>
        </div>

        {/* وضعیت خطا یا لودینگ یا لیست چالش‌ها */}
        {errorMsg && (
          <div className="p-4 rounded-2xl bg-rose-50 text-rose-700 border border-rose-200 text-sm">
            {errorMsg}
          </div>
        )}

        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-56 rounded-2xl bg-white border border-slate-200 p-6 animate-pulse space-y-3"
              >
                <div className="h-4 w-24 bg-slate-200 rounded" />
                <div className="h-6 w-3/4 bg-slate-200 rounded" />
                <div className="h-16 w-full bg-slate-100 rounded" />
              </div>
            ))}
          </div>
        )}

        {!loading && !errorMsg && filteredChallenges.length === 0 && (
          <div className="bg-white rounded-3xl p-10 border border-slate-200 text-center space-y-3">
            <Layers className="w-10 h-10 text-slate-400 mx-auto" />
            <h2 className="text-lg font-bold text-slate-900">
              چالشی با این فیلترها پیدا نشد
            </h2>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              رشته یا عبارت جستجو را تغییر دهید یا فیلترها را پاک کنید تا همه چالش‌های موجود را
              ببینید.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-2 inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-indigo-600 hover:bg-indigo-700 text-white transition cursor-pointer"
            >
              <span>نمایش همه چالش‌ها</span>
            </button>
          </div>
        )}

        {!loading && !errorMsg && filteredChallenges.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredChallenges.map((item) => {
              const expiryState = classifyExpiry(item.expiresAt, nowMs);
              const isCopied = copiedId === item.id;

              return (
                <article
                  key={item.id}
                  className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:border-indigo-200 transition flex flex-col justify-between space-y-5"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold px-3 py-1 rounded-full bg-indigo-50 text-indigo-700">
                        {item.field}
                      </span>

                      {expiryState === 'expired' ? (
                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700">
                          پایان‌یافته
                        </span>
                      ) : expiryState === 'expiring_soon' ? (
                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800">
                          نزدیک به پایان
                        </span>
                      ) : (
                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                          فعال
                        </span>
                      )}
                    </div>

                    <h2 className="text-lg font-extrabold text-slate-900 leading-snug">
                      {item.title}
                    </h2>

                    <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">
                      {item.description || 'چالش عملی برای سنجش مهارت و توانمندی در این حوزه.'}
                    </p>
                  </div>

                  <div className="space-y-4 pt-3 border-t border-slate-100">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>سطح: {item.difficulty}</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {formatDuration(item.durationMinutes)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        href={`/challenges/${item.id}`}
                        className="flex-1 text-center px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-indigo-600 hover:bg-indigo-700 text-white transition"
                      >
                        مشاهده و شروع چالش
                      </Link>

                      <button
                        type="button"
                        onClick={() => handleCopyShareLink(item.id)}
                        title="کپی لینک اشتراک‌گذاری"
                        className="inline-flex items-center justify-center gap-1 px-3 py-2.5 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 transition cursor-pointer"
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-4 h-4 text-emerald-600" />
                            <span className="text-emerald-700">کپی شد</span>
                          </>
                        ) : (
                          <>
                            <Share2 className="w-4 h-4" />
                            <span>اشتراک</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ExplorePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-slate-600 text-sm">
          در حال بارگذاری صفحه اکسپلور...
        </div>
      }
    >
      <ExploreContent />
    </Suspense>
  );
}