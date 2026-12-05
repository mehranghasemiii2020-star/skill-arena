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
            <h3 className="text-base font-bold text-slate-900">Ø®Ø±ÛŒØ¯ ØªÙˆÚ©Ù† Ø¯Ø¹ÙˆØª Ø§Ø¶Ø§ÙÙ‡</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Ù‡Ø± ØªÙˆÚ©Ù†: {TOKEN_PRICE_TOMAN.toLocaleString('fa-IR')} ØªÙˆÙ…Ø§Ù†
            </p>
          </div>
        </div>

        <span className="text-xs font-medium px-3 py-1 rounded-full bg-slate-100 text-slate-700">
          Ù…ÙˆØ¬ÙˆØ¯ÛŒ ÙØ¹Ù„ÛŒ: {currentExtraTokens.toLocaleString('fa-IR')} ØªÙˆÚ©Ù†
        </span>
      </div>

      {/* Ø§Ù†ØªØ®Ø§Ø¨ Ø³Ø±ÛŒØ¹ ØªØ¹Ø¯Ø§Ø¯ ØªÙˆÚ©Ù† */}
      <div className="space-y-2">
        <span className="block text-xs font-semibold text-slate-700">Ø§Ù†ØªØ®Ø§Ø¨ Ø³Ø±ÛŒØ¹</span>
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
                {preset.toLocaleString('fa-IR')} ØªÙˆÚ©Ù†
              </button>
            );
          })}
        </div>
      </div>

      {/* Ú©Ù†ØªØ±Ù„ Ø¯Ø³ØªÛŒ ØªØ¹Ø¯Ø§Ø¯ Ø¨Ø§ + Ùˆ - ÛŒØ§ ØªØ§ÛŒÙ¾ Ù…Ø³ØªÙ‚ÛŒÙ… */}
      <div className="space-y-2">
        <label
          htmlFor="extra-token-count"
          className="block text-xs font-semibold text-slate-700"
        >
          ØªØ¹Ø¯Ø§Ø¯ ØªÙˆÚ©Ù† Ø¯Ù„Ø®ÙˆØ§Ù‡
        </label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => updateCount(safeCount - 1)}
            aria-label="Ú©Ø§Ù‡Ø´ ØªØ¹Ø¯Ø§Ø¯ ØªÙˆÚ©Ù†"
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
            aria-label="Ø§ÙØ²Ø§ÛŒØ´ ØªØ¹Ø¯Ø§Ø¯ ØªÙˆÚ©Ù†"
            className="w-10 h-10 rounded-xl border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Ø®Ù„Ø§ØµÙ‡ Ù…Ø­Ø§Ø³Ø¨Ù‡ Ù…Ø¨Ù„Øº Ú©Ù„ */}
      <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 flex items-center justify-between gap-4">
        <div className="text-xs text-slate-600 space-y-1">
          <div>
            ØªØ¹Ø¯Ø§Ø¯ Ø§Ù†ØªØ®Ø§Ø¨â€ŒØ´Ø¯Ù‡: <strong className="text-slate-900">{safeCount.toLocaleString('fa-IR')}</strong> ØªÙˆÚ©Ù†
          </div>
          <div>Ù†Ø±Ø® Ù‡Ø± ØªÙˆÚ©Ù†: {TOKEN_PRICE_TOMAN.toLocaleString('fa-IR')} ØªÙˆÙ…Ø§Ù†</div>
        </div>

        <div className="text-left">
          <span className="block text-[11px] text-slate-500">Ù…Ø¨Ù„Øº Ù‚Ø§Ø¨Ù„ Ù¾Ø±Ø¯Ø§Ø®Øª</span>
          <span className="text-base font-extrabold text-indigo-600">
            {totalToman.toLocaleString('fa-IR')} ØªÙˆÙ…Ø§Ù†
          </span>
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-bold transition cursor-pointer"
      >
        {loading
          ? 'Ø¯Ø± Ø­Ø§Ù„ Ø§Ù†ØªÙ‚Ø§Ù„ Ø¨Ù‡ Ù¾Ø±Ø¯Ø§Ø®Øª...'
          : `Ù¾Ø±Ø¯Ø§Ø®Øª ${totalToman.toLocaleString('fa-IR')} ØªÙˆÙ…Ø§Ù†`}
      </button>
    </form>
  );
}
