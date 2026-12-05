<<<<<<< HEAD
'use client';

import { useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase';

export type UserRole = 'candidate' | 'company' | 'reviewer' | 'admin';

export function useUserRole() {
  const supabase = useMemo(() => createClient(), []);
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [role, setRole] = useState<UserRole>('candidate');
  const [organizationId, setOrganizationId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadRole() {
      setLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!active) return;

      if (!user) {
        setUserId(null);
        setUserEmail(null);
        setRole('candidate');
        setOrganizationId(null);
        setLoading(false);
        return;
      }

      setUserId(user.id);
      setUserEmail(user.email ?? null);

      const { data: profile } = await supabase
        .from('profiles')
        .select('role, organization_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!active) return;

      const resolvedRole = (profile?.role as UserRole) || 'candidate';
      setRole(resolvedRole);
      setOrganizationId((profile?.organization_id as string | null) ?? null);
      setLoading(false);
    }

    loadRole();

    return () => {
      active = false;
    };
  }, [supabase]);

  const isReviewer = role === 'company' || role === 'reviewer' || role === 'admin';

  return { userId, userEmail, role, organizationId, isReviewer, loading };
=======
'use client';

import { useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase';

export type UserRole = 'candidate' | 'company' | 'reviewer' | 'admin';

export function useUserRole() {
  const supabase = useMemo(() => createClient(), []);
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [role, setRole] = useState<UserRole>('candidate');
  const [organizationId, setOrganizationId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadRole() {
      setLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!active) return;

      if (!user) {
        setUserId(null);
        setUserEmail(null);
        setRole('candidate');
        setOrganizationId(null);
        setLoading(false);
        return;
      }

      setUserId(user.id);
      setUserEmail(user.email ?? null);

      const { data: profile } = await supabase
        .from('profiles')
        .select('role, organization_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!active) return;

      const resolvedRole = (profile?.role as UserRole) || 'candidate';
      setRole(resolvedRole);
      setOrganizationId((profile?.organization_id as string | null) ?? null);
      setLoading(false);
    }

    loadRole();

    return () => {
      active = false;
    };
  }, [supabase]);

  const isReviewer = role === 'company' || role === 'reviewer' || role === 'admin';

  return { userId, userEmail, role, organizationId, isReviewer, loading };
>>>>>>> 485f749d0654fce5897d5af2782a18867abc169a
}