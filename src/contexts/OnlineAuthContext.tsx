import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type {
  Affiliate,
  OnlineRole,
  OnlineStudent,
  StudentSignupDetails,
} from '../lib/course.types';
import {
  ensureAccountForCurrentUser,
  fetchOnlineProfile,
  signInOnline,
  signOutOnline,
  signUpOnline,
  type OnlineProfile,
  type SignUpResult,
} from '../services/onlineAuthService';
import {
  ensureAffiliateRow,
  ensureOnlineStudentRow,
  fetchAffiliateByProfile,
  fetchOnlineStudentByProfile,
} from '../services/courseService';
import {
  clearActiveSessionToken,
  getActiveSessionToken,
} from '../lib/security';
import {
  logoutAllMyDevices,
  registerDeviceSession,
  revokeCurrentSession,
  validateDeviceSession,
} from '../services/sessionService';

export type SessionRevokedReason = 'other_device' | 'expired' | 'revoked' | null;

interface OnlineAuthValue {
  session: Session | null;
  user: User | null;
  profile: OnlineProfile | null;
  role: OnlineRole | null;
  onlineStudent: OnlineStudent | null;
  affiliate: Affiliate | null;
  loading: boolean;
  error: string | null;
  sessionRevokedReason: SessionRevokedReason;
  clearSessionRevokedReason: () => void;
  recoveryMode: boolean;
  clearRecoveryMode: () => void;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (params: {
    email: string;
    password: string;
    fullName: string;
    role: OnlineRole;
    phone?: string;
    student?: StudentSignupDetails;
    termsVersion?: string;
  }) => Promise<SignUpResult>;
  signOut: () => Promise<void>;
  logoutAllDevices: () => Promise<void>;
  refresh: () => Promise<void>;
}

const OnlineAuthContext = createContext<OnlineAuthValue | undefined>(undefined);
const SESSION_POLL_MS = 30_000;

export const OnlineAuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<OnlineProfile | null>(null);
  const [onlineStudent, setOnlineStudent] = useState<OnlineStudent | null>(null);
  const [affiliate, setAffiliate] = useState<Affiliate | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sessionRevokedReason, setSessionRevokedReason] =
    useState<SessionRevokedReason>(null);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const validatingRef = useRef(false);

  const forceLocalLogout = useCallback(async (reason: SessionRevokedReason) => {
    clearActiveSessionToken();
    setSessionRevokedReason(reason);
    await supabase.auth.signOut({ scope: 'local' }).catch(() => undefined);
    setSession(null);
    setProfile(null);
    setOnlineStudent(null);
    setAffiliate(null);
  }, []);

  const load = useCallback(async (userId: string) => {
    let p = await fetchOnlineProfile(userId);
    if (!p) {
      try {
        if (await ensureAccountForCurrentUser()) p = await fetchOnlineProfile(userId);
      } catch {
        // fall through to 'Profile not found'
      }
    }
    if (!p) {
      setProfile(null);
      setOnlineStudent(null);
      setAffiliate(null);
      setError('Profile not found.');
      return;
    }
    setProfile(p);
    setError(null);

    const r = p.role as string;
    if (r === 'online_student') {
      let student = await fetchOnlineStudentByProfile(userId);
      if (!student) student = await ensureOnlineStudentRow(userId);
      setOnlineStudent(student);
      setAffiliate(null);
    } else if (r === 'affiliate') {
      let aff = await fetchAffiliateByProfile(userId);
      if (!aff) aff = await ensureAffiliateRow(userId, p.full_name || 'Affiliate');
      setAffiliate(aff);
      setOnlineStudent(null);
    } else {
      setOnlineStudent(null);
      setAffiliate(null);
    }
  }, []);

  const refresh = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    setSession(data.session);
    if (data.session?.user) {
      await load(data.session.user.id);
    } else {
      setProfile(null);
      setOnlineStudent(null);
      setAffiliate(null);
    }
  }, [load]);

  useEffect(() => {
    let mounted = true;

    (async () => {
      setLoading(true);
      const { data } = await supabase.auth.getSession();
      if (!mounted) return;
      setSession(data.session);
      if (data.session?.user) {
        try {
          await load(data.session.user.id);
          // Ensure an existing browser session has a server-side session token
          if (!getActiveSessionToken()) {
            await registerDeviceSession();
          }
        } catch (e) {
          setError(e instanceof Error ? e.message : 'Failed to load account');
        }
      }
      setLoading(false);
    })();

    const { data: sub } = supabase.auth.onAuthStateChange(async (event, next) => {
      if (event === 'PASSWORD_RECOVERY') {
        setRecoveryMode(true);
      }
      setSession(next);
      if (next?.user) {
        try {
          await load(next.user.id);
          // Google OAuth and token refresh never hit signIn()/signUp(), so register here.
          if (
            event === 'SIGNED_IN' ||
            event === 'INITIAL_SESSION' ||
            event === 'TOKEN_REFRESHED' ||
            !getActiveSessionToken()
          ) {
            if (!getActiveSessionToken() || event === 'SIGNED_IN') {
              await registerDeviceSession();
            }
          }
        } catch (e) {
          setError(e instanceof Error ? e.message : 'Failed to load account');
        }
      } else {
        setProfile(null);
        setOnlineStudent(null);
        setAffiliate(null);
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [load]);

  // Single Active Device Enforcement: periodically & on tab focus revalidate the student's server session.
  // If another device logged in (or an admin revoked this session), immediately sign out Device A.
  const checkActiveDeviceSession = useCallback(async () => {
    if (!session?.user || profile?.role !== 'online_student') return;
    if (validatingRef.current) return;
    validatingRef.current = true;
    try {
      // Recover silently if the browser lost the device token (common after OAuth / new tab).
      if (!getActiveSessionToken()) {
        const registered = await registerDeviceSession();
        if (registered) return;
      }
      const result = await validateDeviceSession();
      if (!result.valid) {
        if (result.reason === 'missing_session') {
          const registered = await registerDeviceSession();
          if (registered) return;
        }
        const mapped: SessionRevokedReason =
          result.reason === 'replaced_by_new_device'
            ? 'other_device'
            : result.reason === 'expired'
            ? 'expired'
            : 'revoked';
        await forceLocalLogout(mapped);
      }
    } finally {
      validatingRef.current = false;
    }
  }, [session, profile, forceLocalLogout]);

  useEffect(() => {
    if (!session?.user || profile?.role !== 'online_student') return;

    const timer = window.setInterval(() => {
      void checkActiveDeviceSession();
    }, SESSION_POLL_MS);

    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        void checkActiveDeviceSession();
      }
    };
    const onFocus = () => {
      void checkActiveDeviceSession();
    };

    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onFocus);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onFocus);
    };
  }, [session, profile, checkActiveDeviceSession]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      setError(null);
      setSessionRevokedReason(null);
      await signInOnline(email, password);
      // Atomically create server session & revoke any previous student device
      await registerDeviceSession();
      await refresh();
    },
    [refresh]
  );

  const signUp = useCallback(
    async (params: {
      email: string;
      password: string;
      fullName: string;
      role: OnlineRole;
      phone?: string;
      student?: StudentSignupDetails;
      termsVersion?: string;
    }) => {
      setError(null);
      setSessionRevokedReason(null);
      const result = await signUpOnline(params);
      await registerDeviceSession();
      await refresh();
      return result;
    },
    [refresh]
  );

  const signOut = useCallback(async () => {
    setSessionRevokedReason(null);
    await revokeCurrentSession();
    await signOutOnline().catch(() => undefined);
    clearActiveSessionToken();
    setProfile(null);
    setOnlineStudent(null);
    setAffiliate(null);
    setSession(null);
  }, []);

  const logoutAllDevices = useCallback(async () => {
    setSessionRevokedReason(null);
    await logoutAllMyDevices().catch(() => undefined);
    await supabase.auth.signOut({ scope: 'global' }).catch(() => undefined);
    clearActiveSessionToken();
    setProfile(null);
    setOnlineStudent(null);
    setAffiliate(null);
    setSession(null);
  }, []);

  const clearSessionRevokedReason = useCallback(() => setSessionRevokedReason(null), []);
  const clearRecoveryMode = useCallback(() => setRecoveryMode(false), []);

  const role = useMemo(() => {
    const r = profile?.role;
    if (r === 'online_student' || r === 'affiliate') return r;
    return null;
  }, [profile]);

  const value = useMemo<OnlineAuthValue>(
    () => ({
      session,
      user: session?.user ?? null,
      profile,
      role,
      onlineStudent,
      affiliate,
      loading,
      error,
      sessionRevokedReason,
      clearSessionRevokedReason,
      recoveryMode,
      clearRecoveryMode,
      signIn,
      signUp,
      signOut,
      logoutAllDevices,
      refresh,
    }),
    [
      session,
      profile,
      role,
      onlineStudent,
      affiliate,
      loading,
      error,
      sessionRevokedReason,
      clearSessionRevokedReason,
      recoveryMode,
      clearRecoveryMode,
      signIn,
      signUp,
      signOut,
      logoutAllDevices,
      refresh,
    ]
  );

  return (
    <OnlineAuthContext.Provider value={value}>
      {children}
    </OnlineAuthContext.Provider>
  );
};

export function useOnlineAuth(): OnlineAuthValue {
  const ctx = useContext(OnlineAuthContext);
  if (!ctx) throw new Error('useOnlineAuth must be used within OnlineAuthProvider');
  return ctx;
}
