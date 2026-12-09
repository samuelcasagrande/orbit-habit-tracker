import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { getAuthRedirectUrl, isSupabaseConfigured, supabase } from '../lib/supabase';

export type OAuthProvider = 'google' | 'facebook' | 'apple';

interface AuthActionResult {
  error: string | null;
  requiresEmailConfirmation?: boolean;
}

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  loading: boolean;
  isCloudMode: boolean;
  linkedProviders: {
    google: boolean;
    facebook: boolean;
    apple: boolean;
  };
  signInWithOAuth: (provider: OAuthProvider) => Promise<AuthActionResult>;
  linkOAuthProvider: (provider: OAuthProvider) => Promise<AuthActionResult>;
  signInWithEmail: (email: string, password: string) => Promise<AuthActionResult>;
  signUpWithEmail: (email: string, password: string) => Promise<AuthActionResult>;
  sendPasswordReset: (email: string) => Promise<AuthActionResult>;
  updatePassword: (newPassword: string) => Promise<AuthActionResult>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return;
        setSession(data.session ?? null);
        setLoading(false);
        // Clean PKCE `?code=` query params from the URL after Supabase exchanges the code
        if (window.location.search.includes('code=')) {
          const cleanUrl = `${window.location.pathname}${window.location.hash || '#/'}`;
          window.history.replaceState({}, document.title, cleanUrl);
        }
      })
      .catch(() => {
        if (mounted) setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const user = session?.user ?? null;

  const linkedProviders = useMemo(() => {
    const identities = user?.identities ?? [];
    const providers = new Set(identities.map((id) => id.provider));
    return {
      google: providers.has('google'),
      facebook: providers.has('facebook'),
      apple: providers.has('apple'),
    };
  }, [user]);

  const signInWithOAuth = useCallback(async (provider: OAuthProvider): Promise<AuthActionResult> => {
    if (!supabase) {
      return { error: null };
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: getAuthRedirectUrl(),
      },
    });
    return { error: error ? error.message : null };
  }, []);

  const linkOAuthProvider = useCallback(async (provider: OAuthProvider): Promise<AuthActionResult> => {
    if (!supabase) {
      return { error: null };
    }
    const { error } = await supabase.auth.linkIdentity({
      provider,
      options: {
        redirectTo: getAuthRedirectUrl(),
      },
    });
    return { error: error ? error.message : null };
  }, []);

  const signInWithEmail = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      if (!supabase) {
        return { error: null };
      }
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      return { error: error ? error.message : null };
    },
    []
  );

  const signUpWithEmail = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      if (!supabase) {
        return { error: null };
      }
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: getAuthRedirectUrl(),
        },
      });
      return {
        error: error ? error.message : null,
        requiresEmailConfirmation: !error && !data.session,
      };
    },
    []
  );

  const sendPasswordReset = useCallback(async (email: string): Promise<AuthActionResult> => {
    if (!supabase) {
      return { error: null };
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: getAuthRedirectUrl(),
    });
    return { error: error ? error.message : null };
  }, []);

  const updatePassword = useCallback(async (newPassword: string): Promise<AuthActionResult> => {
    if (!supabase) {
      return { error: null };
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    return { error: error ? error.message : null };
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSession(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user,
      loading,
      isCloudMode: isSupabaseConfigured,
      linkedProviders,
      signInWithOAuth,
      linkOAuthProvider,
      signInWithEmail,
      signUpWithEmail,
      sendPasswordReset,
      updatePassword,
      signOut,
    }),
    [
      session,
      user,
      loading,
      linkedProviders,
      signInWithOAuth,
      linkOAuthProvider,
      signInWithEmail,
      signUpWithEmail,
      sendPasswordReset,
      updatePassword,
      signOut,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
