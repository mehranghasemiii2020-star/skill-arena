'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { createClient } from '@/lib/supabase';

type TabKey = 'organizations' | 'categories' | 'users' | 'settings';

interface OrganizationRow {
  id: string;
  name: string;
  owner_id: string | null;
  monthly_assessment_limit: number;
  used_monthly_invitations: number;
  extra_tokens_balance: number;
  created_at?: string;
}

interface JobCategoryRow {
  id: string;
  title: string;
  is_active: boolean;
  sort_order: number;
}

interface UserRow {
  id: string;
  email: string | null;
  full_name: string | null;
  role: 'candidate' | 'reviewer' | 'employer' | 'admin';
  created_at?: string;
}

interface PlatformSettingRow {
  key: string;
  value: string;
  description: string | null;
  updated_at?: string;
}

const VALID_ROLES: UserRow['role'][] = ['candidate', 'reviewer', 'employer', 'admin'];

export default function AdminPanelPage() {
  const supabase = useMemo(() => createClient(), []);

  const [authLoading, setAuthLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [currentUserEmail, setCurrentUserEmail] = useState<string>('');
  const [denyReason, setDenyReason] = useState<string>('');
  const [activeTab, setActiveTab] = useState<TabKey>('organizations');

  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const [orgs, setOrgs] = useState<OrganizationRow[]>([]);
  const [orgSearch, setOrgSearch] = useState('');
  const [orgDrafts, setOrgDrafts] = useState<
    Record<string, { monthly_assessment_limit: string; used_monthly_invitations: string; extra_tokens_balance: string }>
  >({});

  const [categories, setCategories] = useState<JobCategoryRow[]>([]);
  const [newCategoryTitle, setNewCategoryTitle] = useState('');
  const [newCategoryOrder, setNewCategoryOrder] = useState('0');
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editCategoryTitle, setEditCategoryTitle] = useState('');
  const [editCategoryOrder, setEditCategoryOrder] = useState('0');

  const [users, setUsers] = useState<UserRow[]>([]);
  const [userSearch, setUserSearch] = useState('');

  const [settings, setSettings] = useState<PlatformSettingRow[]>([]);
  const [settingKeyInput, setSettingKeyInput] = useState('');
  const [settingValueInput, setSettingValueInput] = useState('');
  const [settingDescInput, setSettingDescInput] = useState('');

  const showToast = (type: 'success' | 'error', text: string) => {
    setStatusMessage({ type, text });
  };

  const loadAllAdminData = useCallback(async () => {
    const [orgsRes, catsRes, usersRes, settingsRes] = await Promise.all([
      supabase
        .from('organizations')
        .select('id, name, owner_id, monthly_assessment_limit, used_monthly_invitations, extra_tokens_balance, created_at')
        .order('created_at', { ascending: false }),
      supabase
        .from('job_categories')
        .select('id, title, is_active, sort_order')
        .order('sort_order', { ascending: true })
        .order('title', { ascending: true }),
      supabase
        .from('users')
        .select('id, email, full_name, role, created_at')
        .order('created_at', { ascending: false }),
      supabase
        .from('platform_settings')
        .select('key, value, description, updated_at')
        .order('key', { ascending: true }),
    ]);

    if (orgsRes.error) {
      showToast('error', `خطا در دریافت سازمان‌ها: ${orgsRes.error.message}`);
    } else if (orgsRes.data) {
      const list = orgsRes.data as OrganizationRow[];
      setOrgs(list);
      const nextDrafts: Record<
        string,
        { monthly_assessment_limit: string; used_monthly_invitations: string; extra_tokens_balance: string }
      > = {};
      for (const o of list) {
        nextDrafts[o.id] = {
          monthly_assessment_limit: String(o.monthly_assessment_limit ?? 0),
          used_monthly_invitations: String(o.used_monthly_invitations ?? 0),
          extra_tokens_balance: String(o.extra_tokens_balance ?? 0),
        };
      }
      setOrgDrafts(nextDrafts);
    }

    if (!catsRes.error && catsRes.data) {
      setCategories(catsRes.data as JobCategoryRow[]);
    }

    if (!usersRes.error && usersRes.data) {
      setUsers(usersRes.data as UserRow[]);
    }

    if (!settingsRes.error && settingsRes.data) {
      setSettings(settingsRes.data as PlatformSettingRow[]);
    }
  }, [supabase]);

  useEffect(() => {
    let mounted = true;

    async function init() {
      setAuthLoading(true);
      setDenyReason('');

      let activeUser = null;
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        activeUser = user;
      } else {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        activeUser = session?.user ?? null;
      }

      if (!mounted) return;

      if (!activeUser) {
        setCurrentUserEmail('');
        setDenyReason('هیچ نشست کاربری (Session) فعالی در مرورگر پیدا نشد. لطفاً ابتدا وارد حساب کاربری شوید.');
        setIsAdmin(false);
        setAuthLoading(false);
        return;
      }

      setCurrentUserEmail(activeUser.email ?? '');

      const { data: adminCheck, error: adminErr } = await supabase.rpc('is_admin');
      if (!mounted) return;

      if (adminErr) {
        setDenyReason(`خطا در اجرای تابع is_admin: ${adminErr.message}`);
        setIsAdmin(false);
        setAuthLoading(false);
        return;
      }

      if (!adminCheck) {
        setDenyReason('نقش حساب فعلی در دیتابیس admin تشخیص داده نشد.');
        setIsAdmin(false);
        setAuthLoading(false);
        return;
      }

      setIsAdmin(true);
      setAuthLoading(false);
      await loadAllAdminData();
    }

    init();
    return () => {
      mounted = false;
    };
  }, [supabase, loadAllAdminData]);

  const userEmailById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const u of users) {
      if (u.id && u.email) {
        map[u.id] = u.email;
      }
    }
    return map;
  }, [users]);

  const handleQuickAddTokens = async (org: OrganizationRow, delta: number) => {
    const key = `quick-token-${org.id}-${delta}`;
    setBusyKey(key);
    setStatusMessage(null);

    const nextExtra = Math.max(0, (org.extra_tokens_balance ?? 0) + delta);
    const { error } = await supabase
      .from('organizations')
      .update({ extra_tokens_balance: nextExtra })
      .eq('id', org.id);

    setBusyKey(null);
    if (error) {
      showToast('error', `خطا در شارژ توکن: ${error.message}`);
      return;
    }

    showToast('success', `موجودی توکن اضافه «${org.name}» به ${nextExtra} تغییر یافت.`);
    await loadAllAdminData();
  };

  const handleSaveOrgQuota = async (org: OrganizationRow) => {
    const draft = orgDrafts[org.id];
    if (!draft) return;

    const limitVal = Math.max(0, parseInt(draft.monthly_assessment_limit, 10) || 0);
    const usedVal = Math.max(0, parseInt(draft.used_monthly_invitations, 10) || 0);
    const extraVal = Math.max(0, parseInt(draft.extra_tokens_balance, 10) || 0);

    setBusyKey(`save-org-${org.id}`);
    setStatusMessage(null);

    const { error } = await supabase
      .from('organizations')
      .update({
        monthly_assessment_limit: limitVal,
        used_monthly_invitations: usedVal,
        extra_tokens_balance: extraVal,
      })
      .eq('id', org.id);

    setBusyKey(null);
    if (error) {
      showToast('error', `خطا در ذخیره سهمیه «${org.name}»: ${error.message}`);
      return;
    }

    showToast('success', `تنظیمات سهمیه و توکن «${org.name}» با موفقیت ذخیره شد.`);
    await loadAllAdminData();
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = newCategoryTitle.trim();
    if (!title) {
      showToast('error', 'عنوان دسته‌بندی شغلی را وارد کنید.');
      return;
    }

    const orderNum = parseInt(newCategoryOrder, 10) || 0;
    setBusyKey('add-category');
    setStatusMessage(null);

    const { error } = await supabase
      .from('job_categories')
      .insert({ title, sort_order: orderNum, is_active: true });

    setBusyKey(null);
    if (error) {
      showToast('error', `خطا در افزودن دسته‌بندی: ${error.message}`);
      return;
    }

    setNewCategoryTitle('');
    setNewCategoryOrder('0');
    showToast('success', `دسته‌بندی «${title}» اضافه شد.`);
    await loadAllAdminData();
  };

  const startEditCategory = (cat: JobCategoryRow) => {
    setEditingCategoryId(cat.id);
    setEditCategoryTitle(cat.title);
    setEditCategoryOrder(String(cat.sort_order ?? 0));
    setStatusMessage(null);
  };

  const cancelEditCategory = () => {
    setEditingCategoryId(null);
    setEditCategoryTitle('');
    setEditCategoryOrder('0');
  };

  const handleSaveCategoryEdit = async (catId: string) => {
    const title = editCategoryTitle.trim();
    if (!title) {
      showToast('error', 'عنوان دسته‌بندی شغلی نمی‌تواند خالی باشد.');
      return;
    }

    const orderNum = parseInt(editCategoryOrder, 10) || 0;
    setBusyKey(`edit-cat-${catId}`);
    setStatusMessage(null);

    const { error } = await supabase
      .from('job_categories')
      .update({ title, sort_order: orderNum })
      .eq('id', catId);

    setBusyKey(null);
    if (error) {
      showToast('error', `خطا در ویرایش دسته‌بندی: ${error.message}`);
      return;
    }

    setEditingCategoryId(null);
    showToast('success', `دسته‌بندی «${title}» ویرایش شد.`);
    await loadAllAdminData();
  };

  const handleToggleCategoryActive = async (cat: JobCategoryRow) => {
    setBusyKey(`toggle-cat-${cat.id}`);
    setStatusMessage(null);

    const { error } = await supabase
      .from('job_categories')
      .update({ is_active: !cat.is_active })
      .eq('id', cat.id);

    setBusyKey(null);
    if (error) {
      showToast('error', `خطا در تغییر وضعیت دسته‌بندی: ${error.message}`);
      return;
    }

    showToast('success', `وضعیت «${cat.title}» به‌روزرسانی شد.`);
    await loadAllAdminData();
  };

  const handleDeleteCategory = async (cat: JobCategoryRow) => {
    const confirmed = window.confirm(
      `آیا از حذف دسته‌بندی «${cat.title}» مطمئن هستید؟`
    );
    if (!confirmed) return;

    setBusyKey(`delete-cat-${cat.id}`);
    setStatusMessage(null);

    const { error } = await supabase
      .from('job_categories')
      .delete()
      .eq('id', cat.id);

    setBusyKey(null);
    if (error) {
      showToast('error', `خطا در حذف دسته‌بندی: ${error.message}`);
      return;
    }

    if (editingCategoryId === cat.id) {
      cancelEditCategory();
    }
    showToast('success', `دسته‌بندی «${cat.title}» حذف شد.`);
    await loadAllAdminData();
  };

  const handleChangeUserRole = async (userId: string, role: UserRow['role']) => {
    setBusyKey(`role-${userId}`);
    setStatusMessage(null);

    const { error } = await supabase.from('users').update({ role }).eq('id', userId);

    setBusyKey(null);
    if (error) {
      showToast('error', `خطا در تغییر نقش کاربر: ${error.message}`);
      return;
    }

    showToast('success', `نقش کاربر به «${role}» تغییر یافت.`);
    await loadAllAdminData();
  };

  const handleUpsertSetting = async (e: React.FormEvent) => {
    e.preventDefault();
    const key = settingKeyInput.trim();
    const value = settingValueInput.trim();
    const description = settingDescInput.trim() || null;

    if (!key) {
      showToast('error', 'کلید تنظیم را وارد کنید.');
      return;
    }

    setBusyKey('upsert-setting');
    setStatusMessage(null);

    const { error } = await supabase
      .from('platform_settings')
      .upsert({ key, value, description, updated_at: new Date().toISOString() }, { onConflict: 'key' });

    setBusyKey(null);
    if (error) {
      showToast('error', `خطا در ذخیره تنظیم: ${error.message}`);
      return;
    }

    setSettingKeyInput('');
    setSettingValueInput('');
    setSettingDescInput('');
    showToast('success', `تنظیم «${key}» ذخیره شد.`);
    await loadAllAdminData();
  };

  if (authLoading) {
    return (
      <div dir="rtl" className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-700 p-6">
        در حال بررسی دسترسی ادمین...
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div dir="rtl" className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md w-full bg-white border border-red-200 rounded-2xl p-6 text-center shadow-sm space-y-2">
          <h1 className="text-lg font-bold text-red-700">دسترسی غیرمجاز</h1>
          <p className="text-sm text-slate-600">
            این صفحه مخصوص مدیر سیستم (نقش <code className="bg-slate-100 px-1.5 py-0.5 rounded">admin</code>) است.
          </p>
          {denyReason && <p className="text-xs text-amber-700 bg-amber-50 p-2.5 rounded-lg">{denyReason}</p>}
          {currentUserEmail && (
            <p className="text-xs text-slate-400">حساب فعلی: {currentUserEmail}</p>
          )}
        </div>
      </div>
    );
  }

  const normalizedOrgSearch = orgSearch.trim().toLowerCase();
  const filteredOrgs = orgs.filter((o) => {
    const ownerEmail = o.owner_id ? (userEmailById[o.owner_id] ?? '') : '';
    return (
      o.name.toLowerCase().includes(normalizedOrgSearch) ||
      o.id.toLowerCase().includes(normalizedOrgSearch) ||
      ownerEmail.toLowerCase().includes(normalizedOrgSearch)
    );
  });

  const filteredUsers = users.filter(
    (u) =>
      (u.email ?? '').toLowerCase().includes(userSearch.trim().toLowerCase()) ||
      (u.full_name ?? '').toLowerCase().includes(userSearch.trim().toLowerCase()) ||
      u.role.toLowerCase().includes(userSearch.trim().toLowerCase())
  );

  return (
    <div dir="rtl" className="min-h-screen bg-slate-50 text-slate-900 p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div>
            <h1 className="text-xl font-bold text-slate-900">پنل مدیریت تنظیمات پلتفرم</h1>
            <p className="text-xs text-slate-500 mt-1">
              شارژ توکن و سهمیه سازمان‌ها، مدیریت دسته‌بندی شغلی، نقش کاربران و تنظیمات سیستم بدون تغییر کد
            </p>
          </div>
          <div className="text-xs text-slate-500 bg-slate-100 px-3 py-1.5 rounded-lg self-start sm:self-auto">
            ادمین: {currentUserEmail}
          </div>
        </div>

        {statusMessage && (
          <div
            className={`rounded-xl px-4 py-3 text-sm border flex items-center justify-between ${
              statusMessage.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            <span>{statusMessage.text}</span>
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              className="text-xs underline mr-4"
            >
              بستن
            </button>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'organizations', label: `سازمان‌ها و توکن (${orgs.length})` },
              { id: 'categories', label: `دسته‌بندی شغلی (${categories.length})` },
              { id: 'users', label: `کاربران و نقش‌ها (${users.length})` },
              { id: 'settings', label: `تنظیمات سیستم (${settings.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 rounded-xl text-sm font-medium transition ${
                activeTab === tab.id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'organizations' && (
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-base font-bold">مدیریت سهمیه ماهانه و توکن اضافه سازمان‌ها</h2>
              <input
                type="text"
                value={orgSearch}
                onChange={(e) => setOrgSearch(e.target.value)}
                placeholder="جستجو بر اساس نام، ایمیل یا ID سازمان..."
                className="border border-slate-300 rounded-xl px-3 py-2 text-sm w-full sm:w-80"
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-600 text-right">
                    <th className="py-3 px-2">نام سازمان و ایمیل</th>
                    <th className="py-3 px-2">سقف ماهانه</th>
                    <th className="py-3 px-2">مصرف ماهانه</th>
                    <th className="py-3 px-2">توکن اضافه</th>
                    <th className="py-3 px-2">شارژ سریع توکن</th>
                    <th className="py-3 px-2">ذخیره تغییرات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredOrgs.map((org) => {
                    const draft = orgDrafts[org.id] ?? {
                      monthly_assessment_limit: String(org.monthly_assessment_limit),
                      used_monthly_invitations: String(org.used_monthly_invitations),
                      extra_tokens_balance: String(org.extra_tokens_balance),
                    };
                    const ownerEmail = org.owner_id ? userEmailById[org.owner_id] : undefined;

                    return (
                      <tr key={org.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-2">
                          <div className="font-medium text-slate-900">{org.name}</div>
                          <div className="text-xs text-indigo-700 mt-0.5" dir="ltr">
                            {ownerEmail || 'ایمیل ثبت‌نشده'}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono">{org.id}</div>
                        </td>
                        <td className="py-3 px-2">
                          <input
                            type="number"
                            min={0}
                            value={draft.monthly_assessment_limit}
                            onChange={(e) =>
                              setOrgDrafts((prev) => ({
                                ...prev,
                                [org.id]: { ...draft, monthly_assessment_limit: e.target.value },
                              }))
                            }
                            className="w-20 border border-slate-300 rounded-lg px-2 py-1 text-sm"
                          />
                        </td>
                        <td className="py-3 px-2">
                          <input
                            type="number"
                            min={0}
                            value={draft.used_monthly_invitations}
                            onChange={(e) =>
                              setOrgDrafts((prev) => ({
                                ...prev,
                                [org.id]: { ...draft, used_monthly_invitations: e.target.value },
                              }))
                            }
                            className="w-20 border border-slate-300 rounded-lg px-2 py-1 text-sm"
                          />
                        </td>
                        <td className="py-3 px-2">
                          <input
                            type="number"
                            min={0}
                            value={draft.extra_tokens_balance}
                            onChange={(e) =>
                              setOrgDrafts((prev) => ({
                                ...prev,
                                [org.id]: { ...draft, extra_tokens_balance: e.target.value },
                              }))
                            }
                            className="w-20 border border-slate-300 rounded-lg px-2 py-1 text-sm font-semibold text-indigo-700"
                          />
                        </td>
                        <td className="py-3 px-2">
                          <div className="flex items-center gap-1.5">
                            {[1, 5, 10].map((inc) => (
                              <button
                                key={inc}
                                type="button"
                                disabled={busyKey === `quick-token-${org.id}-${inc}`}
                                onClick={() => handleQuickAddTokens(org, inc)}
                                className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-medium disabled:opacity-50"
                              >
                                +{inc}
                              </button>
                            ))}
                          </div>
                        </td>
                        <td className="py-3 px-2">
                          <button
                            type="button"
                            disabled={busyKey === `save-org-${org.id}`}
                            onClick={() => handleSaveOrgQuota(org)}
                            className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium disabled:opacity-50"
                          >
                            {busyKey === `save-org-${org.id}` ? 'ذخیره...' : 'ثبت'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredOrgs.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-slate-400">
                        سازمانی یافت نشد.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'categories' && (
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-5">
            <h2 className="text-base font-bold">افزودن و مدیریت دسته‌بندی‌های شغلی</h2>

            <form onSubmit={handleAddCategory} className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={newCategoryTitle}
                onChange={(e) => setNewCategoryTitle(e.target.value)}
                placeholder="عنوان شغل یا حوزه جدید (مثلاً: تحلیلگر داده)"
                className="border border-slate-300 rounded-xl px-3 py-2 text-sm flex-1"
              />
              <input
                type="number"
                value={newCategoryOrder}
                onChange={(e) => setNewCategoryOrder(e.target.value)}
                placeholder="ترتیب"
                className="border border-slate-300 rounded-xl px-3 py-2 text-sm w-full sm:w-28"
              />
              <button
                type="submit"
                disabled={busyKey === 'add-category'}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium disabled:opacity-50"
              >
                {busyKey === 'add-category' ? 'در حال افزودن...' : 'افزودن شغل'}
              </button>
            </form>

            <div className="divide-y divide-slate-100 border-t border-slate-100">
              {categories.map((cat) => {
                const isEditing = editingCategoryId === cat.id;

                return (
                  <div
                    key={cat.id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    {isEditing ? (
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1">
                        <input
                          type="text"
                          value={editCategoryTitle}
                          onChange={(e) => setEditCategoryTitle(e.target.value)}
                          className="border border-slate-300 rounded-xl px-3 py-1.5 text-sm flex-1"
                        />
                        <input
                          type="number"
                          value={editCategoryOrder}
                          onChange={(e) => setEditCategoryOrder(e.target.value)}
                          className="border border-slate-300 rounded-xl px-3 py-1.5 text-sm w-full sm:w-24"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={busyKey === `edit-cat-${cat.id}`}
                            onClick={() => handleSaveCategoryEdit(cat.id)}
                            className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium disabled:opacity-50"
                          >
                            {busyKey === `edit-cat-${cat.id}` ? 'ذخیره...' : 'ذخیره'}
                          </button>
                          <button
                            type="button"
                            onClick={cancelEditCategory}
                            className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium"
                          >
                            انصراف
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div>
                          <span className="font-medium text-slate-900">{cat.title}</span>
                          <span className="text-xs text-slate-400 mr-2">(ترتیب: {cat.sort_order})</span>
                        </div>

                        <div className="flex items-center gap-2 self-end sm:self-auto">
                          <button
                            type="button"
                            onClick={() => startEditCategory(cat)}
                            className="px-3 py-1 rounded-lg text-xs font-medium border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                          >
                            ویرایش
                          </button>

                          <button
                            type="button"
                            disabled={busyKey === `toggle-cat-${cat.id}`}
                            onClick={() => handleToggleCategoryActive(cat)}
                            className={`px-3 py-1 rounded-lg text-xs font-medium border ${
                              cat.is_active
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-slate-100 text-slate-500 border-slate-200'
                            }`}
                          >
                            {cat.is_active ? 'فعال' : 'غیرفعال'}
                          </button>

                          <button
                            type="button"
                            disabled={busyKey === `delete-cat-${cat.id}`}
                            onClick={() => handleDeleteCategory(cat)}
                            className="px-3 py-1 rounded-lg text-xs font-medium border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 disabled:opacity-50"
                          >
                            {busyKey === `delete-cat-${cat.id}` ? 'حذف...' : 'حذف'}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
              {categories.length === 0 && (
                <p className="py-6 text-center text-sm text-slate-400">
                  هنوز دسته‌بندی شغلی ثبت نشده است. اولین مورد را از فرم بالا اضافه کنید.
                </p>
              )}
            </div>
          </div>
        )}

        {activeTab === 'users' && (
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-base font-bold">مدیریت کاربران و نقش‌ها</h2>
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="جستجو با ایمیل، نام یا نقش..."
                className="border border-slate-300 rounded-xl px-3 py-2 text-sm w-full sm:w-72"
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-600 text-right">
                    <th className="py-3 px-2">نام</th>
                    <th className="py-3 px-2">ایمیل</th>
                    <th className="py-3 px-2">نقش</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-2 font-medium">{u.full_name || '—'}</td>
                      <td className="py-3 px-2 text-slate-600">{u.email || '—'}</td>
                      <td className="py-3 px-2">
                        <select
                          value={u.role}
                          disabled={busyKey === `role-${u.id}`}
                          onChange={(e) => handleChangeUserRole(u.id, e.target.value as UserRow['role'])}
                          className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-sm bg-white"
                        >
                          {VALID_ROLES.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                  {filteredUsers.length === 0 && (
                    <tr>
                      <td colSpan={3} className="py-6 text-center text-slate-400">
                        کاربری یافت نشد.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-5">
            <h2 className="text-base font-bold">تنظیمات کلیدی پلتفرم (کلید و مقدار)</h2>

            <form onSubmit={handleUpsertSetting} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input
                type="text"
                value={settingKeyInput}
                onChange={(e) => setSettingKeyInput(e.target.value)}
                placeholder="کلید (مثلاً default_challenge_minutes)"
                className="border border-slate-300 rounded-xl px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={settingValueInput}
                onChange={(e) => setSettingValueInput(e.target.value)}
                placeholder="مقدار (مثلاً 60)"
                className="border border-slate-300 rounded-xl px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={settingDescInput}
                onChange={(e) => setSettingDescInput(e.target.value)}
                placeholder="توضیح کوتاه (اختیاری)"
                className="border border-slate-300 rounded-xl px-3 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={busyKey === 'upsert-setting'}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium disabled:opacity-50"
              >
                {busyKey === 'upsert-setting' ? 'ذخیره...' : 'ذخیره تنظیم'}
              </button>
            </form>

            <div className="divide-y divide-slate-100 border-t border-slate-100">
              {settings.map((s) => (
                <div key={s.key} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="font-mono text-xs font-semibold text-slate-800">{s.key}</div>
                    {s.description && <div className="text-xs text-slate-500 mt-0.5">{s.description}</div>}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="bg-slate-100 px-3 py-1 rounded-lg text-sm font-medium">{s.value}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setSettingKeyInput(s.key);
                        setSettingValueInput(s.value);
                        setSettingDescInput(s.description ?? '');
                      }}
                      className="text-xs text-indigo-600 hover:underline"
                    >
                      ویرایش
                    </button>
                  </div>
                </div>
              ))}
              {settings.length === 0 && (
                <p className="py-6 text-center text-sm text-slate-400">
                  هنوز تنظیمی در `platform_settings` ثبت نشده است.
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}