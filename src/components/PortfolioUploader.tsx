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
      setErrorMsg(`Ø­Ø¯Ø§Ú©Ø«Ø± ${maxFiles} ÙØ§ÛŒÙ„ Ù…ÛŒâ€ŒØªÙˆØ§Ù†ÛŒØ¯ Ø§Ø±Ø³Ø§Ù„ Ú©Ù†ÛŒØ¯.`);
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
            `ÙØ±Ù…Øª ÙØ§ÛŒÙ„ Â«${file.name}Â» Ù…Ø¬Ø§Ø² Ù†ÛŒØ³Øª. ÙÙ‚Ø· PDFØŒ ØªØµÙˆÛŒØ± ÛŒØ§ ZIP Ø§Ø±Ø³Ø§Ù„ Ú©Ù†ÛŒØ¯.`
          );
          continue;
        }

        if (file.size > maxBytes) {
          setErrorMsg(
            `Ø­Ø¬Ù… ÙØ§ÛŒÙ„ Â«${file.name}Â» Ø¨ÛŒØ´ØªØ± Ø§Ø² ${maxSizeMb} Ù…Ú¯Ø§Ø¨Ø§ÛŒØª Ø§Ø³Øª.`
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
          setErrorMsg(`Ø®Ø·Ø§ Ø¯Ø± Ø¢Ù¾Ù„ÙˆØ¯ Â«${file.name}Â»: ${error.message}`);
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
      setErrorMsg(`Ø®Ø·Ø§ Ø¯Ø± Ø­Ø°Ù ÙØ§ÛŒÙ„: ${error.message}`);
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
          Ù†Ù…ÙˆÙ†Ù‡ Ú©Ø§Ø± Ùˆ ÙØ§ÛŒÙ„ Ù¾ÛŒÙˆØ³Øª{' '}
          {required ? (
            <span className="text-rose-600">*</span>
          ) : (
            <span className="text-xs font-normal text-slate-500">
              (Ø§Ø®ØªÛŒØ§Ø±ÛŒ)
            </span>
          )}
        </h3>
        <p className="text-xs text-slate-600 mt-1">
          Ø§Ú¯Ø± Ù†Ù…ÙˆÙ†Ù‡ Ú©Ø§Ø± Ù…Ø±ØªØ¨Ø· (Ø·Ø±Ø§Ø­ÛŒØŒ Ú¯Ø±Ø§ÙÛŒÚ©ØŒ ÙØ§ÛŒÙ„ Ø®Ø±ÙˆØ¬ÛŒ ÛŒØ§ ZIP) Ø¯Ø§Ø±ÛŒØ¯ØŒ Ø­Ø¯Ø§Ú©Ø«Ø±{' '}
          {maxFiles} ÙØ§ÛŒÙ„ ØªØ§ {maxSizeMb} Ù…Ú¯Ø§Ø¨Ø§ÛŒØª Ø¨Ø§Ø±Ú¯Ø°Ø§Ø±ÛŒ Ú©Ù†ÛŒØ¯.
        </p>
      </div>

      <div>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-400 bg-white px-4 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition">
          <span>
            {uploading
              ? 'Ø¯Ø± Ø­Ø§Ù„ Ø¢Ù¾Ù„ÙˆØ¯ ÙØ§ÛŒÙ„...'
              : 'Ø§Ù†ØªØ®Ø§Ø¨ ÙØ§ÛŒÙ„ (PDF, PNG, JPG, WEBP, ZIP)'}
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
                Ø­Ø°Ù
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="grid grid-cols-1 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Ù„ÛŒÙ†Ú© Ù†Ù…ÙˆÙ†Ù‡ Ú©Ø§Ø± Ø¢Ù†Ù„Ø§ÛŒÙ† (Behance / Dribbble / GitHub - Ø§Ø®ØªÛŒØ§Ø±ÛŒ)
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
            ØªÙˆØ¶ÛŒØ­ Ú©ÙˆØªØ§Ù‡ Ø¯Ø±Ø¨Ø§Ø±Ù‡ Ù†Ù…ÙˆÙ†Ù‡ Ú©Ø§Ø± (Ø§Ø®ØªÛŒØ§Ø±ÛŒ)
          </label>
          <textarea
            rows={2}
            placeholder="Ù…Ø«Ù„Ø§Ù‹ ØªÙˆØ¶ÛŒØ­ Ø¯Ø±Ø¨Ø§Ø±Ù‡ Ø§Ø¨Ø²Ø§Ø± Ø·Ø±Ø§Ø­ÛŒØŒ Ø³Ø¨Ú© Ú©Ø§Ø± ÛŒØ§ Ù†Ú©Ø§Øª ÙØ§ÛŒÙ„..."
            value={portfolioNote}
            onChange={(e) => onPortfolioNoteChange(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800"
          />
        </div>
      </div>
    </div>
  );
}
