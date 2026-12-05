export interface JobRoleOption {
  value: string;
  label: string;
  defaultCategory: string;
  suggestPortfolio?: boolean;
}

export const JOB_ROLES: JobRoleOption[] = [
  {
    value: 'frontend-developer',
    label: 'ØªÙˆØ³Ø¹Ù‡â€ŒØ¯Ù‡Ù†Ø¯Ù‡ ÙØ±Ø§Ù†Øªâ€ŒØ§Ù†Ø¯ (Frontend Developer)',
    defaultCategory: 'ÙÙ†ÛŒ Ùˆ ØªÙˆØ³Ø¹Ù‡',
    suggestPortfolio: false,
  },
  {
    value: 'backend-developer',
    label: 'ØªÙˆØ³Ø¹Ù‡â€ŒØ¯Ù‡Ù†Ø¯Ù‡ Ø¨Ú©â€ŒØ§Ù†Ø¯ (Backend Developer)',
    defaultCategory: 'ÙÙ†ÛŒ Ùˆ ØªÙˆØ³Ø¹Ù‡',
    suggestPortfolio: false,
  },
  {
    value: 'ui-ux-designer',
    label: 'Ø·Ø±Ø§Ø­ UI/UX',
    defaultCategory: 'Ø·Ø±Ø§Ø­ÛŒ Ù…Ø­ØµÙˆÙ„ Ùˆ Ø±Ø§Ø¨Ø· Ú©Ø§Ø±Ø¨Ø±ÛŒ',
    suggestPortfolio: true,
  },
  {
    value: 'graphic-brand-designer',
    label: 'Ø·Ø±Ø§Ø­ Ú¯Ø±Ø§ÙÛŒÚ© Ùˆ Ù‡ÙˆÛŒØª Ø¨ØµØ±ÛŒ',
    defaultCategory: 'Ø·Ø±Ø§Ø­ÛŒ Ùˆ Ú¯Ø±Ø§ÙÛŒÚ©',
    suggestPortfolio: true,
  },
  {
    value: 'data-analyst',
    label: 'ØªØ­Ù„ÛŒÙ„â€ŒÚ¯Ø± Ø¯Ø§Ø¯Ù‡ (Data Analyst)',
    defaultCategory: 'Ø¯Ø§Ø¯Ù‡ Ùˆ Ù‡ÙˆØ´ ØªØ¬Ø§Ø±ÛŒ',
    suggestPortfolio: false,
  },
  {
    value: 'seo-content-specialist',
    label: 'Ú©Ø§Ø±Ø´Ù†Ø§Ø³ Ø³Ø¦Ùˆ Ùˆ ØªÙˆÙ„ÛŒØ¯ Ù…Ø­ØªÙˆØ§',
    defaultCategory: 'Ù…Ø­ØªÙˆØ§ Ùˆ Ø¨Ø§Ø²Ø§Ø±ÛŒØ§Ø¨ÛŒ',
    suggestPortfolio: true,
  },
  {
    value: 'sales-bd-specialist',
    label: 'Ú©Ø§Ø±Ø´Ù†Ø§Ø³ ÙØ±ÙˆØ´ Ùˆ ØªÙˆØ³Ø¹Ù‡ Ú©Ø³Ø¨â€ŒÙˆÚ©Ø§Ø±',
    defaultCategory: 'ÙØ±ÙˆØ´ Ùˆ ØªÙˆØ³Ø¹Ù‡ Ú©Ø³Ø¨â€ŒÙˆÚ©Ø§Ø±',
    suggestPortfolio: false,
  },
  {
    value: 'other',
    label: 'Ø³Ø§ÛŒØ± Ù…Ø´Ø§ØºÙ„ (Ø¹Ù†ÙˆØ§Ù† Ø¯Ù„Ø®ÙˆØ§Ù‡)',
    defaultCategory: 'Ø¹Ù…ÙˆÙ…ÛŒ',
    suggestPortfolio: false,
  },
];
