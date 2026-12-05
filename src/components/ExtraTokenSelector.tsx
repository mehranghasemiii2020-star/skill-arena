<<<<<<< HEAD
'use client';

import { useState } from 'react';
import { Coins, Minus, Plus } from 'lucide-react';

export const TOKEN_PRICE_TOMAN = 50_000;
const QUICK_AMOUNTS = [1, 5, 10, 20];

interface ExtraTokenSelectorProps {
  currentExtraTokens?: number;
  loading?: boolean;
  onConfirmPurchase: (tokenCount: number, totalToman: number) => Promise<void> | void;
}

export function ExtraTokenSelector({
  currentExtraTokens = 0,
  loading = false,
  onConfirmPurchase,
}: ExtraTokenSelectorProps) {
  const [tokenCount, setTokenCount] = useState<number>(5);

  const safeCount = Math.max(1, Math.floor(tokenCount) || 1);
  const totalToman = safeCount * TOKEN_PRICE_TOMAN;

  function updateCount(nextValue: number) {
    setTokenCount(Math.max(1, Math.min(500, Math.floor(nextValue) || 1)));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    await onConfirmPurchase(safeCount, totalToman);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5 shadow-2xs"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Coins className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">خرید توکن دعوت اضافه</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              هر توکن: {TOKEN_PRICE_TOMAN.toLocaleString('fa-IR')} تومان
            </p>
          </div>
        </div>

        <span className="text-xs font-medium px-3 py-1 rounded-full bg-slate-100 text-slate-700">
          موجودی فعلی: {currentExtraTokens.toLocaleString('fa-IR')} توکن
        </span>
      </div>

      {/* انتخاب سریع تعداد توکن */}
      <div className="space-y-2">
        <span className="block text-xs font-semibold text-slate-700">انتخاب سریع</span>
        <div className="grid grid-cols-4 gap-2">
          {QUICK_AMOUNTS.map((preset) => {
            const isSelected = safeCount === preset;
            return (
              <button
                key={preset}
                type="button"
                onClick={() => updateCount(preset)}
                className={`py-2 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  isSelected
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {preset.toLocaleString('fa-IR')} توکن
              </button>
            );
          })}
        </div>
      </div>

      {/* کنترل دستی تعداد با + و - یا تایپ مستقیم */}
      <div className="space-y-2">
        <label
          htmlFor="extra-token-count"
          className="block text-xs font-semibold text-slate-700"
        >
          تعداد توکن دلخواه
        </label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => updateCount(safeCount - 1)}
            aria-label="کاهش تعداد توکن"
            className="w-10 h-10 rounded-xl border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 transition cursor-pointer"
          >
            <Minus className="w-4 h-4" />
          </button>

          <input
            id="extra-token-count"
            type="number"
            min={1}
            max={500}
            value={tokenCount}
            onChange={(e) => setTokenCount(Number(e.target.value))}
            className="w-full h-10 rounded-xl border border-slate-300 px-3 text-center text-sm font-bold text-slate-900 focus:outline-none focus:border-indigo-500"
          />

          <button
            type="button"
            onClick={() => updateCount(safeCount + 1)}
            aria-label="افزایش تعداد توکن"
            className="w-10 h-10 rounded-xl border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* خلاصه محاسبه مبلغ کل */}
      <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 flex items-center justify-between gap-4">
        <div className="text-xs text-slate-600 space-y-1">
          <div>
            تعداد انتخاب‌شده: <strong className="text-slate-900">{safeCount.toLocaleString('fa-IR')}</strong> توکن
          </div>
          <div>نرخ هر توکن: {TOKEN_PRICE_TOMAN.toLocaleString('fa-IR')} تومان</div>
        </div>

        <div className="text-left">
          <span className="block text-[11px] text-slate-500">مبلغ قابل پرداخت</span>
          <span className="text-base font-extrabold text-indigo-600">
            {totalToman.toLocaleString('fa-IR')} تومان
          </span>
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-bold transition cursor-pointer"
      >
        {loading
          ? 'در حال انتقال به پرداخت...'
          : `پرداخت ${totalToman.toLocaleString('fa-IR')} تومان`}
      </button>
    </form>
  );
=======
'use client';

import { useState } from 'react';
import { Coins, Minus, Plus } from 'lucide-react';

export const TOKEN_PRICE_TOMAN = 50_000;
const QUICK_AMOUNTS = [1, 5, 10, 20];

interface ExtraTokenSelectorProps {
  currentExtraTokens?: number;
  loading?: boolean;
  onConfirmPurchase: (tokenCount: number, totalToman: number) => Promise<void> | void;
}

export function ExtraTokenSelector({
  currentExtraTokens = 0,
  loading = false,
  onConfirmPurchase,
}: ExtraTokenSelectorProps) {
  const [tokenCount, setTokenCount] = useState<number>(5);

  const safeCount = Math.max(1, Math.floor(tokenCount) || 1);
  const totalToman = safeCount * TOKEN_PRICE_TOMAN;

  function updateCount(nextValue: number) {
    setTokenCount(Math.max(1, Math.min(500, Math.floor(nextValue) || 1)));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    await onConfirmPurchase(safeCount, totalToman);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5 shadow-2xs"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Coins className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">خرید توکن دعوت اضافه</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              هر توکن: {TOKEN_PRICE_TOMAN.toLocaleString('fa-IR')} تومان
            </p>
          </div>
        </div>

        <span className="text-xs font-medium px-3 py-1 rounded-full bg-slate-100 text-slate-700">
          موجودی فعلی: {currentExtraTokens.toLocaleString('fa-IR')} توکن
        </span>
      </div>

      {/* انتخاب سریع تعداد توکن */}
      <div className="space-y-2">
        <span className="block text-xs font-semibold text-slate-700">انتخاب سریع</span>
        <div className="grid grid-cols-4 gap-2">
          {QUICK_AMOUNTS.map((preset) => {
            const isSelected = safeCount === preset;
            return (
              <button
                key={preset}
                type="button"
                onClick={() => updateCount(preset)}
                className={`py-2 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  isSelected
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {preset.toLocaleString('fa-IR')} توکن
              </button>
            );
          })}
        </div>
      </div>

      {/* کنترل دستی تعداد با + و - یا تایپ مستقیم */}
      <div className="space-y-2">
        <label
          htmlFor="extra-token-count"
          className="block text-xs font-semibold text-slate-700"
        >
          تعداد توکن دلخواه
        </label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => updateCount(safeCount - 1)}
            aria-label="کاهش تعداد توکن"
            className="w-10 h-10 rounded-xl border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 transition cursor-pointer"
          >
            <Minus className="w-4 h-4" />
          </button>

          <input
            id="extra-token-count"
            type="number"
            min={1}
            max={500}
            value={tokenCount}
            onChange={(e) => setTokenCount(Number(e.target.value))}
            className="w-full h-10 rounded-xl border border-slate-300 px-3 text-center text-sm font-bold text-slate-900 focus:outline-none focus:border-indigo-500"
          />

          <button
            type="button"
            onClick={() => updateCount(safeCount + 1)}
            aria-label="افزایش تعداد توکن"
            className="w-10 h-10 rounded-xl border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* خلاصه محاسبه مبلغ کل */}
      <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 flex items-center justify-between gap-4">
        <div className="text-xs text-slate-600 space-y-1">
          <div>
            تعداد انتخاب‌شده: <strong className="text-slate-900">{safeCount.toLocaleString('fa-IR')}</strong> توکن
          </div>
          <div>نرخ هر توکن: {TOKEN_PRICE_TOMAN.toLocaleString('fa-IR')} تومان</div>
        </div>

        <div className="text-left">
          <span className="block text-[11px] text-slate-500">مبلغ قابل پرداخت</span>
          <span className="text-base font-extrabold text-indigo-600">
            {totalToman.toLocaleString('fa-IR')} تومان
          </span>
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-bold transition cursor-pointer"
      >
        {loading
          ? 'در حال انتقال به پرداخت...'
          : `پرداخت ${totalToman.toLocaleString('fa-IR')} تومان`}
      </button>
    </form>
  );
>>>>>>> 485f749d0654fce5897d5af2782a18867abc169a
}