'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase';
import {
  SimpleCandidateChallenge,
  SimpleCandidateChallengeList,
} from '@/components/SimpleCandidateChallengeList';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  Check,
  Clock,
  Filter,
  FolderKanban,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { useUserRole } from '@/hooks/useUserRole';
import { useOrganizationQuota } from '@/hooks/useOrganizationQuota';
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

interface CandidateProfileData {
  full_name: string | null;
  birth_date: string | null;
  field_of_study: string | null;
  email: string | null;
}

interface CandidateInterviewItem {
  id: string;
  status: string | null;
  mode: string | null;
  scheduled_at: string | null;
  notes: string | null;
  created_at: string | null;
}

type CandidateExpiryFilter = 'all' | 'active' | 'expiring_soon' | 'expired';

const COMPLETED_ATTEMPT_STATUSES = new Set([
  'submitted',
  'completed',
  'evaluated',
  'graded',
  'finished',
  'done',
]);

const JALALI_MONTHS = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
];

function divMod(a: number, b: number) {
  return { q: Math.floor(a / b), r: a - Math.floor(a / b) * b };
}

function gregorianToJalali(gy: number, gm: number, gd: number) {
  const gDm = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  const gy2 = gm > 2 ? gy + 1 : gy;
  let days =
    355666 +
    365 * gy +
    Math.floor((gy2 + 3) / 4) -
    Math.floor((gy2 + 99) / 100) +
    Math.floor((gy2 + 399) / 400) +
    gd +
    gDm[gm - 1];

  let jy = -1595 + 33 * Math.floor(days / 12053);
  days %= 12053;
  jy += 4 * Math.floor(days / 1461);
  days %= 1461;

  if (days > 365) {
    jy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }

  let jm: number;
  let jd: number;
  if (days < 186) {
    jm = 1 + Math.floor(days / 31);
    jd = 1 + (days % 31);
  } else {
    jm = 7 + Math.floor((days - 186) / 30);
    jd = 1 + ((days - 186) % 30);
  }

  return { jy, jm, jd };
}

function jalaliToGregorian(jy: number, jm: number, jd: number) {
  const jy2 = jy + 1595;
  let days =
    -355668 +
    365 * jy2 +
    Math.floor(jy2 / 33) * 8 +
    divMod(divMod(jy2, 33).r + 3, 4).q +
    jd +
    (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186);

  let gy = 400 * Math.floor(days / 146097);
  days %= 146097;

  if (days >= 36525) {
    days--;
    gy += 100 * Math.floor(days / 36524);
    days %= 36524;
    if (days >= 365) days++;
  }

  gy += 4 * Math.floor(days / 1461);
  days %= 1461;

  if (days > 365) {
    gy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }

  let gd = days + 1;
  const salA = [
    0,
    31,
    (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0 ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ];

  let gm = 0;
  for (; gm < 13 && gd > salA[gm]; gm++) {
    gd -= salA[gm];
  }

  return { gy, gm, gd };
}

function isJalaliLeapYear(jy: number) {
  const r = divMod(jy + 1595, 33).r;
  return [1, 5, 9, 13, 17, 22, 26, 30].includes(r);
}

function getJalaliMonthDays(jy: number, jm: number) {
  if (jm >= 1 && jm <= 6) return 31;
  if (jm >= 7 && jm <= 11) return 30;
  return isJalaliLeapYear(jy) ? 30 : 29;
}

function isoDateToJalaliParts(isoDate: string | null | undefined) {
  if (!isoDate) return { year: '', month: '', day: '' };
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate.trim());
  if (!match) return { year: '', month: '', day: '' };
  const gy = Number(match[1]);
  const gm = Number(match[2]);
  const gd = Number(match[3]);
  if (!gy || !gm || !gd) return { year: '', month: '', day: '' };
  const { jy, jm, jd } = gregorianToJalali(gy, gm, gd);
  return {
    year: String(jy),
    month: String(jm),
    day: String(jd),
  };
}

function jalaliPartsToIsoDate(yearStr: string, monthStr: string, dayStr: string): string | null {
  const jy = Number(yearStr);
  const jm = Number(monthStr);
  const jd = Number(dayStr);
  if (!jy || !jm || !jd) return null;
  if (jm < 1 || jm > 12) return null;
  const maxDay = getJalaliMonthDays(jy, jm);
  if (jd < 1 || jd > maxDay) return null;
  const { gy, gm, gd } = jalaliToGregorian(jy, jm, jd);
  const mm = String(gm).padStart(2, '0');
  const dd = String(gd).padStart(2, '0');
  return `${gy}-${mm}-${dd}`;
}

function formatInterviewDateTime(isoStr: string | null | undefined): string {
  if (!isoStr) return 'تعیین‌نشده';
  const dt = new Date(isoStr);
  if (Number.isNaN(dt.getTime())) return isoStr;
  const { jy, jm, jd } = gregorianToJalali(dt.getFullYear(), dt.getMonth() + 1, dt.getDate());
  const hh = String(dt.getHours()).padStart(2, '0');
  const mm = String(dt.getMinutes()).padStart(2, '0');
  return `${jy}/${String(jm).padStart(2, '0')}/${String(jd).padStart(2, '0')} - ${hh}:${mm}`;
}

function formatInterviewMode(mode: string | null | undefined): string {
  if (mode === 'in_person') return 'حضوری';
  if (mode === 'phone') return 'تلفنی';
  return 'آنلاین';
}

function formatInterviewStatus(status: string | null | undefined): {
  label: string;
  className: string;
} {
  if (status === 'accepted') {
    return {
      label: 'تایید شده توسط شما',
      className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    };
  }
  if (status === 'declined') {
    return {
      label: 'رد شده توسط شما',
      className: 'bg-rose-50 text-rose-700 border-rose-200',
    };
  }
  return {
    label: 'در انتظار پاسخ شما',
    className: 'bg-amber-50 text-amber-800 border-amber-200',
  };
}

function classifyCandidateExpiry(
  expiresAtIso: string | null | undefined,
  nowMs: number
): Exclude<CandidateExpiryFilter, 'all'> {
  if (!expiresAtIso) return 'active';
  const targetMs = new Date(expiresAtIso).getTime();
  if (Number.isNaN(targetMs)) return 'active';
  const diffMs = targetMs - nowMs;
  if (diffMs <= 0) return 'expired';
  if (diffMs <= 24 * 60 * 60 * 1000) return 'expiring_soon';
  return 'active';
}

function extractScenarioMeta(scenarios: RawCandidateInvitation['scenarios']) {
  const sc = Array.isArray(scenarios) ? scenarios[0] : scenarios;
  const orgRaw = sc?.organizations;
  const org = Array.isArray(orgRaw) ? orgRaw[0] : orgRaw;

  return {
    title: sc?.title ?? 'چالش بدون عنوان',
    organization_name: org?.name ?? null,
  };
}

function isRealFullName(fullName: string | null | undefined, email: string | null | undefined) {
  const cleaned = (fullName || '').trim();
  if (!cleaned || cleaned.length < 3) return false;
  if (!cleaned.includes(' ')) return false;
  const emailPrefix = (email || '').split('@')[0]?.trim().toLowerCase();
  if (emailPrefix && cleaned.toLowerCase() === emailPrefix) return false;
  return true;
}

export default function ChallengesPage() {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();
  const { role, organizationId, isReviewer, loading: roleLoading } = useUserRole();
  const quota = useOrganizationQuota(organizationId);

  const canManageScenarios = Boolean(
    isReviewer || role === 'company' || role === 'admin'
  );

  const isCreateChallengeBlocked =
    Boolean(organizationId) && !quota.loading && quota.isQuotaExceeded;

  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [candidateProfile, setCandidateProfile] = useState<CandidateProfileData | null>(null);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);

  const [onboardingFullName, setOnboardingFullName] = useState('');
  const [birthYear, setBirthYear] = useState('');
  const [birthMonth, setBirthMonth] = useState('');
  const [birthDay, setBirthDay] = useState('');
  const [onboardingFieldOfStudy, setOnboardingFieldOfStudy] = useState('');
  const [savingOnboarding, setSavingOnboarding] = useState(false);

  const [scenarios, setScenarios] = useState<ScenarioItem[]>([]);
  const [candidateChallenges, setCandidateChallenges] = useState<SimpleCandidateChallenge[]>([]);
  const [interviewRequests, setInterviewRequests] = useState<CandidateInterviewItem[]>([]);
  const [updatingInterviewId, setUpdatingInterviewId] = useState<string | null>(null);

  // State فیلترها
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState('all');
  const [candidateExpiryFilter, setCandidateExpiryFilter] = useState<CandidateExpiryFilter>('all');

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  // State مربوط به ویرایش چالش
  const [editingScenario, setEditingScenario] = useState<ScenarioItem | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editDifficulty, setEditDifficulty] = useState('');
  const [editDuration, setEditDuration] = useState<number>(60);
  const [editProblemStatement, setEditProblemStatement] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // State مربوط به حذف چالش
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [nowDate, setNowDate] = useState<Date | null>(null);

  useEffect(() => {
    setNowDate(new Date());
  }, []);

  const jalaliYears = useMemo(() => {
    if (!nowDate) return [];
    const currentJy = gregorianToJalali(
      nowDate.getFullYear(),
      nowDate.getMonth() + 1,
      nowDate.getDate()
    ).jy;
    const minJy = currentJy - 90;
    const maxJy = currentJy - 14;
    const list: number[] = [];
    for (let y = maxJy; y >= minJy; y--) {
      list.push(y);
    }
    return list;
  }, [nowDate]);

  const availableDays = useMemo(() => {
    const jy = Number(birthYear) || 1378;
    const jm = Number(birthMonth) || 1;
    const count = getJalaliMonthDays(jy, jm);
    return Array.from({ length: count }, (_, idx) => idx + 1);
  }, [birthYear, birthMonth]);

  useEffect(() => {
    if (!birthDay) return;
    const maxDay = availableDays.length;
    if (Number(birthDay) > maxDay) {
      setBirthDay(String(maxDay));
    }
  }, [availableDays, birthDay]);

  const availableCategories = useMemo(() => {
    const set = new Set<string>();
    for (const s of scenarios) {
      const cat = (s.category || '').trim();
      if (cat) set.add(cat);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'fa'));
  }, [scenarios]);

  const availableDifficulties = useMemo(() => {
    const set = new Set<string>();
    for (const s of scenarios) {
      const diff = (s.difficulty || '').trim();
      if (diff) set.add(diff);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'fa'));
  }, [scenarios]);

  const filteredScenarios = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scenarios.filter((item) => {
      if (selectedCategory !== 'all' && (item.category || '').trim() !== selectedCategory) {
        return false;
      }
      if (
        selectedDifficulty !== 'all' &&
        (item.difficulty || '').trim() !== selectedDifficulty
      ) {
        return false;
      }
      if (q) {
        const titleMatch = (item.title || '').toLowerCase().includes(q);
        const descMatch = (item.problem_statement || '').toLowerCase().includes(q);
        const catMatch = (item.category || '').toLowerCase().includes(q);
        if (!titleMatch && !descMatch && !catMatch) return false;
      }
      return true;
    });
  }, [scenarios, searchQuery, selectedCategory, selectedDifficulty]);

  const filteredCandidateChallenges = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const nowMs = Date.now();
    return candidateChallenges.filter((item) => {
      if (candidateExpiryFilter !== 'all') {
        const state = classifyCandidateExpiry(item.expires_at, nowMs);
        if (state !== candidateExpiryFilter) return false;
      }
      if (q) {
        const titleMatch = (item.title || '').toLowerCase().includes(q);
        const orgMatch = (item.organization_name || '').toLowerCase().includes(q);
        if (!titleMatch && !orgMatch) return false;
      }
      return true;
    });
  }, [candidateChallenges, candidateExpiryFilter, searchQuery]);

  const hasActiveFilters = useMemo(() => {
    if (searchQuery.trim() !== '') return true;
    if (canManageScenarios) {
      return selectedCategory !== 'all' || selectedDifficulty !== 'all';
    }
    return candidateExpiryFilter !== 'all';
  }, [
    canManageScenarios,
    candidateExpiryFilter,
    searchQuery,
    selectedCategory,
    selectedDifficulty,
  ]);

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedDifficulty('all');
    setCandidateExpiryFilter('all');
  };

  const openProfileEditor = useCallback(() => {
    if (!candidateProfile) return;
    setErrorMsg(null);
    setActionMsg(null);
    setOnboardingFullName(candidateProfile.full_name || '');
    const jParts = isoDateToJalaliParts(candidateProfile.birth_date);
    setBirthYear(jParts.year);
    setBirthMonth(jParts.month);
    setBirthDay(jParts.day);
    setOnboardingFieldOfStudy(candidateProfile.field_of_study || '');
    setEditingProfile(true);
  }, [candidateProfile]);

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

    setCurrentUserId(user.id);

    if (canManageScenarios) {
      setNeedsOnboarding(false);
      setEditingProfile(false);
      setInterviewRequests([]);

      const isGlobalAdminWithoutOrg = role === 'admin' && !organizationId;

      if (!isGlobalAdminWithoutOrg && !organizationId) {
        setScenarios([]);
        setLoading(false);
        return;
      }

      let query = supabase
        .from('scenarios')
        .select(
          'id, title, category, difficulty, duration_minutes, problem_statement, organization_id'
        );

      if (!isGlobalAdminWithoutOrg && organizationId) {
        query = query.eq('organization_id', organizationId);
      }

      const { data, error } = await query.order('title', { ascending: true });

      setLoading(false);
      if (error) {
        setErrorMsg('خطا در دریافت لیست چالش‌ها: ' + error.message);
        return;
      }

      setScenarios((data as ScenarioItem[]) || []);
      return;
    }

    const { data: userRow, error: userErr } = await supabase
      .from('users')
      .select('full_name, birth_date, field_of_study, email')
      .eq('id', user.id)
      .maybeSingle();

    if (userErr) {
      setErrorMsg('خطا در دریافت اطلاعات کاربری: ' + userErr.message);
      setLoading(false);
      return;
    }

    const typedProfile: CandidateProfileData = {
      full_name: userRow?.full_name ?? null,
      birth_date: userRow?.birth_date ?? null,
      field_of_study: userRow?.field_of_study ?? null,
      email: userRow?.email ?? user.email ?? null,
    };
    setCandidateProfile(typedProfile);

    const profileComplete =
      isRealFullName(typedProfile.full_name, typedProfile.email) &&
      Boolean(typedProfile.birth_date) &&
      Boolean((typedProfile.field_of_study || '').trim());

    if (!profileComplete) {
      setOnboardingFullName(
        isRealFullName(typedProfile.full_name, typedProfile.email)
          ? typedProfile.full_name || ''
          : ''
      );
      const jParts = isoDateToJalaliParts(typedProfile.birth_date);
      setBirthYear(jParts.year);
      setBirthMonth(jParts.month);
      setBirthDay(jParts.day);
      setOnboardingFieldOfStudy(typedProfile.field_of_study || '');
      setNeedsOnboarding(true);
      setLoading(false);
      return;
    }

    setNeedsOnboarding(false);

    if (!user.email) {
      setCandidateChallenges([]);
      setLoading(false);
      return;
    }

    const [
      { data: invData, error: invError },
      { data: interviewRows },
      { data: userAttempts, error: attemptsError },
    ] = await Promise.all([
      supabase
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
        .order('created_at', { ascending: false }),
      supabase
        .from('interview_requests')
        .select('id, status, mode, scheduled_at, notes, created_at')
        .eq('candidate_id', user.id)
        .order('created_at', { ascending: false }),
      supabase.from('attempts').select('id, scenario_id, status'),
    ]);

    setLoading(false);

    if (invError) {
      setErrorMsg('خطا در دریافت لیست دعوت‌ها: ' + invError.message);
      return;
    }

    if (attemptsError) {
      console.warn('Attempts query warning:', attemptsError.message);
    }

    const completedScenarioIds = new Set<string>();
    const inProgressScenarioIds = new Set<string>();
    const completedAttemptByScenarioId = new Map<string, string>();

    (userAttempts || []).forEach((att) => {
      const scenarioId = String(att.scenario_id ?? '').trim();
      if (!scenarioId) return;

      console.log('userAttempts:', userAttempts);
console.log('invData scenario_ids:', (invData || []).map((x) => x.scenario_id));

      const st = String(att.status || '').trim().toLowerCase();
      const isDone = COMPLETED_ATTEMPT_STATUSES.has(st);

      if (isDone) {
        completedScenarioIds.add(scenarioId);
        inProgressScenarioIds.delete(scenarioId);
        if (att.id) {
          completedAttemptByScenarioId.set(scenarioId, String(att.id));
        }
      } else if (!completedScenarioIds.has(scenarioId)) {
        inProgressScenarioIds.add(scenarioId);
      }
    });

    const formatted: SimpleCandidateChallenge[] = ((invData ?? []) as RawCandidateInvitation[]).map(
      (row) => {
        const scenarioKey = String(row.scenario_id ?? '');
        const meta = extractScenarioMeta(row.scenarios);
        return {
          id: row.id,
          is_completed: completedScenarioIds.has(scenarioKey),
          is_in_progress: inProgressScenarioIds.has(scenarioKey),
          attempt_id: completedAttemptByScenarioId.get(scenarioKey) ?? null,
          title: meta.title,
          organization_name: meta.organization_name,
          expires_at: row.expires_at,
          hidden_for_candidate: Boolean(row.hidden_for_candidate),
        };
      }
    );

    setCandidateChallenges(formatted);
    setInterviewRequests((interviewRows as CandidateInterviewItem[]) || []);
  }, [canManageScenarios, organizationId, role, router, supabase]);

  useEffect(() => {
    if (roleLoading) return;
    loadScenarios();
  }, [loadScenarios, roleLoading]);

  const handleRespondInterview = async (
    interviewId: string,
    nextStatus: 'accepted' | 'declined'
  ) => {
    if (!currentUserId) return;
    setErrorMsg(null);
    setActionMsg(null);
    setUpdatingInterviewId(interviewId);

    const { error } = await supabase
      .from('interview_requests')
      .update({ status: nextStatus })
      .eq('id', interviewId)
      .eq('candidate_id', currentUserId);

    setUpdatingInterviewId(null);

    if (error) {
      setErrorMsg('خطا در ثبت پاسخ دعوت مصاحبه: ' + error.message);
      return;
    }

    setInterviewRequests((prev) =>
      prev.map((item) => (item.id === interviewId ? { ...item, status: nextStatus } : item))
    );
    setActionMsg(
      nextStatus === 'accepted'
        ? 'دعوت به مصاحبه تایید شد.'
        : 'دعوت به مصاحبه رد شد.'
    );
  };

  const handleSaveOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUserId) return;

    const trimmedName = onboardingFullName.trim();
    const trimmedField = onboardingFieldOfStudy.trim();
    const isoBirthDate = jalaliPartsToIsoDate(birthYear, birthMonth, birthDay);

    if (!trimmedName || !trimmedName.includes(' ')) {
      setErrorMsg('لطفاً نام و نام خانوادگی کامل خود را وارد کنید.');
      return;
    }

    if (!isoBirthDate) {
      setErrorMsg('لطفاً تاریخ تولد شمسی معتبر (سال، ماه و روز) انتخاب کنید.');
      return;
    }

    if (!trimmedField) {
      setErrorMsg('لطفاً رشته تحصیلی خود را وارد کنید.');
      return;
    }

    setSavingOnboarding(true);
    setErrorMsg(null);
    setActionMsg(null);

    const wasInitialOnboarding = needsOnboarding;

    const { error } = await supabase
      .from('users')
      .update({
        full_name: trimmedName,
        birth_date: isoBirthDate,
        field_of_study: trimmedField,
      })
      .eq('id', currentUserId);

    setSavingOnboarding(false);

    if (error) {
      setErrorMsg('خطا در ذخیره اطلاعات پروفایل: ' + error.message);
      return;
    }

    setCandidateProfile((prev) => ({
      full_name: trimmedName,
      birth_date: isoBirthDate,
      field_of_study: trimmedField,
      email: prev?.email ?? null,
    }));
    setNeedsOnboarding(false);
    setEditingProfile(false);
    setActionMsg(
      wasInitialOnboarding
        ? 'اطلاعات شما با موفقیت ثبت شد.'
        : 'تغییرات پروفایل شما با موفقیت ذخیره شد.'
    );

    if (wasInitialOnboarding) {
      await loadScenarios();
    }
  };

  const handleHideCandidateChallenge = async (invitationId: string) => {
    setErrorMsg(null);
    setActionMsg(null);

    const { error } = await supabase
      .from('challenge_invitations')
      .update({ hidden_for_candidate: true })
      .eq('id', invitationId);

    if (error) {
      setErrorMsg('خطا در حذف چالش از لیست: ' + error.message);
      return;
    }

    setCandidateChallenges((prev) => prev.filter((item) => item.id !== invitationId));
    setActionMsg('چالش از لیست شما حذف شد.');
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
      setErrorMsg('عنوان چالش الزامی است.');
      return;
    }

    setSavingEdit(true);
    setErrorMsg(null);
    setActionMsg(null);

    const payload = {
      title: editTitle.trim(),
      category: editCategory.trim() || 'عمومی',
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
      setErrorMsg('خطا در ویرایش چالش: ' + error.message);
      return;
    }

    setScenarios((prev) =>
      prev.map((s) => (s.id === editingScenario.id ? { ...s, ...payload } : s))
    );
    setEditingScenario(null);
    setActionMsg('چالش با موفقیت ویرایش شد.');
  };

  const handleDeleteScenario = async (e: React.MouseEvent, item: ScenarioItem) => {
    e.stopPropagation();
    setErrorMsg(null);
    setActionMsg(null);

    const confirmed = window.confirm(
      `آیا از حذف چالش «${item.title}» مطمئن هستید؟ این عملیات قابل بازگشت نیست.`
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
          'این چالش دارای دعوت‌نامه یا تلاش ثبت‌شده است و امکان حذف مستقیم آن وجود ندارد. ابتدا موارد وابسته را حذف کنید.'
        );
      } else {
        setErrorMsg('خطا در حذف چالش: ' + error.message);
      }
      return;
    }

    setScenarios((prev) => prev.filter((s) => s.id !== item.id));
    setActionMsg('چالش با موفقیت حذف شد.');
  };

  const displayFullName =
    !canManageScenarios && isRealFullName(candidateProfile?.full_name, candidateProfile?.email)
      ? candidateProfile?.full_name?.trim()
      : null;

  const showProfileForm = !canManageScenarios && (needsOnboarding || editingProfile);

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
            <FolderKanban className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold text-slate-900">
                {canManageScenarios ? 'چالش‌ها و سناریوهای سنجش' : 'چالش‌های من'}
              </h1>
              {displayFullName && (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>{displayFullName}</span>
                </span>
              )}
              {!canManageScenarios && !needsOnboarding && candidateProfile && (
                <button
                  type="button"
                  onClick={openProfileEditor}
                  className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
                >
                  <Pencil className="w-3 h-3" />
                  <span>ویرایش پروفایل</span>
                </button>
              )}
            </div>
            <p className="text-sm text-slate-500 mt-0.5">
              {canManageScenarios
                ? 'یک سناریو را انتخاب کنید تا وارد محیط حل مسئله و ارسال گزارش شوید'
                : 'چالش‌های فعال و در مهلت مقرر برای شما'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {canManageScenarios && (
            <button
              type="button"
              disabled={isCreateChallengeBlocked}
              title={
                isCreateChallengeBlocked
                  ? `سقف سهمیه سازمان تمام شده است (${quota.usedThisMonth} از ${quota.monthlyLimit})`
                  : undefined
              }
              onClick={() => {
                if (isCreateChallengeBlocked) return;
                router.push('/challenges/new');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-indigo-600"
            >
              <Plus className="w-4 h-4" />
              <span>
                {isCreateChallengeBlocked ? 'سقف سهمیه تمام شده است' : 'ساخت چالش جدید'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              if (!canManageScenarios && needsOnboarding) {
                setErrorMsg('ابتدا اطلاعات پایه پروفایل خود را تکمیل کنید.');
                return;
              }
              router.push('/dashboard');
            }}
            className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <span>بازگشت به داشبورد</span>
            <ArrowLeft className="w-4 h-4" />
          </button>

          <LogoutButton />
        </div>
      </div>

      {canManageScenarios && isCreateChallengeBlocked && (
        <div className="p-4 rounded-xl bg-amber-50 text-amber-900 border border-amber-200 text-sm flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold">سقف سهمیه سازمان تمام شده است</p>
            <p className="text-xs text-amber-800">
              مصرف ماهانه: {quota.usedThisMonth} از سقف {quota.monthlyLimit} (توکن اضافه: {quota.extraTokensBalance}، باقی‌مانده کل: {quota.remaining}). امکان ساخت چالش جدید وجود ندارد.
            </p>
          </div>
        </div>
      )}

      {actionMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-sm">
          {actionMsg}
        </div>
      )}

      {(loading || roleLoading) && (
        <div className="py-12 text-center text-slate-500">در حال بارگذاری چالش‌ها...</div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-sm">
          {errorMsg}
        </div>
      )}

      {/* فرم تکمیل / ویرایش اطلاعات کارجو */}
      {!loading && !roleLoading && showProfileForm && (
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 max-w-xl mx-auto space-y-4">
          <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-slate-900">
                {editingProfile ? 'ویرایش پروفایل کارجو' : 'تکمیل اطلاعات کارجو'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500">
                {editingProfile
                  ? 'اطلاعات پایه خود را به‌روزرسانی کنید.'
                  : 'پیش از ورود به داشبورد و مشاهده چالش‌ها، لطفاً اطلاعات پایه خود را وارد کنید.'}
              </p>
            </div>
            {editingProfile && !needsOnboarding && (
              <button
                type="button"
                onClick={() => setEditingProfile(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <form onSubmit={handleSaveOnboarding} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                نام و نام خانوادگی *
              </label>
              <input
                type="text"
                required
                value={onboardingFullName}
                onChange={(e) => setOnboardingFullName(e.target.value)}
                placeholder="مثلاً: مهران قاسمی"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                تاریخ تولد (شمسی) *
              </label>
              <div className="grid grid-cols-3 gap-2.5">
                <select
                  required
                  value={birthDay}
                  onChange={(e) => setBirthDay(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="">روز</option>
                  {availableDays.map((d) => (
                    <option key={d} value={String(d)}>
                      {d}
                    </option>
                  ))}
                </select>

                <select
                  required
                  value={birthMonth}
                  onChange={(e) => setBirthMonth(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="">ماه</option>
                  {JALALI_MONTHS.map((name, index) => (
                    <option key={name} value={String(index + 1)}>
                      {name}
                    </option>
                  ))}
                </select>

                <select
                  required
                  value={birthYear}
                  onChange={(e) => setBirthYear(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="">سال</option>
                  {jalaliYears.map((y) => (
                    <option key={y} value={String(y)}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                رشته تحصیلی *
              </label>
              <input
                type="text"
                required
                value={onboardingFieldOfStudy}
                onChange={(e) => setOnboardingFieldOfStudy(e.target.value)}
                placeholder="مثلاً: مهندسی کامپیوتر"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              {editingProfile && !needsOnboarding && (
                <button
                  type="button"
                  onClick={() => setEditingProfile(false)}
                  className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  انصراف
                </button>
              )}
              <button
                type="submit"
                disabled={savingOnboarding}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white transition cursor-pointer"
              >
                {savingOnboarding
                  ? 'در حال ثبت...'
                  : editingProfile
                  ? 'ذخیره تغییرات'
                  : 'ثبت اطلاعات و ورود'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* نوار فیلتر و جستجو برای کارجو و مدیر */}
      {!loading && !roleLoading && !errorMsg && !showProfileForm && (
        <section className="bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <Filter className="w-3.5 h-3.5 text-indigo-600" />
              <span>فیلتر و جستجو</span>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>پاک کردن فیلترها</span>
              </button>
            )}
          </div>

          <div
            className={`grid grid-cols-1 gap-3 ${
              canManageScenarios ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
            }`}
          >
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  canManageScenarios
                    ? 'جستجو در عنوان، دسته یا شرح چالش...'
                    : 'جستجو در نام چالش یا سازمان...'
                }
                className="w-full pr-9 pl-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>

            {canManageScenarios ? (
              <>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm bg-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="all">همه دسته‌بندی‌ها</option>
                  {availableCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>

                <select
                  value={selectedDifficulty}
                  onChange={(e) => setSelectedDifficulty(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm bg-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="all">همه سطوح دشواری</option>
                  {availableDifficulties.map((diff) => (
                    <option key={diff} value={diff}>
                      {diff}
                    </option>
                  ))}
                </select>
              </>
            ) : (
              <select
                value={candidateExpiryFilter}
                onChange={(e) =>
                  setCandidateExpiryFilter(e.target.value as CandidateExpiryFilter)
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm bg-white focus:outline-none focus:border-indigo-500"
              >
                <option value="all">همه مهلت‌ها</option>
                <option value="active">فعال</option>
                <option value="expiring_soon">نزدیک به اتمام (کمتر از ۲۴ ساعت)</option>
                <option value="expired">منقضی‌شده</option>
              </select>
            )}
          </div>
        </section>
      )}

      {/* نمای کارجو */}
      {!loading && !roleLoading && !errorMsg && !canManageScenarios && !showProfileForm && (
        <div className="space-y-6">
          {filteredCandidateChallenges.length === 0 && hasActiveFilters ? (
            <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 text-slate-500 text-sm space-y-3">
              <p>هیچ چالشی با فیلترهای انتخاب‌شده پیدا نشد.</p>
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>نمایش همه چالش‌ها</span>
              </button>
            </div>
          ) : (
            <SimpleCandidateChallengeList
              items={filteredCandidateChallenges}
              onOpenChallenge={handleOpenCandidateChallenge}
              onHideChallenge={handleHideCandidateChallenge}
            />
          )}

          {interviewRequests.length > 0 && (
            <section className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center gap-2">
                <CalendarClock className="w-5 h-5 text-emerald-600" />
                <h2 className="text-lg font-bold text-slate-900">دعوت‌های مصاحبه شما</h2>
              </div>

              <div className="space-y-3">
                {interviewRequests.map((inv) => {
                  const badge = formatInterviewStatus(inv.status);
                  const isBusy = updatingInterviewId === inv.id;

                  return (
                    <div
                      key={inv.id}
                      className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700">
                            نوع مصاحبه: {formatInterviewMode(inv.mode)}
                          </span>
                          <span
                            className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                        </div>

                        <div className="text-xs text-slate-600">
                          زمان پیشنهادی:{' '}
                          <span className="font-semibold text-slate-800">
                            {formatInterviewDateTime(inv.scheduled_at)}
                          </span>
                        </div>

                        {inv.notes && (
                          <p className="text-xs text-slate-700 leading-6 whitespace-pre-line">
                            {inv.notes}
                          </p>
                        )}
                      </div>

                      {inv.status !== 'accepted' && inv.status !== 'declined' && (
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleRespondInterview(inv.id, 'accepted')}
                            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white transition cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>تایید دعوت</span>
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleRespondInterview(inv.id, 'declined')}
                            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 disabled:opacity-50 transition cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>رد دعوت</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}

      {/* نمای مدیر/سازمان/داور: مدیریت سناریوها */}
      {!loading && !roleLoading && !errorMsg && canManageScenarios && scenarios.length === 0 && (
        <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 text-slate-500 text-sm space-y-3">
          <p>هیچ سناریویی برای این سازمان ثبت نشده است.</p>
          <button
            type="button"
            disabled={isCreateChallengeBlocked}
            onClick={() => {
              if (isCreateChallengeBlocked) return;
              router.push('/challenges/new');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-indigo-600"
          >
            <Plus className="w-4 h-4" />
            <span>
              {isCreateChallengeBlocked ? 'سقف سهمیه تمام شده است' : 'اولین چالش را بسازید'}
            </span>
          </button>
        </div>
      )}

      {!loading &&
        !roleLoading &&
        !errorMsg &&
        canManageScenarios &&
        scenarios.length > 0 &&
        filteredScenarios.length === 0 && (
          <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 text-slate-500 text-sm space-y-3">
            <p>هیچ چالشی با فیلترهای انتخاب‌شده پیدا نشد.</p>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>پاک کردن فیلترها</span>
            </button>
          </div>
        )}

      {!loading && !roleLoading && canManageScenarios && filteredScenarios.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredScenarios.map((item) => (
            <div
              key={item.id}
              onClick={() => router.push(`/challenges/${item.id}`)}
              className="cursor-pointer bg-white hover:border-indigo-300 hover:shadow-md transition rounded-2xl p-5 border border-slate-200 shadow-2xs flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold px-3 py-1 rounded-full bg-indigo-50 text-indigo-700">
                    {item.category || 'عمومی'}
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
                      title="ویرایش چالش"
                      className="p-1.5 rounded-lg text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 transition cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === item.id}
                      onClick={(e) => handleDeleteScenario(e, item)}
                      title="حذف چالش"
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
                  <span>مهلت: {item.duration_minutes ?? 60} دقیقه</span>
                </span>
                <span className="font-semibold text-indigo-600">مشاهده و شروع ←</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* مودال ویرایش چالش */}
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
              <h3 className="text-lg font-bold text-slate-900">ویرایش چالش</h3>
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
                  عنوان چالش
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
                    دسته‌بندی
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
                    سطح دشواری
                  </label>
                  <input
                    type="text"
                    value={editDifficulty}
                    onChange={(e) => setEditDifficulty(e.target.value)}
                    placeholder="مثلاً متوسط"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    مدت (دقیقه)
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
                  شرح مسئله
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
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white cursor-pointer"
                >
                  {savingEdit ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}