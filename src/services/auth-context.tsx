import type { Session, User } from '@supabase/supabase-js';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

import { AuthService } from './auth.service';
import { unregisterPush } from './push-notifications';
import { supabase } from './client';

type AuthContextValue = {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signInWithEmail: (email: string) => Promise<{ error: unknown | null }>;
  signOut: () => Promise<{ error: unknown | null }>;
  refreshProfile: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    // Safety fallback timer to prevent infinite loading state if session restoration delays
    const timer = setTimeout(() => {
      if (mounted) setLoading(false);
    }, 4000);

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;

      const s = (nextSession ?? null) as Session | null;
      setSession(s);
      setUser(s?.user ?? null);

      if (event === 'INITIAL_SESSION' || event === 'SIGNED_IN' || event === 'SIGNED_OUT') {
        setLoading(false);
        clearTimeout(timer);
      }
    });

    return () => {
      mounted = false;
      clearTimeout(timer);
      subscription.unsubscribe();
    };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      session,
      loading,
      signInWithEmail: async (email: string) => {
        const { error } = await AuthService.signInWithOtp(email);
        return { error: error ?? null };
      },
      signOut: async () => {
        await unregisterPush().catch(() => undefined);
        const { error } = await AuthService.signOut();
        return { error: error ?? null };
      },
      refreshProfile: async () => {
        setUser(u => u ? { ...u } : null);
      }
    }),
    [loading, session, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

