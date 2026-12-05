'use client';

import { useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Plus,
  Trash2,
  FolderPlus,
  CheckCircle2,
  ListChecks,
  Briefcase,
} from 'lucide-react';
import { useUserRole } from '@/hooks/useUserRole';
import { LogoutButton } from '@/components/LogoutButton';
import { JOB_ROLES } from '@/data/jobRoles';

interface DraftCriterion {
  id: string;
  title: string;
  max_score: number;
  guide_text: string;
}

export default function NewChallengePage() {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();
  const { isReviewer, loading: roleLoading } = useUserRole();

  const [selectedRoleKey, setSelectedRoleKey] = useState<string>('');
  const [customRoleTitle, setCustomRoleTitle] = useState<string>('');

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('تحلیل داده');
  const [difficulty, setDifficulty] = useState('متوسط');
  const [durationMinutes, setDurationMinutes] = useState<number>(60);
  const [datasetUrl, setDatasetUrl] = useState('');
  const [problemStatement, setProblemStatement] = useState('');
  const [allowPortfolioUpload, setAllowPortfolioUpload] = useState<boolean>(false);
  const [portfolioRequired, setPortfolioRequired] = useState<boolean>(false);

  const [criteria, setCriteria] = useState<DraftCriterion[]>([
    {
      id: 'crit-1',
      title: 'دقت تحلیل و استدلال',
      max_score: 40,
      guide_text: 'بررسی صحت فرضیات، استفاده منطقی از داده‌ها و پرهیز از خطاهای رایج',
    },
    {
      id: 'crit-2',
      title: 'راهکار عملی و ارائه گزارش',
      max_score: 60,
      guide_text: 'شفافیت ساختار گزارش، اولویت‌بندی اقدامات و قابلیت اجرا در کسب‌وکار',
    },
  ]);

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!roleLoading && !isReviewer) {
      router.replace('/challenges');
    }
  }, [isReviewer, roleLoading, router]);

  const totalMaxScore = useMemo(() => {
    return criteria.reduce((sum, item) => sum + (Number(item.max_score) || 0), 0);
  }, [criteria]);

  const finalTargetRole = useMemo(() => {
    if (selectedRoleKey === 'other') {
      return customRoleTitle.trim();
    }
    return JOB_ROLES.find((r) => r.value === selectedRoleKey)?.label ?? '';
  }, [selectedRoleKey, customRoleTitle]);

  const handleRoleChange = (nextKey: string) => {
    setSelectedRoleKey(nextKey);

    if (nextKey !== 'other') {
      setCustomRoleTitle('');
    }

    const matched = JOB_ROLES.find((r) => r.value === nextKey);
    if (matched && nextKey !== 'other') {
      setCategory(matched.defaultCategory);
      if (matched.suggestPortfolio) {
        setAllowPortfolioUpload(true);
      }
    }
  };

  const handleAddCriterion = () => {
    setCriteria((prev) => [
      ...prev,
      {
        id: `crit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: '',
        max_score: 20,
        guide_text: '',
      },
    ]);
  };

  const handleRemoveCriterion = (id: string) => {
    if (criteria.length <= 1) return;
    setCriteria((prev) => prev.filter((item) => item.id !== id));
  };

  const handleCriterionChange = (
    id: string,
    field: keyof Omit<DraftCriterion, 'id'>,
    value: string | number
  ) => {
    setCriteria((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        if (field === 'max_score') {
          const parsed = Number(value);
          return { ...item, max_score: Number.isNaN(parsed) ? 0 : Math.max(1, parsed) };
        }
        return { ...item, [field]: value };
      })
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isReviewer) return;

    setErrorMsg(null);

    if (!selectedRoleKey) {
      setErrorMsg('لطفاً شغل هدف را از منوی کشویی انتخاب کنید.');
      return;
    }

    if (selectedRoleKey === 'other' && !customRoleTitle.trim()) {
      setErrorMsg('لطفاً عنوان شغل دلخواه را وارد کنید.');
      return;
    }

    const trimmedTitle = title.trim();
    const trimmedProblem = problemStatement.trim();

    if (!trimmedTitle || !trimmedProblem) {
      setErrorMsg('لطفاً عنوان چالش و صورت مسئله را وارد کنید.');
      return;
    }

    const validCriteria = criteria
      .map((c, index) => ({
        title: c.title.trim(),
        max_score: Number(c.max_score) || 0,
        guide_text: c.guide_text.trim() || null,
        sort_order: index + 1,
      }))
      .filter((c) => c.title.length > 0 && c.max_score > 0);

    if (validCriteria.length === 0) {
      setErrorMsg('حداقل یک معیار نمره‌دهی با عنوان و امتیاز معتبر (بزرگ‌تر از صفر) وارد کنید.');
      return;
    }

    setSaving(true);

    try {
      const { data: createdScenario, error: scenarioErr } = await supabase
        .from('scenarios')
        .insert({
          title: trimmedTitle,
          target_role: finalTargetRole || null,
          category: category.trim() || 'عمومی',
          difficulty: difficulty.trim() || 'متوسط',
          duration_minutes: Number(durationMinutes) || 60,
          dataset_url: datasetUrl.trim() || null,
          problem_statement: trimmedProblem,
          allow_portfolio_upload: allowPortfolioUpload,
          portfolio_required: allowPortfolioUpload ? portfolioRequired : false,
        })
        .select('id')
        .single();

      if (scenarioErr || !createdScenario) {
        throw new Error(scenarioErr?.message || 'خطا در ایجاد سناریو');
      }

      const rowsToInsert = validCriteria.map((c) => ({
        scenario_id: createdScenario.id,
        title: c.title,
        max_score: c.max_score,
        guide_text: c.guide_text,
        sort_order: c.sort_order,
      }));

      const { error: criteriaErr } = await supabase
        .from('rubric_criteria')
        .insert(rowsToInsert);

      if (criteriaErr) {
        throw new Error(criteriaErr.message);
      }

      router.replace(`/challenges/${createdScenario.id}`);
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'خطای نامشخص در ذخیره چالش';
      setErrorMsg(msg);
      setSaving(false);
    }
  };

  if (roleLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-600">
        در حال بررسی دسترسی...
      </div>
    );
  }

  if (!isReviewer) {
    return null;
  }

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

      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs">
          <FolderPlus className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">ساخت سناریو و چالش جدید</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            ابتدا شغل مورد نظر را انتخاب کنید و سپس مشخصات چالش و معیارهای نمره‌دهی را بنویسید
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-indigo-600" />
            <h2 className="text-lg font-bold text-slate-900">۱. انتخاب شغل هدف</h2>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                شغل مورد نظر برای جذب نیرو *
              </label>
              <select
                required
                value={selectedRoleKey}
                onChange={(e) => handleRoleChange(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-sm text-slate-800"
              >
                <option value="">انتخاب کنید...</option>
                {JOB_ROLES.map((role) => (
                  <option key={role.value} value={role.value}>
                    {role.label}
                  </option>
                ))}
              </select>
            </div>

            {selectedRoleKey === 'other' && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  عنوان شغل دلخواه *
                </label>
                <input
                  type="text"
                  required
                  value={customRoleTitle}
                  onChange={(e) => setCustomRoleTitle(e.target.value)}
                  placeholder="مثلاً: کارشناس محصول، توسعه‌دهنده موبایل، مدیر عملیات..."
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                />
              </div>
            )}
          </div>
        </section>

        <section className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <h2 className="text-lg font-bold text-slate-900">۲. اطلاعات اصلی سناریو</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">
                عنوان چالش *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: تحلیل نرخ ریزش کاربران و پیشنهاد کمپین بازگشت"
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                دسته‌بندی / حوزه شغلی
              </label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="مثال: تحلیل داده، محصول، بک‌اند"
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                سطح دشواری
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
              >
                <option value="آسان">آسان</option>
                <option value="متوسط">متوسط</option>
                <option value="پیشرفته">پیشرفته</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                مهلت انجام (دقیقه)
              </label>
              <input
                type="number"
                min={5}
                max={1440}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value) || 60)}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                لینک دیتاست یا فایل ضمیمه (اختیاری)
              </label>
              <input
                type="url"
                value={datasetUrl}
                onChange={(e) => setDatasetUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              صورت مسئله و دستورالعمل کارجو *
            </label>
            <textarea
              rows={6}
              required
              value={problemStatement}
              onChange={(e) => setProblemStatement(e.target.value)}
              placeholder="شرح دقیق مسئله کسب‌وکار، خروجی مورد انتظار و محدودیت‌ها را بنویسید..."
              className="w-full p-3.5 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-2.5">
            <label className="flex items-center gap-2.5 text-sm font-medium text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={allowPortfolioUpload}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setAllowPortfolioUpload(checked);
                  if (!checked) setPortfolioRequired(false);
                }}
                className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span>امکان بارگذاری فایل نمونه‌کار و لینک توسط کارجو فعال باشد</span>
            </label>

            {allowPortfolioUpload && (
              <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 pr-6 cursor-pointer">
                <input
                  type="checkbox"
                  checked={portfolioRequired}
                  onChange={(e) => setPortfolioRequired(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span>ارسال نمونه‌کار (فایل یا لینک) برای ثبت نهایی چالش اجباری باشد</span>
              </label>
            )}
          </div>
        </section>

        <section className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ListChecks className="w-5 h-5 text-indigo-600" />
              <h2 className="text-lg font-bold text-slate-900">۳. معیارهای نمره‌دهی (Rubric)</h2>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs font-bold px-3.5 py-1.5 rounded-xl bg-indigo-50 text-indigo-700">
                مجموع سقف امتیاز: {totalMaxScore}
              </span>
              <button
                type="button"
                onClick={handleAddCriterion}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>افزودن معیار</span>
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {criteria.map((criterion, idx) => (
              <div
                key={criterion.id}
                className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-500">معیار #{idx + 1}</span>
                  {criteria.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveCriterion(criterion.id)}
                      className="inline-flex items-center gap-1 text-xs text-rose-600 hover:text-rose-700 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>حذف</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <div className="md:col-span-3">
                    <input
                      type="text"
                      value={criterion.title}
                      onChange={(e) =>
                        handleCriterionChange(criterion.id, 'title', e.target.value)
                      }
                      placeholder="عنوان معیار (مثال: کیفیت کد و معماری)"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <input
                      type="number"
                      min={1}
                      max={1000}
                      value={criterion.max_score}
                      onChange={(e) =>
                        handleCriterionChange(criterion.id, 'max_score', e.target.value)
                      }
                      placeholder="حداکثر امتیاز"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-sm text-center font-semibold outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <input
                  type="text"
                  value={criterion.guide_text}
                  onChange={(e) =>
                    handleCriterionChange(criterion.id, 'guide_text', e.target.value)
                  }
                  placeholder="راهنمای کوتاه داور برای نمره‌دهی به این معیار (اختیاری)"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-xs outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            ))}
          </div>
        </section>

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-sm">
            {errorMsg}
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-6 py-3 rounded-xl inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>{saving ? 'در حال انتشار چالش...' : 'انتشار چالش و معیارها'}</span>
        </button>
      </form>
    </div>
  );
}
