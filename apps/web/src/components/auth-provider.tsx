"use client";

import type { Session, SupabaseClient, User } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export interface AuthContextValue {
  isLoaded: boolean;
  isSignedIn: boolean;
  user: User | null;
  session: Session | null;
  supabase: SupabaseClient | null;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function SupabaseAuthProvider({ children }: { children: React.ReactNode }) {
  const [supabase] = useState<SupabaseClient | null>(() => createSupabaseBrowserClient());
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

  const signOut = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSession(null);
  }, [supabase]);

  const refreshUser = useCallback(async () => {
    if (!supabase) return;
    const { data } = await supabase.auth.getSession();
    setSession(data.session ?? null);
  }, [supabase]);

  const value = useMemo<AuthContextValue>(
    () => ({
      isLoaded,
      isSignedIn: Boolean(session?.user),
      user: session?.user ?? null,
      session,
      supabase,
      signOut,
      refreshUser,
    }),
    [isLoaded, session, supabase, signOut, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useSupabaseAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useSupabaseAuth must be used inside SupabaseAuthProvider");
  }
  return ctx;
}

export function SignInTrigger({
  children,
  href = "/sign-in",
}: {
  children: React.ReactElement<{ onClick?: (e: React.MouseEvent) => void }>;
  href?: string;
}) {
  const router = useRouter();
  return React.cloneElement(children, {
    onClick: (e: React.MouseEvent) => {
      children.props.onClick?.(e);
      if (!e.defaultPrevented) {
        router.push(href);
      }
    },
  });
}

export function SignOutTrigger({
  children,
  redirectTo = "/",
}: {
  children: React.ReactElement<{ onClick?: (e: React.MouseEvent) => void }>;
  redirectTo?: string;
}) {
  const router = useRouter();
  const { signOut } = useSupabaseAuth();
  return React.cloneElement(children, {
    onClick: async (e: React.MouseEvent) => {
      children.props.onClick?.(e);
      if (!e.defaultPrevented) {
        await signOut();
        router.push(redirectTo);
      }
    },
  });
}
