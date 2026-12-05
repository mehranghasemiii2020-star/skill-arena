'use client';

import Link from 'next/link';

interface BrandLogoProps {
  href?: string;
  subtitle?: string;
}

export function BrandLogo({ href = '/challenges', subtitle }: BrandLogoProps) {
  return (
    <Link href={href} className="inline-flex items-center gap-3 group select-none">
      <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs group-hover:bg-indigo-700 transition">
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
          <path
            d="M15.2 8.8L13.3 13.3L8.8 15.2L10.7 10.7L15.2 8.8Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="12" r="1.5" fill="currentColor" />
        </svg>
      </div>

      <div className="flex flex-col leading-tight">
        <span className="text-lg font-extrabold text-slate-900 group-hover:text-indigo-700 transition">
          Ù…Ù‡Ø§Ø±Øªâ€ŒØ¨Ø§Ù†
        </span>
        {subtitle && (
          <span className="text-[11px] font-medium text-slate-500">
            {subtitle}
          </span>
        )}
      </div>
    </Link>
  );
}
