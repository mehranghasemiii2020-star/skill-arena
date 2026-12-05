'use client';

import { useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase';
import type { UploadedPortfolioFile } from './PortfolioUploader';

interface PortfolioViewerProps {
  files?: UploadedPortfolioFile[] | null;
  portfolioLink?: string | null;
  portfolioNote?: string | null;
}

interface SignedFileItem extends UploadedPortfolioFile {
  signedUrl: string | null;
}

export function PortfolioViewer({
  files,
  portfolioLink,
  portfolioNote,
}: PortfolioViewerProps) {
  const supabase = useMemo(() => createClient(), []);
  const [signedFiles, setSignedFiles] = useState<SignedFileItem[]>([]);

  useEffect(() => {
    let active = true;

    async function buildLinks() {
      const list = Array.isArray(files) ? files : [];
      if (!list.length) {
        if (active) setSignedFiles([]);
        return;
      }

      const results = await Promise.all(
        list.map(async (item) => {
          const { data } = await supabase.storage
            .from('challenge-portfolios')
            .createSignedUrl(item.path, 3600);

          return {
            ...item,
            signedUrl: data?.signedUrl ?? null,
          };
        })
      );

      if (active) {
        setSignedFiles(results);
      }
    }

    buildLinks();

    return () => {
      active = false;
    };
  }, [files, supabase]);

  const hasAnyContent =
    signedFiles.length > 0 || Boolean(portfolioLink) || Boolean(portfolioNote);

  if (!hasAnyContent) return null;

  return (
    <div
      dir="rtl"
      className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3"
    >
      <h4 className="text-sm font-bold text-slate-800">
        Ù†Ù…ÙˆÙ†Ù‡ Ú©Ø§Ø± Ø§Ø±Ø³Ø§Ù„â€ŒØ´Ø¯Ù‡ ØªÙˆØ³Ø· Ú©Ø§Ø±Ø¬Ùˆ
      </h4>

      {portfolioNote && (
        <p className="text-xs text-slate-700 bg-slate-50 rounded-xl p-3 border border-slate-100">
          {portfolioNote}
        </p>
      )}

      {portfolioLink && (
        <div className="text-xs">
          <span className="text-slate-500 ml-1">Ù„ÛŒÙ†Ú© Ù†Ù…ÙˆÙ†Ù‡ Ú©Ø§Ø±:</span>
          <a
            href={portfolioLink}
            target="_blank"
            rel="noopener noreferrer"
            dir="ltr"
            className="text-blue-600 hover:underline break-all"
          >
            {portfolioLink}
          </a>
        </div>
      )}

      {signedFiles.length > 0 && (
        <ul className="space-y-2">
          {signedFiles.map((file) => (
            <li
              key={file.path}
              className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-xs"
            >
              <span className="truncate font-medium text-slate-700">
                {file.name}
              </span>
              {file.signedUrl ? (
                <a
                  href={file.signedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-700 font-medium hover:underline mr-3 shrink-0"
                >
                  Ù…Ø´Ø§Ù‡Ø¯Ù‡ / Ø¯Ø§Ù†Ù„ÙˆØ¯
                </a>
              ) : (
                <span className="text-slate-400 mr-3 shrink-0">
                  Ù„ÛŒÙ†Ú© Ù†Ø§Ù…Ø¹ØªØ¨Ø±
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
