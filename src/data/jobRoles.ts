export interface JobRoleOption {
  value: string;
  label: string;
  defaultCategory: string;
  suggestPortfolio?: boolean;
}

export const JOB_ROLES: JobRoleOption[] = [
  {
    value: 'frontend-developer',
    label: 'توسعه‌دهنده فرانت‌اند (Frontend Developer)',
    defaultCategory: 'فنی و توسعه',
    suggestPortfolio: false,
  },
  {
    value: 'backend-developer',
    label: 'توسعه‌دهنده بک‌اند (Backend Developer)',
    defaultCategory: 'فنی و توسعه',
    suggestPortfolio: false,
  },
  {
    value: 'ui-ux-designer',
    label: 'طراح UI/UX',
    defaultCategory: 'طراحی محصول و رابط کاربری',
    suggestPortfolio: true,
  },
  {
    value: 'graphic-brand-designer',
    label: 'طراح گرافیک و هویت بصری',
    defaultCategory: 'طراحی و گرافیک',
    suggestPortfolio: true,
  },
  {
    value: 'data-analyst',
    label: 'تحلیل‌گر داده (Data Analyst)',
    defaultCategory: 'داده و هوش تجاری',
    suggestPortfolio: false,
  },
  {
    value: 'seo-content-specialist',
    label: 'کارشناس سئو و تولید محتوا',
    defaultCategory: 'محتوا و بازاریابی',
    suggestPortfolio: true,
  },
  {
    value: 'sales-bd-specialist',
    label: 'کارشناس فروش و توسعه کسب‌وکار',
    defaultCategory: 'فروش و توسعه کسب‌وکار',
    suggestPortfolio: false,
  },
  {
    value: 'other',
    label: 'سایر مشاغل (عنوان دلخواه)',
    defaultCategory: 'عمومی',
    suggestPortfolio: false,
  },
];
