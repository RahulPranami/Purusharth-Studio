import type { Session, SupabaseClient, User } from '@supabase/supabase-js';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { getSupabaseAuthClient } from '@/lib/supabase-auth';

export interface MobileAuthUser {
  id: string;
  email: string;
  fullName: string;
  firstName: string;
  lastName: string;
  imageUrl: string | undefined;
  primaryEmailAddress: { emailAddress: string } | null;
  update: (patch: { firstName?: string; lastName?: string }) => Promise<void>;
  raw: User;
}

export interface MobileAuthContextValue {
  isLoaded: boolean;
  isSignedIn: boolean;
  userId: string | null;
  user: MobileAuthUser | null;
  session: Session | null;
  supabase: SupabaseClient | null;
  getToken: () => Promise<string | null>;
  signOut: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<MobileAuthContextValue | null>(null);

function normalizeUser(
  raw: User,
  supabase: SupabaseClient | null,
  onRefresh: () => Promise<void>
): MobileAuthUser {
  const meta = (raw.user_metadata ?? {}) as Record<string, string | undefined>;
  const fullName = meta.full_name || meta.name || '';
  const [derivedFirst = '', ...derivedRest] = fullName.split(' ').filter(Boolean);
  const firstName = meta.first_name ?? derivedFirst;
  const lastName = meta.last_name ?? derivedRest.join(' ');
  const email = raw.email ?? '';

  return {
    id: raw.id,
    email,
    fullName: fullName || [firstName, lastName].filter(Boolean).join(' '),
    firstName,
    lastName,
    imageUrl: meta.avatar_url || undefined,
    primaryEmailAddress: email ? { emailAddress: email } : null,
    update: async ({ firstName: nextFirst, lastName: nextLast }) => {
      if (!supabase) return;
      const mergedFirst = nextFirst ?? firstName;
      const mergedLast = nextLast ?? lastName;
      const nextFullName = [mergedFirst.trim(), mergedLast.trim()].filter(Boolean).join(' ');
      const { error } = await supabase.auth.updateUser({
        data: {
          first_name: mergedFirst.trim(),
          last_name: mergedLast.trim(),
          full_name: nextFullName,
        },
      });
      if (error) throw new Error(error.message);
      await supabase
        .from('profiles')
        .update({ full_name: nextFullName })
        .eq('id', raw.id);
      await onRefresh();
    },
    raw,
  };
}

export function SupabaseAuthProvider({ children }: { children: React.ReactNode }) {
  const [supabase] = useState<SupabaseClient | null>(() => getSupabaseAuthClient());
  const [session, setSession] = useState<Session | null>(null);
  const [isLoaded, setIsLoaded] = useState<boolean>(() => supabase === null);

  useEffect(() => {
    if (!supabase) return;
    let active = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        setSession(data.session ?? null);
        setIsLoaded(true);
      })
      .catch(() => {
        if (!active) return;
        setSession(null);
        setIsLoaded(true);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      setIsLoaded(true);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [supabase]);

  const refreshSession = useCallback(async () => {
    if (!supabase) return;
    const { data } = await supabase.auth.getSession();
    setSession(data.session ?? null);
  }, [supabase]);

  const getToken = useCallback(async () => {
    if (!supabase) return null;
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token ?? null;
  }, [supabase]);

  const signOut = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSession(null);
  }, [supabase]);

  const user = useMemo<MobileAuthUser | null>(
    () => (session?.user ? normalizeUser(session.user, supabase, refreshSession) : null),
    [session, supabase, refreshSession]
  );

  const value = useMemo<MobileAuthContextValue>(
    () => ({
      isLoaded,
      isSignedIn: Boolean(session?.user),
      userId: session?.user?.id ?? null,
      user,
      session,
      supabase,
      getToken,
      signOut,
      refreshSession,
    }),
    [isLoaded, session, user, supabase, getToken, signOut, refreshSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useSupabaseAuth(): MobileAuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useSupabaseAuth must be used inside SupabaseAuthProvider');
  }
  return ctx;
}
