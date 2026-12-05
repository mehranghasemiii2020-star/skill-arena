'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase';
import { useParams, useRouter } from 'next/navigation';

interface InvitationRpcRow {
  id: string;
  token: string;
  scenario_id: string;
  organization_id: string | null;
  candidate_email: string | null;
  created_at: string;
}

function InviteLandingContent() {
  const supabase = useMemo(() => createClient(), []);
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const rawToken = params?.token;

  const cleanToken = useMemo(() => {
    if (!rawToken) return '';
    try {
      return decodeURIComponent(rawToken).trim();
    } catch {
      return String(rawToken).trim();
    }
  }, [rawToken]);

  const [errorText, setErrorText] = useState<string | null>(null);

  useEffect(() => {
    if (!cleanToken) return;

    let active = true;

    async function resolveInvite() {
      setErrorText(null);

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!active) return;

      if (!user) {
        router.replace(`/auth?next=${encodeURIComponent(`/invite/${cleanToken}`)}`);
        return;
      }

      const { data, error } = await supabase.rpc('get_invitation_by_token', {
        p_token: cleanToken,
      });

      if (!active) return;

      const rows = Array.isArray(data)
        ? (data as InvitationRpcRow[])
        : data
          ? ([data] as InvitationRpcRow[])
          : [];

      const invite = rows[0] ?? null;

      if (error || !invite?.scenario_id) {
        setErrorText('Ù„ÛŒÙ†Ú© Ø¯Ø¹ÙˆØª Ù…Ø¹ØªØ¨Ø± Ù†ÛŒØ³Øª ÛŒØ§ Ù…Ù†Ù‚Ø¶ÛŒ Ø´Ø¯Ù‡ Ø§Ø³Øª.');
        return;
      }

      router.replace(`/challenges/${invite.scenario_id}`);
    }

    resolveInvite();

    return () => {
      active = false;
    };
  }, [cleanToken, router, supabase]);

  return (
    <div className="min-h-screen flex items-center justify-center p-6 text-slate-600 text-sm">
      {errorText ? (
        <div className="p-4 rounded-xl bg-rose-50 text-rose-700 border border-rose-200">
          {errorText}
        </div>
      ) : (
        <span>Ø¯Ø± Ø­Ø§Ù„ Ø¢Ù…Ø§Ø¯Ù‡â€ŒØ³Ø§Ø²ÛŒ Ú†Ø§Ù„Ø´ Ø¯Ø¹ÙˆØªâ€ŒØ´Ø¯Ù‡...</span>
      )}
    </div>
  );
}

export default function InviteLandingPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center p-6 text-slate-600 text-sm">
          <span>Ø¯Ø± Ø­Ø§Ù„ Ø¢Ù…Ø§Ø¯Ù‡â€ŒØ³Ø§Ø²ÛŒ Ú†Ø§Ù„Ø´ Ø¯Ø¹ÙˆØªâ€ŒØ´Ø¯Ù‡...</span>
        </div>
      }
    >
      <InviteLandingContent />
    </Suspense>
  );
}
