<<<<<<< HEAD
'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Building2,
  Check,
  Coins,
  Copy,
  Gauge,
  ImagePlus,
  Link2,
  Plus,
  Trash2,
} from 'lucide-react';
import { useUserRole } from '@/hooks/useUserRole';
import { getPlanLabel, PlanTier, useOrganizationQuota } from '@/hooks/useOrganizationQuota';
import { LogoutButton } from '@/components/LogoutButton';

interface ScenarioOption {
  id: string;
  title: string;
  category: string;
}

interface InvitationRow {
  id: string;
  token: string;
  scenario_id: string;
  candidate_email: string | null;
  created_at: string;
  expires_at?: string | null;
}

interface QuotaRpcResult {
  allowed: boolean;
  source_used: string;
  remaining_monthly: number;
  remaining_extra_tokens: number;
  message: string;
}

const PLAN_QUOTAS: Record<PlanTier, number> = {
  free: 10,
  starter: 50,
  pro: 250,
  enterprise: 10000,
};

const MAX_LOGO_SIZE_BYTES = 2 * 1024 * 1024;
const DEFAULT_INVITE_EXPIRY_DAYS = 7;

export default function OrganizationPage() {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();
  const { userId, organizationId, isReviewer, loading: roleLoading } = useUserRole();

  const [orgName, setOrgName] = useState('');
  const [newLogoFile, setNewLogoFile] = useState<File | null>(null);
  const [newLogoPreview, setNewLogoPreview] = useState<string | null>(null);

  const [editOrgName, setEditOrgName] = useState('');
  const [currentLogoUrl, setCurrentLogoUrl] = useState<string | null>(null);
  const [editLogoFile, setEditLogoFile] = useState<File | null>(null);
  const [editLogoPreview, setEditLogoPreview] = useState<string | null>(null);
  const [extraTokensBalance, setExtraTokensBalance] = useState<number>(0);

  const [activeOrgId, setActiveOrgId] = useState<string | null>(null);

  const [scenarios, setScenarios] = useState<ScenarioOption[]>([]);
  const [selectedScenarioId, setSelectedScenarioId] = useState('');
  const [candidateEmail, setCandidateEmail] = useState('');
  const [invitations, setInvitations] = useState<InvitationRow[]>([]);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [deletingInviteId, setDeletingInviteId] = useState<string | null>(null);

  const [savingOrg, setSavingOrg] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [updatingPlan, setUpdatingPlan] = useState(false);
  const [creatingInvite, setCreatingInvite] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const effectiveOrgId = activeOrgId ?? organizationId;
  const quota = useOrganizationQuota(effectiveOrgId);

  const loadOrgDetails = useCallback(async () => {
    if (!effectiveOrgId) {
      setCurrentLogoUrl(null);
      setExtraTokensBalance(0);
      return;
    }

    const { data } = await supabase
      .from('organizations')
      .select('name, logo_url, extra_tokens_balance')
      .eq('id', effectiveOrgId)
      .maybeSingle();

    if (!data) return;
    setEditOrgName(String(data.name || ''));
    setCurrentLogoUrl((data.logo_url as string | null) || null);
    setExtraTokensBalance(Number(data.extra_tokens_balance ?? 0));
  }, [effectiveOrgId, supabase]);

  useEffect(() => {
    if (organizationId) {
      setActiveOrgId(organizationId);
    }
  }, [organizationId]);

  useEffect(() => {
    let active = true;

    async function run() {
      if (!active) return;
      await loadOrgDetails();
    }

    run();

    return () => {
      active = false;
    };
  }, [loadOrgDetails]);

  useEffect(() => {
    if (!newLogoFile) {
      setNewLogoPreview(null);
      return;
    }
    const url = URL.createObjectURL(newLogoFile);
    setNewLogoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [newLogoFile]);

  useEffect(() => {
    if (!editLogoFile) {
      setEditLogoPreview(null);
      return;
    }
    const url = URL.createObjectURL(editLogoFile);
    setEditLogoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [editLogoFile]);

  useEffect(() => {
    if (!roleLoading && !isReviewer) {
      router.replace('/dashboard');
    }
  }, [isReviewer, roleLoading, router]);

  useEffect(() => {
    if (roleLoading || !isReviewer) return;

    let active = true;

    async function loadScenariosAndInvites() {
      const [{ data: scData }, { data: invData }] = await Promise.all([
        supabase.from('scenarios').select('id, title, category').order('title'),
        supabase
          .from('challenge_invitations')
          .select('id, token, scenario_id, candidate_email, created_at, expires_at')
          .order('created_at', { ascending: false }),
      ]);

      if (!active) return;

      const scList = (scData as ScenarioOption[]) || [];
      setScenarios(scList);
      if (scList.length > 0) {
        setSelectedScenarioId((prev) => prev || scList[0].id);
      }

      setInvitations((invData as InvitationRow[]) || []);
    }

    loadScenariosAndInvites();

    return () => {
      active = false;
    };
  }, [isReviewer, roleLoading, supabase]);

  const validateAndSetLogo = (
    file: File | undefined,
    setter: (f: File | null) => void
  ) => {
    setErrorMsg(null);
    if (!file) {
      setter(null);
      return;
    }
    if (!file.type.startsWith('image/')) {
      setStatusMsg('لطفاً یک فایل تصویری معتبر (مثل PNG، JPG یا WEBP) انتخاب کنید.');
      return;
    }
    if (file.size > MAX_LOGO_SIZE_BYTES) {
      setStatusMsg('حجم لوگو نباید بیشتر از ۲ مگابایت باشد.');
      return;
    }
    setStatusMsg(null);
    setter(file);
  };

  const uploadOrganizationLogo = async (orgId: string, file: File): Promise<string> => {
    const ext = (file.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '');
    const filePath = `${orgId}/logo-${Date.now()}.${ext || 'png'}`;

    const { error: uploadErr } = await supabase.storage
      .from('organization-logos')
      .upload(filePath, file, {
        upsert: true,
        contentType: file.type,
      });

    if (uploadErr) {
      throw new Error(uploadErr.message);
    }

    const { data } = supabase.storage.from('organization-logos').getPublicUrl(filePath);
    return data.publicUrl;
  };

  const handleCreateOrganization = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !orgName.trim()) return;

    setSavingOrg(true);
    setStatusMsg(null);
    setErrorMsg(null);

    const cleanName = orgName.trim();
    const slug = `${cleanName
      .toLowerCase()
      .replace(/[^a-z0-9\u0600-\u06FF]+/g, '-')
      .replace(/^-|-$/g, '')}-${Date.now().toString(36)}`;

    const { data: createdOrg, error: orgErr } = await supabase
      .from('organizations')
      .insert({
        name: cleanName,
        slug,
        owner_id: userId,
        plan_tier: 'free',
        monthly_assessment_limit: PLAN_QUOTAS.free,
      })
      .select('id, name, logo_url')
      .single();

    if (orgErr || !createdOrg) {
      setSavingOrg(false);
      setStatusMsg('خطا در ایجاد سازمان: ' + (orgErr?.message || 'نامشخص'));
      return;
    }

    let uploadedLogoUrl: string | null = null;
    if (newLogoFile) {
      try {
        uploadedLogoUrl = await uploadOrganizationLogo(createdOrg.id, newLogoFile);
        await supabase
          .from('organizations')
          .update({ logo_url: uploadedLogoUrl })
          .eq('id', createdOrg.id);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'خطا در آپلود لوگو';
        setSavingOrg(false);
        setStatusMsg(`سازمان ثبت شد اما آپلود لوگو ناموفق بود: ${msg}`);
        setActiveOrgId(createdOrg.id);
        await quota.refreshQuota();
        await loadOrgDetails();
        return;
      }
    }

    const { error: profErr } = await supabase
      .from('profiles')
      .update({ organization_id: createdOrg.id })
      .eq('id', userId);

    setSavingOrg(false);

    if (profErr) {
      setStatusMsg('سازمان ساخته شد اما اتصال پروفایل خطا داشت: ' + profErr.message);
      return;
    }

    setActiveOrgId(createdOrg.id);
    setEditOrgName(createdOrg.name);
    setCurrentLogoUrl(uploadedLogoUrl);
    setOrgName('');
    setNewLogoFile(null);
    setStatusMsg(`سازمان «${createdOrg.name}» با موفقیت ثبت شد.`);
    await quota.refreshQuota();
    await loadOrgDetails();
  };

  const handleSaveOrgIdentity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveOrgId || !editOrgName.trim()) return;

    setSavingEdit(true);
    setStatusMsg(null);
    setErrorMsg(null);

    const cleanName = editOrgName.trim();
    let finalLogoUrl = currentLogoUrl;

    try {
      if (editLogoFile) {
        finalLogoUrl = await uploadOrganizationLogo(effectiveOrgId, editLogoFile);
      }

      const { error } = await supabase
        .from('organizations')
        .update({
          name: cleanName,
          logo_url: finalLogoUrl,
        })
        .eq('id', effectiveOrgId);

      if (error) {
        throw new Error(error.message);
      }

      setCurrentLogoUrl(finalLogoUrl);
      setEditLogoFile(null);
      await quota.refreshQuota();
      setStatusMsg(`اطلاعات سازمان «${cleanName}» با موفقیت ذخیره شد.`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'خطا در ذخیره اطلاعات سازمان';
      setStatusMsg('خطا در ذخیره اطلاعات سازمان: ' + msg);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleRemoveLogo = async () => {
    if (!effectiveOrgId) return;

    setSavingEdit(true);
    setStatusMsg(null);
    setErrorMsg(null);

    const { error } = await supabase
      .from('organizations')
      .update({ logo_url: null })
      .eq('id', effectiveOrgId);

    setSavingEdit(false);

    if (error) {
      setStatusMsg('خطا در حذف لوگو: ' + error.message);
      return;
    }

    setCurrentLogoUrl(null);
    setEditLogoFile(null);
    await quota.refreshQuota();
    setStatusMsg('لوگوی شرکت حذف شد.');
  };

  const handleChangePlan = async (newTier: PlanTier) => {
    if (!effectiveOrgId) return;

    setUpdatingPlan(true);
    setStatusMsg(null);
    setErrorMsg(null);

    const newLimit = PLAN_QUOTAS[newTier];
    const { error } = await supabase
      .from('organizations')
      .update({
        plan_tier: newTier,
        monthly_assessment_limit: newLimit,
      })
      .eq('id', effectiveOrgId);

    setUpdatingPlan(false);

    if (error) {
      setStatusMsg('خطا در تغییر پلن اشتراکی: ' + error.message);
      return;
    }

    await quota.refreshQuota();
    await loadOrgDetails();
    setStatusMsg(
      `پلن سازمان به ${getPlanLabel(newTier)} با سقف ${newLimit} ارزیابی در ماه تغییر کرد.`
    );
  };

  const handleCreateInvitation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !selectedScenarioId) return;

    setCreatingInvite(true);
    setStatusMsg(null);
    setErrorMsg(null);

    try {
      // ۱. اگر سازمان فعال وجود دارد، ابتدا سهمیه ماهانه یا توکن اضافه را به صورت اتمی چک و کسر کن
      let quotaMessage: string | null = null;
      if (effectiveOrgId) {
        const { data: quotaData, error: quotaError } = await supabase
          .rpc('consume_organization_invitation_quota', {
            p_org_id: effectiveOrgId,
          })
          .single();

        const quotaResult = quotaData as QuotaRpcResult | null;

        if (quotaError || !quotaResult?.allowed) {
          setErrorMsg(
            quotaResult?.message ||
              quotaError?.message ||
              'سهمیه دعوت شما تمام شده است. لطفاً پلن را ارتقا دهید یا توکن اضافه بخرید.'
          );
          return;
        }

        quotaMessage = quotaResult.message;
      }

      // ۲. تولید توکن و تاریخ انقضا
      const token = `${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
      const expiresAt = new Date(
        Date.now() + DEFAULT_INVITE_EXPIRY_DAYS * 24 * 60 * 60 * 1000
      ).toISOString();

      // ۳. ثبت دعوت‌نامه در دیتابیس
      const { data: createdInv, error } = await supabase
        .from('challenge_invitations')
        .insert({
          token,
          scenario_id: selectedScenarioId,
          organization_id: effectiveOrgId,
          candidate_email: candidateEmail.trim() || null,
          created_by: userId,
          expires_at: expiresAt,
          hidden_for_candidate: false,
        })
        .select('id, token, scenario_id, candidate_email, created_at, expires_at')
        .single();

      if (error || !createdInv) {
        setErrorMsg('خطا در تولید لینک دعوت: ' + (error?.message || 'نامشخص'));
        return;
      }

      setInvitations((prev) => [createdInv as InvitationRow, ...prev]);
      setCandidateEmail('');
      await quota.refreshQuota();
      await loadOrgDetails();

      setStatusMsg(
        quotaMessage
          ? `لینک دعوت اختصاصی ساخته شد (${quotaMessage}).`
          : 'لینک دعوت اختصاصی ساخته شد؛ می‌توانید آن را برای کارجو کپی کنید.'
      );
    } finally {
      setCreatingInvite(false);
    }
  };

  const handleDeleteInvitation = async (inv: InvitationRow) => {
    setStatusMsg(null);
    setErrorMsg(null);

    const scenarioLabel = scenarioTitleMap[inv.scenario_id] || 'این چالش';
    const confirmed = window.confirm(
      `آیا از حذف لینک دعوت مربوط به «${scenarioLabel}» مطمئن هستید؟`
    );
    if (!confirmed) return;

    setDeletingInviteId(inv.id);

    const { error } = await supabase
      .from('challenge_invitations')
      .delete()
      .eq('id', inv.id);

    setDeletingInviteId(null);

    if (error) {
      setStatusMsg('خطا در حذف لینک دعوت: ' + error.message);
      return;
    }

    setInvitations((prev) => prev.filter((item) => item.id !== inv.id));
    if (copiedToken === inv.token) {
      setCopiedToken(null);
    }
    setStatusMsg('لینک دعوت با موفقیت حذف شد.');
  };

  const getInviteUrl = (token: string) => {
    if (typeof window === 'undefined') return `/invite/${token}`;
    return `${window.location.origin}/invite/${token}`;
  };

  const handleCopy = async (token: string) => {
    const url = getInviteUrl(token);
    await navigator.clipboard.writeText(url);
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(null), 2000);
  };

  const scenarioTitleMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const s of scenarios) {
      map[s.id] = s.title;
    }
    return map;
  }, [scenarios]);

  const usagePercent = useMemo(() => {
    if (quota.monthlyLimit <= 0) return 100;
    return Math.min(100, Math.round((quota.usedThisMonth / quota.monthlyLimit) * 100));
  }, [quota.monthlyLimit, quota.usedThisMonth]);

  const totalAvailableWithTokens = Math.max(0, quota.remaining) + extraTokensBalance;

  if (roleLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-600 text-sm">
        در حال بارگذاری...
      </div>
    );
  }

  if (!isReviewer) return null;

  const activePreviewUrl = editLogoPreview || currentLogoUrl;

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => router.push('/dashboard')}
          className="flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          <span>بازگشت به داشبورد</span>
        </button>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push('/pricing')}
            className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold transition cursor-pointer"
          >
            خرید توکن و تعرفه‌ها
          </button>

          <LogoutButton />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
          <Building2 className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            فضای کاری سازمان، پلن و دعوت کارجو
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            مدیریت نام و لوگوی شرکت، سهمیه ارزیابی ماهانه، توکن اضافه و لینک دعوت اختصاصی
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-sm flex flex-wrap items-center justify-between gap-3">
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => router.push('/pricing')}
            className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
          >
            خرید توکن یا ارتقای پلن
          </button>
        </div>
      )}

      {statusMsg && (
        <div className="p-3.5 rounded-xl bg-indigo-50 text-indigo-800 border border-indigo-200 text-sm">
          {statusMsg}
        </div>
      )}

      <section className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5">
        <h2 className="text-lg font-bold text-slate-900">اطلاعات سازمان و سهمیه ماهانه</h2>

        {quota.organizationName ? (
          <div className="space-y-5">
            <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                {currentLogoUrl ? (
                  <img
                    src={currentLogoUrl}
                    alt={quota.organizationName}
                    className="w-12 h-12 rounded-xl object-contain bg-white border border-indigo-200 p-1"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-white border border-indigo-200 text-indigo-700 font-extrabold flex items-center justify-center text-base">
                    {quota.organizationName.slice(0, 1)}
                  </div>
                )}

                <div>
                  <div className="text-xs text-indigo-700 font-semibold">سازمان فعال</div>
                  <div className="text-base font-bold text-slate-900 mt-0.5">
                    {quota.organizationName}
                  </div>
                </div>
              </div>

              <span className="text-xs px-3 py-1 rounded-full bg-white text-indigo-700 border border-indigo-200 font-semibold">
                {getPlanLabel(quota.planTier)}
              </span>
            </div>

            <form
              onSubmit={handleSaveOrgIdentity}
              className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-4"
            >
              <div className="text-xs font-bold text-slate-800">
                ویرایش نام شرکت و لوگوی اختیاری
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-white border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                  {activePreviewUrl ? (
                    <img
                      src={activePreviewUrl}
                      alt="پیش‌نمایش لوگو"
                      className="w-full h-full object-contain p-1"
                    />
                  ) : (
                    <Building2 className="w-6 h-6 text-slate-400" />
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-xs font-semibold cursor-pointer transition">
                    <ImagePlus className="w-4 h-4 text-indigo-600" />
                    <span>
                      {currentLogoUrl ? 'تغییر لوگو (اختیاری)' : 'افزودن لوگو (اختیاری)'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => validateAndSetLogo(e.target.files?.[0], setEditLogoFile)}
                    />
                  </label>

                  {editLogoFile && (
                    <button
                      type="button"
                      onClick={() => setEditLogoFile(null)}
                      className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-200/60 transition cursor-pointer"
                    >
                      انصراف از فایل جدید
                    </button>
                  )}

                  {currentLogoUrl && !editLogoFile && (
                    <button
                      type="button"
                      disabled={savingEdit}
                      onClick={handleRemoveLogo}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold transition cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>حذف لوگو</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <input
                  type="text"
                  required
                  value={editOrgName}
                  onChange={(e) => setEditOrgName(e.target.value)}
                  placeholder="نام شرکت یا سازمان"
                  className="flex-1 min-w-[220px] px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition disabled:opacity-50 cursor-pointer"
                >
                  {savingEdit ? 'در حال ذخیره...' : 'ذخیره اطلاعات شرکت'}
                </button>
                <button
                  type="button"
                  onClick={() => router.push('/pricing')}
                  className="px-4 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold transition cursor-pointer"
                >
                  مشاهده جدول تعرفه‌ها
                </button>
              </div>
            </form>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-700">
                <span className="inline-flex items-center gap-1.5">
                  <Gauge className="w-4 h-4 text-indigo-600" />
                  <span>مصرف ارزیابی ماه جاری</span>
                </span>
                <span>
                  {quota.usedThisMonth} از {quota.monthlyLimit} ارزیابی ({quota.remaining}{' '}
                  باقیمانده)
                </span>
              </div>

              <div className="w-full h-2.5 rounded-full bg-slate-200 overflow-hidden">
                <div
                  className={`h-full transition-all ${
                    totalAvailableWithTokens <= 0 ? 'bg-rose-600' : 'bg-indigo-600'
                  }`}
                  style={{ width: `${usagePercent}%` }}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                <span className="inline-flex items-center gap-1.5 text-amber-800 font-semibold">
                  <Coins className="w-4 h-4 text-amber-600" />
                  <span>موجودی توکن اضافه: {extraTokensBalance} توکن</span>
                </span>
                <span className="text-emerald-700 font-semibold">
                  کل دعوت قابل ارسال: {totalAvailableWithTokens} دعوت
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-700">
                انتخاب / تغییر پلن اشتراکی سازمان:
              </div>
              <div className="flex flex-wrap gap-2">
                {(['free', 'starter', 'pro', 'enterprise'] as PlanTier[]).map((tier) => {
                  const isActive = quota.planTier === tier;
                  return (
                    <button
                      key={tier}
                      type="button"
                      disabled={updatingPlan}
                      onClick={() => handleChangePlan(tier)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer disabled:opacity-50 ${
                        isActive
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-300'
                      }`}
                    >
                      {getPlanLabel(tier)} — {PLAN_QUOTAS[tier]}/ماه
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleCreateOrganization} className="space-y-4">
            <div className="flex flex-wrap gap-3">
              <input
                type="text"
                required
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                placeholder="نام شرکت یا سازمان (مثال: استارتاپ پردازش داده)"
                className="flex-1 min-w-[240px] px-3.5 py-2.5 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="submit"
                disabled={savingOrg}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition disabled:opacity-50 cursor-pointer"
              >
                {savingOrg ? 'در حال ثبت...' : 'ثبت سازمان'}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {newLogoPreview && (
                <img
                  src={newLogoPreview}
                  alt="پیش‌نمایش لوگو"
                  className="w-12 h-12 rounded-xl object-contain border border-slate-200 bg-slate-50 p-1"
                />
              )}
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer transition">
                <ImagePlus className="w-4 h-4 text-indigo-600" />
                <span>{newLogoFile ? newLogoFile.name : 'انتخاب لوگوی شرکت (اختیاری)'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => validateAndSetLogo(e.target.files?.[0], setNewLogoFile)}
                />
              </label>
              {newLogoFile && (
                <button
                  type="button"
                  onClick={() => setNewLogoFile(null)}
                  className="text-xs text-rose-600 hover:underline cursor-pointer"
                >
                  حذف فایل انتخاب‌شده
                </button>
              )}
            </div>
          </form>
        )}
      </section>

      <section className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <Link2 className="w-5 h-5 text-indigo-600" />
          <h2 className="text-lg font-bold text-slate-900">تولید لینک دعوت اختصاصی کارجو</h2>
        </div>

        <form onSubmit={handleCreateInvitation} className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <select
            value={selectedScenarioId}
            onChange={(e) => setSelectedScenarioId(e.target.value)}
            className="px-3.5 py-2.5 border border-slate-300 rounded-xl bg-white text-sm outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {scenarios.map((sc) => (
              <option key={sc.id} value={sc.id}>
                {sc.title}
              </option>
            ))}
          </select>

          <input
            type="email"
            value={candidateEmail}
            onChange={(e) => setCandidateEmail(e.target.value)}
            placeholder="ایمیل کارجو (اختیاری)"
            className="px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500"
          />

          <button
            type="submit"
            disabled={creatingInvite || !selectedScenarioId}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition disabled:opacity-50 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{creatingInvite ? 'در حال ساخت...' : 'ساخت لینک دعوت'}</span>
          </button>
        </form>

        {invitations.length > 0 && (
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden mt-2">
            {invitations.map((inv) => {
              const fullUrl = getInviteUrl(inv.token);
              const isCopied = copiedToken === inv.token;
              return (
                <div
                  key={inv.id}
                  className="p-3.5 bg-white flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-sm font-semibold text-slate-900">
                      {scenarioTitleMap[inv.scenario_id] || 'چالش'}
                      {inv.candidate_email && (
                        <span className="text-xs font-normal text-slate-500 mr-2">
                          ({inv.candidate_email})
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 truncate">{fullUrl}</div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopy(inv.token)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition cursor-pointer"
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span>کپی شد</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>کپی لینک</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={deletingInviteId === inv.id}
                      onClick={() => handleDeleteInvitation(inv)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold transition cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{deletingInviteId === inv.id ? 'در حال حذف...' : 'حذف'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
=======
'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Building2,
  Check,
  Coins,
  Copy,
  Gauge,
  ImagePlus,
  Link2,
  Plus,
  Trash2,
} from 'lucide-react';
import { useUserRole } from '@/hooks/useUserRole';
import { getPlanLabel, PlanTier, useOrganizationQuota } from '@/hooks/useOrganizationQuota';
import { LogoutButton } from '@/components/LogoutButton';

interface ScenarioOption {
  id: string;
  title: string;
  category: string;
}

interface InvitationRow {
  id: string;
  token: string;
  scenario_id: string;
  candidate_email: string | null;
  created_at: string;
  expires_at?: string | null;
}

interface QuotaRpcResult {
  allowed: boolean;
  source_used: string;
  remaining_monthly: number;
  remaining_extra_tokens: number;
  message: string;
}

const PLAN_QUOTAS: Record<PlanTier, number> = {
  free: 10,
  starter: 50,
  pro: 250,
  enterprise: 10000,
};

const MAX_LOGO_SIZE_BYTES = 2 * 1024 * 1024;
const DEFAULT_INVITE_EXPIRY_DAYS = 7;

export default function OrganizationPage() {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();
  const { userId, organizationId, isReviewer, loading: roleLoading } = useUserRole();

  const [orgName, setOrgName] = useState('');
  const [newLogoFile, setNewLogoFile] = useState<File | null>(null);
  const [newLogoPreview, setNewLogoPreview] = useState<string | null>(null);

  const [editOrgName, setEditOrgName] = useState('');
  const [currentLogoUrl, setCurrentLogoUrl] = useState<string | null>(null);
  const [editLogoFile, setEditLogoFile] = useState<File | null>(null);
  const [editLogoPreview, setEditLogoPreview] = useState<string | null>(null);
  const [extraTokensBalance, setExtraTokensBalance] = useState<number>(0);

  const [activeOrgId, setActiveOrgId] = useState<string | null>(null);

  const [scenarios, setScenarios] = useState<ScenarioOption[]>([]);
  const [selectedScenarioId, setSelectedScenarioId] = useState('');
  const [candidateEmail, setCandidateEmail] = useState('');
  const [invitations, setInvitations] = useState<InvitationRow[]>([]);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [deletingInviteId, setDeletingInviteId] = useState<string | null>(null);

  const [savingOrg, setSavingOrg] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [updatingPlan, setUpdatingPlan] = useState(false);
  const [creatingInvite, setCreatingInvite] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const effectiveOrgId = activeOrgId ?? organizationId;
  const quota = useOrganizationQuota(effectiveOrgId);

  const loadOrgDetails = useCallback(async () => {
    if (!effectiveOrgId) {
      setCurrentLogoUrl(null);
      setExtraTokensBalance(0);
      return;
    }

    const { data } = await supabase
      .from('organizations')
      .select('name, logo_url, extra_tokens_balance')
      .eq('id', effectiveOrgId)
      .maybeSingle();

    if (!data) return;
    setEditOrgName(String(data.name || ''));
    setCurrentLogoUrl((data.logo_url as string | null) || null);
    setExtraTokensBalance(Number(data.extra_tokens_balance ?? 0));
  }, [effectiveOrgId, supabase]);

  useEffect(() => {
    if (organizationId) {
      setActiveOrgId(organizationId);
    }
  }, [organizationId]);

  useEffect(() => {
    let active = true;

    async function run() {
      if (!active) return;
      await loadOrgDetails();
    }

    run();

    return () => {
      active = false;
    };
  }, [loadOrgDetails]);

  useEffect(() => {
    if (!newLogoFile) {
      setNewLogoPreview(null);
      return;
    }
    const url = URL.createObjectURL(newLogoFile);
    setNewLogoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [newLogoFile]);

  useEffect(() => {
    if (!editLogoFile) {
      setEditLogoPreview(null);
      return;
    }
    const url = URL.createObjectURL(editLogoFile);
    setEditLogoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [editLogoFile]);

  useEffect(() => {
    if (!roleLoading && !isReviewer) {
      router.replace('/dashboard');
    }
  }, [isReviewer, roleLoading, router]);

  useEffect(() => {
    if (roleLoading || !isReviewer) return;

    let active = true;

    async function loadScenariosAndInvites() {
      const [{ data: scData }, { data: invData }] = await Promise.all([
        supabase.from('scenarios').select('id, title, category').order('title'),
        supabase
          .from('challenge_invitations')
          .select('id, token, scenario_id, candidate_email, created_at, expires_at')
          .order('created_at', { ascending: false }),
      ]);

      if (!active) return;

      const scList = (scData as ScenarioOption[]) || [];
      setScenarios(scList);
      if (scList.length > 0) {
        setSelectedScenarioId((prev) => prev || scList[0].id);
      }

      setInvitations((invData as InvitationRow[]) || []);
    }

    loadScenariosAndInvites();

    return () => {
      active = false;
    };
  }, [isReviewer, roleLoading, supabase]);

  const validateAndSetLogo = (
    file: File | undefined,
    setter: (f: File | null) => void
  ) => {
    setErrorMsg(null);
    if (!file) {
      setter(null);
      return;
    }
    if (!file.type.startsWith('image/')) {
      setStatusMsg('لطفاً یک فایل تصویری معتبر (مثل PNG، JPG یا WEBP) انتخاب کنید.');
      return;
    }
    if (file.size > MAX_LOGO_SIZE_BYTES) {
      setStatusMsg('حجم لوگو نباید بیشتر از ۲ مگابایت باشد.');
      return;
    }
    setStatusMsg(null);
    setter(file);
  };

  const uploadOrganizationLogo = async (orgId: string, file: File): Promise<string> => {
    const ext = (file.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '');
    const filePath = `${orgId}/logo-${Date.now()}.${ext || 'png'}`;

    const { error: uploadErr } = await supabase.storage
      .from('organization-logos')
      .upload(filePath, file, {
        upsert: true,
        contentType: file.type,
      });

    if (uploadErr) {
      throw new Error(uploadErr.message);
    }

    const { data } = supabase.storage.from('organization-logos').getPublicUrl(filePath);
    return data.publicUrl;
  };

  const handleCreateOrganization = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !orgName.trim()) return;

    setSavingOrg(true);
    setStatusMsg(null);
    setErrorMsg(null);

    const cleanName = orgName.trim();
    const slug = `${cleanName
      .toLowerCase()
      .replace(/[^a-z0-9\u0600-\u06FF]+/g, '-')
      .replace(/^-|-$/g, '')}-${Date.now().toString(36)}`;

    const { data: createdOrg, error: orgErr } = await supabase
      .from('organizations')
      .insert({
        name: cleanName,
        slug,
        owner_id: userId,
        plan_tier: 'free',
        monthly_assessment_limit: PLAN_QUOTAS.free,
      })
      .select('id, name, logo_url')
      .single();

    if (orgErr || !createdOrg) {
      setSavingOrg(false);
      setStatusMsg('خطا در ایجاد سازمان: ' + (orgErr?.message || 'نامشخص'));
      return;
    }

    let uploadedLogoUrl: string | null = null;
    if (newLogoFile) {
      try {
        uploadedLogoUrl = await uploadOrganizationLogo(createdOrg.id, newLogoFile);
        await supabase
          .from('organizations')
          .update({ logo_url: uploadedLogoUrl })
          .eq('id', createdOrg.id);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'خطا در آپلود لوگو';
        setSavingOrg(false);
        setStatusMsg(`سازمان ثبت شد اما آپلود لوگو ناموفق بود: ${msg}`);
        setActiveOrgId(createdOrg.id);
        await quota.refreshQuota();
        await loadOrgDetails();
        return;
      }
    }

    const { error: profErr } = await supabase
      .from('profiles')
      .update({ organization_id: createdOrg.id })
      .eq('id', userId);

    setSavingOrg(false);

    if (profErr) {
      setStatusMsg('سازمان ساخته شد اما اتصال پروفایل خطا داشت: ' + profErr.message);
      return;
    }

    setActiveOrgId(createdOrg.id);
    setEditOrgName(createdOrg.name);
    setCurrentLogoUrl(uploadedLogoUrl);
    setOrgName('');
    setNewLogoFile(null);
    setStatusMsg(`سازمان «${createdOrg.name}» با موفقیت ثبت شد.`);
    await quota.refreshQuota();
    await loadOrgDetails();
  };

  const handleSaveOrgIdentity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveOrgId || !editOrgName.trim()) return;

    setSavingEdit(true);
    setStatusMsg(null);
    setErrorMsg(null);

    const cleanName = editOrgName.trim();
    let finalLogoUrl = currentLogoUrl;

    try {
      if (editLogoFile) {
        finalLogoUrl = await uploadOrganizationLogo(effectiveOrgId, editLogoFile);
      }

      const { error } = await supabase
        .from('organizations')
        .update({
          name: cleanName,
          logo_url: finalLogoUrl,
        })
        .eq('id', effectiveOrgId);

      if (error) {
        throw new Error(error.message);
      }

      setCurrentLogoUrl(finalLogoUrl);
      setEditLogoFile(null);
      await quota.refreshQuota();
      setStatusMsg(`اطلاعات سازمان «${cleanName}» با موفقیت ذخیره شد.`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'خطا در ذخیره اطلاعات سازمان';
      setStatusMsg('خطا در ذخیره اطلاعات سازمان: ' + msg);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleRemoveLogo = async () => {
    if (!effectiveOrgId) return;

    setSavingEdit(true);
    setStatusMsg(null);
    setErrorMsg(null);

    const { error } = await supabase
      .from('organizations')
      .update({ logo_url: null })
      .eq('id', effectiveOrgId);

    setSavingEdit(false);

    if (error) {
      setStatusMsg('خطا در حذف لوگو: ' + error.message);
      return;
    }

    setCurrentLogoUrl(null);
    setEditLogoFile(null);
    await quota.refreshQuota();
    setStatusMsg('لوگوی شرکت حذف شد.');
  };

  const handleChangePlan = async (newTier: PlanTier) => {
    if (!effectiveOrgId) return;

    setUpdatingPlan(true);
    setStatusMsg(null);
    setErrorMsg(null);

    const newLimit = PLAN_QUOTAS[newTier];
    const { error } = await supabase
      .from('organizations')
      .update({
        plan_tier: newTier,
        monthly_assessment_limit: newLimit,
      })
      .eq('id', effectiveOrgId);

    setUpdatingPlan(false);

    if (error) {
      setStatusMsg('خطا در تغییر پلن اشتراکی: ' + error.message);
      return;
    }

    await quota.refreshQuota();
    await loadOrgDetails();
    setStatusMsg(
      `پلن سازمان به ${getPlanLabel(newTier)} با سقف ${newLimit} ارزیابی در ماه تغییر کرد.`
    );
  };

  const handleCreateInvitation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !selectedScenarioId) return;

    setCreatingInvite(true);
    setStatusMsg(null);
    setErrorMsg(null);

    try {
      // ۱. اگر سازمان فعال وجود دارد، ابتدا سهمیه ماهانه یا توکن اضافه را به صورت اتمی چک و کسر کن
      let quotaMessage: string | null = null;
      if (effectiveOrgId) {
        const { data: quotaData, error: quotaError } = await supabase
          .rpc('consume_organization_invitation_quota', {
            p_org_id: effectiveOrgId,
          })
          .single();

        const quotaResult = quotaData as QuotaRpcResult | null;

        if (quotaError || !quotaResult?.allowed) {
          setErrorMsg(
            quotaResult?.message ||
              quotaError?.message ||
              'سهمیه دعوت شما تمام شده است. لطفاً پلن را ارتقا دهید یا توکن اضافه بخرید.'
          );
          return;
        }

        quotaMessage = quotaResult.message;
      }

      // ۲. تولید توکن و تاریخ انقضا
      const token = `${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
      const expiresAt = new Date(
        Date.now() + DEFAULT_INVITE_EXPIRY_DAYS * 24 * 60 * 60 * 1000
      ).toISOString();

      // ۳. ثبت دعوت‌نامه در دیتابیس
      const { data: createdInv, error } = await supabase
        .from('challenge_invitations')
        .insert({
          token,
          scenario_id: selectedScenarioId,
          organization_id: effectiveOrgId,
          candidate_email: candidateEmail.trim() || null,
          created_by: userId,
          expires_at: expiresAt,
          hidden_for_candidate: false,
        })
        .select('id, token, scenario_id, candidate_email, created_at, expires_at')
        .single();

      if (error || !createdInv) {
        setErrorMsg('خطا در تولید لینک دعوت: ' + (error?.message || 'نامشخص'));
        return;
      }

      setInvitations((prev) => [createdInv as InvitationRow, ...prev]);
      setCandidateEmail('');
      await quota.refreshQuota();
      await loadOrgDetails();

      setStatusMsg(
        quotaMessage
          ? `لینک دعوت اختصاصی ساخته شد (${quotaMessage}).`
          : 'لینک دعوت اختصاصی ساخته شد؛ می‌توانید آن را برای کارجو کپی کنید.'
      );
    } finally {
      setCreatingInvite(false);
    }
  };

  const handleDeleteInvitation = async (inv: InvitationRow) => {
    setStatusMsg(null);
    setErrorMsg(null);

    const scenarioLabel = scenarioTitleMap[inv.scenario_id] || 'این چالش';
    const confirmed = window.confirm(
      `آیا از حذف لینک دعوت مربوط به «${scenarioLabel}» مطمئن هستید؟`
    );
    if (!confirmed) return;

    setDeletingInviteId(inv.id);

    const { error } = await supabase
      .from('challenge_invitations')
      .delete()
      .eq('id', inv.id);

    setDeletingInviteId(null);

    if (error) {
      setStatusMsg('خطا در حذف لینک دعوت: ' + error.message);
      return;
    }

    setInvitations((prev) => prev.filter((item) => item.id !== inv.id));
    if (copiedToken === inv.token) {
      setCopiedToken(null);
    }
    setStatusMsg('لینک دعوت با موفقیت حذف شد.');
  };

  const getInviteUrl = (token: string) => {
    if (typeof window === 'undefined') return `/invite/${token}`;
    return `${window.location.origin}/invite/${token}`;
  };

  const handleCopy = async (token: string) => {
    const url = getInviteUrl(token);
    await navigator.clipboard.writeText(url);
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(null), 2000);
  };

  const scenarioTitleMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const s of scenarios) {
      map[s.id] = s.title;
    }
    return map;
  }, [scenarios]);

  const usagePercent = useMemo(() => {
    if (quota.monthlyLimit <= 0) return 100;
    return Math.min(100, Math.round((quota.usedThisMonth / quota.monthlyLimit) * 100));
  }, [quota.monthlyLimit, quota.usedThisMonth]);

  const totalAvailableWithTokens = Math.max(0, quota.remaining) + extraTokensBalance;

  if (roleLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-600 text-sm">
        در حال بارگذاری...
      </div>
    );
  }

  if (!isReviewer) return null;

  const activePreviewUrl = editLogoPreview || currentLogoUrl;

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => router.push('/dashboard')}
          className="flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          <span>بازگشت به داشبورد</span>
        </button>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push('/pricing')}
            className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold transition cursor-pointer"
          >
            خرید توکن و تعرفه‌ها
          </button>

          <LogoutButton />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
          <Building2 className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            فضای کاری سازمان، پلن و دعوت کارجو
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            مدیریت نام و لوگوی شرکت، سهمیه ارزیابی ماهانه، توکن اضافه و لینک دعوت اختصاصی
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-sm flex flex-wrap items-center justify-between gap-3">
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => router.push('/pricing')}
            className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
          >
            خرید توکن یا ارتقای پلن
          </button>
        </div>
      )}

      {statusMsg && (
        <div className="p-3.5 rounded-xl bg-indigo-50 text-indigo-800 border border-indigo-200 text-sm">
          {statusMsg}
        </div>
      )}

      <section className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5">
        <h2 className="text-lg font-bold text-slate-900">اطلاعات سازمان و سهمیه ماهانه</h2>

        {quota.organizationName ? (
          <div className="space-y-5">
            <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                {currentLogoUrl ? (
                  <img
                    src={currentLogoUrl}
                    alt={quota.organizationName}
                    className="w-12 h-12 rounded-xl object-contain bg-white border border-indigo-200 p-1"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-white border border-indigo-200 text-indigo-700 font-extrabold flex items-center justify-center text-base">
                    {quota.organizationName.slice(0, 1)}
                  </div>
                )}

                <div>
                  <div className="text-xs text-indigo-700 font-semibold">سازمان فعال</div>
                  <div className="text-base font-bold text-slate-900 mt-0.5">
                    {quota.organizationName}
                  </div>
                </div>
              </div>

              <span className="text-xs px-3 py-1 rounded-full bg-white text-indigo-700 border border-indigo-200 font-semibold">
                {getPlanLabel(quota.planTier)}
              </span>
            </div>

            <form
              onSubmit={handleSaveOrgIdentity}
              className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-4"
            >
              <div className="text-xs font-bold text-slate-800">
                ویرایش نام شرکت و لوگوی اختیاری
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-white border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                  {activePreviewUrl ? (
                    <img
                      src={activePreviewUrl}
                      alt="پیش‌نمایش لوگو"
                      className="w-full h-full object-contain p-1"
                    />
                  ) : (
                    <Building2 className="w-6 h-6 text-slate-400" />
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-xs font-semibold cursor-pointer transition">
                    <ImagePlus className="w-4 h-4 text-indigo-600" />
                    <span>
                      {currentLogoUrl ? 'تغییر لوگو (اختیاری)' : 'افزودن لوگو (اختیاری)'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => validateAndSetLogo(e.target.files?.[0], setEditLogoFile)}
                    />
                  </label>

                  {editLogoFile && (
                    <button
                      type="button"
                      onClick={() => setEditLogoFile(null)}
                      className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-200/60 transition cursor-pointer"
                    >
                      انصراف از فایل جدید
                    </button>
                  )}

                  {currentLogoUrl && !editLogoFile && (
                    <button
                      type="button"
                      disabled={savingEdit}
                      onClick={handleRemoveLogo}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold transition cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>حذف لوگو</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <input
                  type="text"
                  required
                  value={editOrgName}
                  onChange={(e) => setEditOrgName(e.target.value)}
                  placeholder="نام شرکت یا سازمان"
                  className="flex-1 min-w-[220px] px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition disabled:opacity-50 cursor-pointer"
                >
                  {savingEdit ? 'در حال ذخیره...' : 'ذخیره اطلاعات شرکت'}
                </button>
                <button
                  type="button"
                  onClick={() => router.push('/pricing')}
                  className="px-4 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold transition cursor-pointer"
                >
                  مشاهده جدول تعرفه‌ها
                </button>
              </div>
            </form>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-700">
                <span className="inline-flex items-center gap-1.5">
                  <Gauge className="w-4 h-4 text-indigo-600" />
                  <span>مصرف ارزیابی ماه جاری</span>
                </span>
                <span>
                  {quota.usedThisMonth} از {quota.monthlyLimit} ارزیابی ({quota.remaining}{' '}
                  باقیمانده)
                </span>
              </div>

              <div className="w-full h-2.5 rounded-full bg-slate-200 overflow-hidden">
                <div
                  className={`h-full transition-all ${
                    totalAvailableWithTokens <= 0 ? 'bg-rose-600' : 'bg-indigo-600'
                  }`}
                  style={{ width: `${usagePercent}%` }}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                <span className="inline-flex items-center gap-1.5 text-amber-800 font-semibold">
                  <Coins className="w-4 h-4 text-amber-600" />
                  <span>موجودی توکن اضافه: {extraTokensBalance} توکن</span>
                </span>
                <span className="text-emerald-700 font-semibold">
                  کل دعوت قابل ارسال: {totalAvailableWithTokens} دعوت
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-700">
                انتخاب / تغییر پلن اشتراکی سازمان:
              </div>
              <div className="flex flex-wrap gap-2">
                {(['free', 'starter', 'pro', 'enterprise'] as PlanTier[]).map((tier) => {
                  const isActive = quota.planTier === tier;
                  return (
                    <button
                      key={tier}
                      type="button"
                      disabled={updatingPlan}
                      onClick={() => handleChangePlan(tier)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer disabled:opacity-50 ${
                        isActive
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-300'
                      }`}
                    >
                      {getPlanLabel(tier)} — {PLAN_QUOTAS[tier]}/ماه
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleCreateOrganization} className="space-y-4">
            <div className="flex flex-wrap gap-3">
              <input
                type="text"
                required
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                placeholder="نام شرکت یا سازمان (مثال: استارتاپ پردازش داده)"
                className="flex-1 min-w-[240px] px-3.5 py-2.5 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="submit"
                disabled={savingOrg}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition disabled:opacity-50 cursor-pointer"
              >
                {savingOrg ? 'در حال ثبت...' : 'ثبت سازمان'}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {newLogoPreview && (
                <img
                  src={newLogoPreview}
                  alt="پیش‌نمایش لوگو"
                  className="w-12 h-12 rounded-xl object-contain border border-slate-200 bg-slate-50 p-1"
                />
              )}
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer transition">
                <ImagePlus className="w-4 h-4 text-indigo-600" />
                <span>{newLogoFile ? newLogoFile.name : 'انتخاب لوگوی شرکت (اختیاری)'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => validateAndSetLogo(e.target.files?.[0], setNewLogoFile)}
                />
              </label>
              {newLogoFile && (
                <button
                  type="button"
                  onClick={() => setNewLogoFile(null)}
                  className="text-xs text-rose-600 hover:underline cursor-pointer"
                >
                  حذف فایل انتخاب‌شده
                </button>
              )}
            </div>
          </form>
        )}
      </section>

      <section className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <Link2 className="w-5 h-5 text-indigo-600" />
          <h2 className="text-lg font-bold text-slate-900">تولید لینک دعوت اختصاصی کارجو</h2>
        </div>

        <form onSubmit={handleCreateInvitation} className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <select
            value={selectedScenarioId}
            onChange={(e) => setSelectedScenarioId(e.target.value)}
            className="px-3.5 py-2.5 border border-slate-300 rounded-xl bg-white text-sm outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {scenarios.map((sc) => (
              <option key={sc.id} value={sc.id}>
                {sc.title}
              </option>
            ))}
          </select>

          <input
            type="email"
            value={candidateEmail}
            onChange={(e) => setCandidateEmail(e.target.value)}
            placeholder="ایمیل کارجو (اختیاری)"
            className="px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500"
          />

          <button
            type="submit"
            disabled={creatingInvite || !selectedScenarioId}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition disabled:opacity-50 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{creatingInvite ? 'در حال ساخت...' : 'ساخت لینک دعوت'}</span>
          </button>
        </form>

        {invitations.length > 0 && (
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden mt-2">
            {invitations.map((inv) => {
              const fullUrl = getInviteUrl(inv.token);
              const isCopied = copiedToken === inv.token;
              return (
                <div
                  key={inv.id}
                  className="p-3.5 bg-white flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-sm font-semibold text-slate-900">
                      {scenarioTitleMap[inv.scenario_id] || 'چالش'}
                      {inv.candidate_email && (
                        <span className="text-xs font-normal text-slate-500 mr-2">
                          ({inv.candidate_email})
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 truncate">{fullUrl}</div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopy(inv.token)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition cursor-pointer"
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span>کپی شد</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>کپی لینک</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={deletingInviteId === inv.id}
                      onClick={() => handleDeleteInvitation(inv)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold transition cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{deletingInviteId === inv.id ? 'در حال حذف...' : 'حذف'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
>>>>>>> 485f749d0654fce5897d5af2782a18867abc169a
}