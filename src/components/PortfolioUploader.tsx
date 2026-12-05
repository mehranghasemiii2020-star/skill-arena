'use client';

import { useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase';

export interface UploadedPortfolioFile {
  path: string;
  name: string;
  size: number;
  type: string;
}

interface PortfolioUploaderProps {
  scenarioId: string;
  userId: string;
  required?: boolean;
  maxFiles?: number;
  maxSizeMb?: number;
  value: UploadedPortfolioFile[];
  onChange: (files: UploadedPortfolioFile[]) => void;
  portfolioLink: string;
  onPortfolioLinkChange: (val: string) => void;
  portfolioNote: string;
  onPortfolioNoteChange: (val: string) => void;
}

const ACCEPTED_MIME_TYPES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/zip',
  'application/x-zip-compressed',
];

function sanitizeFileName(fileName: string) {
  return fileName
    .replace(/\s+/g, '-')
    .replace(/[^a-zA-Z0-9._-]/g, '')
    .slice(0, 80);
}

export function PortfolioUploader({
  scenarioId,
  userId,
  required = false,
  maxFiles = 3,
  maxSizeMb = 20,
  value,
  onChange,
  portfolioLink,
  onPortfolioLinkChange,
  portfolioNote,
  onPortfolioNoteChange,
}: PortfolioUploaderProps) {
  const supabase = useMemo(() => createClient(), []);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    setErrorMsg(null);
    const selectedFiles = Array.from(e.target.files ?? []);
    e.target.value = '';

    if (!selectedFiles.length) return;

    if (value.length + selectedFiles.length > maxFiles) {
      setErrorMsg(`حداکثر ${maxFiles} فایل می‌توانید ارسال کنید.`);
      return;
    }

    const maxBytes = maxSizeMb * 1024 * 1024;
    const uploadedNow: UploadedPortfolioFile[] = [];

    setUploading(true);
    try {
      for (const file of selectedFiles) {
        if (
          !ACCEPTED_MIME_TYPES.includes(file.type) &&
          !file.name.toLowerCase().endsWith('.zip')
        ) {
          setErrorMsg(
            `فرمت فایل «${file.name}» مجاز نیست. فقط PDF، تصویر یا ZIP ارسال کنید.`
          );
          continue;
        }

        if (file.size > maxBytes) {
          setErrorMsg(
            `حجم فایل «${file.name}» بیشتر از ${maxSizeMb} مگابایت است.`
          );
          continue;
        }

        const safeName = sanitizeFileName(file.name) || 'portfolio-file';
        const storagePath = `user_${userId}/scenario_${scenarioId}/${Date.now()}_${safeName}`;

        const { error } = await supabase.storage
          .from('challenge-portfolios')
          .upload(storagePath, file, {
            cacheControl: '3600',
            upsert: false,
          });

        if (error) {
          setErrorMsg(`خطا در آپلود «${file.name}»: ${error.message}`);
          continue;
        }

        uploadedNow.push({
          path: storagePath,
          name: file.name,
          size: file.size,
          type: file.type || 'application/octet-stream',
        });
      }

      if (uploadedNow.length > 0) {
        onChange([...value, ...uploadedNow]);
      }
    } finally {
      setUploading(false);
    }
  }

  async function handleRemoveFile(targetPath: string) {
    setErrorMsg(null);
    const { error } = await supabase.storage
      .from('challenge-portfolios')
      .remove([targetPath]);

    if (error) {
      setErrorMsg(`خطا در حذف فایل: ${error.message}`);
      return;
    }

    onChange(value.filter((item) => item.path !== targetPath));
  }

  return (
    <div
      dir="rtl"
      className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 space-y-4"
    >
      <div>
        <h3 className="text-sm font-bold text-slate-800">
          نمونه کار و فایل پیوست{' '}
          {required ? (
            <span className="text-rose-600">*</span>
          ) : (
            <span className="text-xs font-normal text-slate-500">
              (اختیاری)
            </span>
          )}
        </h3>
        <p className="text-xs text-slate-600 mt-1">
          اگر نمونه کار مرتبط (طراحی، گرافیک، فایل خروجی یا ZIP) دارید، حداکثر{' '}
          {maxFiles} فایل تا {maxSizeMb} مگابایت بارگذاری کنید.
        </p>
      </div>

      <div>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-400 bg-white px-4 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition">
          <span>
            {uploading
              ? 'در حال آپلود فایل...'
              : 'انتخاب فایل (PDF, PNG, JPG, WEBP, ZIP)'}
          </span>
          <input
            type="file"
            multiple
            accept=".pdf,.png,.jpg,.jpeg,.webp,.zip"
            disabled={uploading || value.length >= maxFiles}
            onChange={handleFileSelect}
            className="hidden"
          />
        </label>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {errorMsg}
        </div>
      )}

      {value.length > 0 && (
        <ul className="space-y-2">
          {value.map((file) => (
            <li
              key={file.path}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
            >
              <span className="truncate font-medium text-slate-700">
                {file.name} ({(file.size / (1024 * 1024)).toFixed(2)} MB)
              </span>
              <button
                type="button"
                onClick={() => handleRemoveFile(file.path)}
                className="text-rose-600 hover:underline mr-3 shrink-0"
              >
                حذف
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="grid grid-cols-1 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            لینک نمونه کار آنلاین (Behance / Dribbble / GitHub - اختیاری)
          </label>
          <input
            type="url"
            dir="ltr"
            placeholder="https://www.behance.net/..."
            value={portfolioLink}
            onChange={(e) => onPortfolioLinkChange(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            توضیح کوتاه درباره نمونه کار (اختیاری)
          </label>
          <textarea
            rows={2}
            placeholder="مثلاً توضیح درباره ابزار طراحی، سبک کار یا نکات فایل..."
            value={portfolioNote}
            onChange={(e) => onPortfolioNoteChange(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800"
          />
        </div>
      </div>
    </div>
  );
}
