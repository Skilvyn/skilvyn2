import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type {
  AuthSchoolContext,
  AuthStudentContext,
  PortalRole,
  Profile,
} from '../lib/database.types';
import {
  fetchProfile,
  fetchSchoolContext,
  fetchStudentContext,
  mapProfileRoleToPortal,
  signOut as authSignOut,
} from '../services/authService';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  portalRole: PortalRole | null;
  studentContext: AuthStudentContext | null;
  schoolContext: AuthSchoolContext | null;
  loading: boolean;
  error: string | null;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [studentContext, setStudentContext] = useState<AuthStudentContext | null>(null);
  const [schoolContext, setSchoolContext] = useState<AuthSchoolContext | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadUserData = useCallback(async (userId: string) => {
    const profileRow = await fetchProfile(userId);
    if (!profileRow) {
      setProfile(null);
      setStudentContext(null);
      setSchoolContext(null);
      setError('Profile not found for this account.');
      return;
    }

    if (!profileRow.is_active) {
      setProfile(profileRow);
      setStudentContext(null);
      setSchoolContext(null);
      setError('This account is inactive.');
      return;
    }

    setProfile(profileRow);
    setError(null);

    const portal = mapProfileRoleToPortal(profileRow.role);
    if (portal === 'student') {
      const ctx = await fetchStudentContext(userId);
      setStudentContext(ctx);
      setSchoolContext(null);
      if (!ctx) {
        setError('Student record not linked to this account.');
      }
      return;
    }

    if (portal === 'school') {
      const ctx = await fetchSchoolContext(userId);
      setSchoolContext(ctx);
      setStudentContext(null);
      if (!ctx) {
        setError('School record not linked to this account.');
      }
      return;
    }

    setStudentContext(null);
    setSchoolContext(null);
    setError('This account does not have portal access.');
  }, []);

  const refresh = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    const currentSession = data.session;
    setSession(currentSession);

    if (!currentSession?.user) {
      setProfile(null);
      setStudentContext(null);
      setSchoolContext(null);
      setError(null);
      return;
    }

    await loadUserData(currentSession.user.id);
  }, [loadUserData]);

  useEffect(() => {
    let mounted = true;

    const init = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (!mounted) return;
        setSession(data.session);
        if (data.session?.user) {
          await loadUserData(data.session.user.id);
        }
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : 'Failed to restore session.');
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    init();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      setSession(nextSession);
      if (nextSession?.user) {
        setLoading(true);
        try {
          await loadUserData(nextSession.user.id);
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Failed to load account.');
        } finally {
          setLoading(false);
        }
      } else {
        setProfile(null);
        setStudentContext(null);
        setSchoolContext(null);
        setError(null);
        setLoading(false);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadUserData]);

  const signOut = useCallback(async () => {
    await authSignOut();
    setSession(null);
    setProfile(null);
    setStudentContext(null);
    setSchoolContext(null);
    setError(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      profile,
      portalRole: profile ? mapProfileRoleToPortal(profile.role) : null,
      studentContext,
      schoolContext,
      loading,
      error,
      signOut,
      refresh,
    }),
    [session, profile, studentContext, schoolContext, loading, error, signOut, refresh]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
