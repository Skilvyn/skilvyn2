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
  resendSignupOtp,
  signInOnline,
  signOutOnline,
  signUpOnline,
  verifySignupOtp,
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
  clearDemoStudent,
  demoStudentKind,
  loadDemoStudent,
  saveDemoStudent,
  startDemoStudent,
  type DemoStudentState,
} from '../lib/demoStudent';
import {
  clearDemoAffiliate,
  isDemoAffiliateLogin,
  loadDemoAffiliate,
  startDemoAffiliate,
  type DemoAffiliateState,
} from '../lib/demoAffiliate';
import {
  clearActiveSessionToken,
  getActiveSessionToken,
  isDemoAccountsAllowed,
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
  verifySignupOtp: (email: string, code: string) => Promise<void>;
  resendSignupOtp: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  logoutAllDevices: () => Promise<void>;
  refresh: () => Promise<void>;
  isDemo: boolean;
  updateDemo: (patch: {
    fullName?: string;
    phone?: string;
    gmail?: string;
    photoUrl?: string;
    progressItem?: { type: 'day' | 'lecture'; id: string };
    markPaid?: boolean;
    doubt?: {
      domain_name: string;
      topic: string;
      question: string;
      whatsapp_number: string;
    };
  }) => void;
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
  const [isDemo, setIsDemo] = useState(false);
  const [sessionRevokedReason, setSessionRevokedReason] =
    useState<SessionRevokedReason>(null);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const validatingRef = useRef(false);

  const applyDemo = useCallback((state: DemoStudentState) => {
    setIsDemo(true);
    setProfile(state.profile);
    setOnlineStudent(state.student);
    setAffiliate(null);
    setError(null);
    setSession({ user: { id: state.profile.id, email: state.profile.email } } as Session);
  }, []);

  const applyDemoAffiliate = useCallback((state: DemoAffiliateState) => {
    setIsDemo(true);
    setProfile(state.profile);
    setOnlineStudent(null);
    setAffiliate(state.affiliate);
    setError(null);
    setSession({ user: { id: state.profile.id, email: state.profile.email } } as Session);
  }, []);

  /** Applies whichever demo session is active (only when demo mode is permitted). */
  const applyAnyDemo = useCallback((): boolean => {
    if (!isDemoAccountsAllowed()) {
      clearDemoStudent();
      clearDemoAffiliate();
      return false;
    }
    const student = loadDemoStudent();
    if (student) {
      applyDemo(student);
      return true;
    }
    const partner = loadDemoAffiliate();
    if (partner) {
      applyDemoAffiliate(partner);
      return true;
    }
    return false;
  }, [applyDemo, applyDemoAffiliate]);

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
    if (applyAnyDemo()) return;
    const { data } = await supabase.auth.getSession();
    setSession(data.session);
    if (data.session?.user) {
      await load(data.session.user.id);
    } else {
      setProfile(null);
      setOnlineStudent(null);
      setAffiliate(null);
    }
  }, [applyAnyDemo, load]);

  useEffect(() => {
    let mounted = true;

    (async () => {
      setLoading(true);
      if (applyAnyDemo()) {
        if (!mounted) return;
        setLoading(false);
        return;
      }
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
      if (isDemoAccountsAllowed() && (loadDemoStudent() || loadDemoAffiliate())) return;
      setSession(next);
      if (next?.user) {
        try {
          await load(next.user.id);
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
  }, [applyAnyDemo, load]);

  // Single Active Device Enforcement: periodically & on tab focus revalidate the student's server session.
  // If another device logged in (or an admin revoked this session), immediately sign out Device A.
  const checkActiveDeviceSession = useCallback(async () => {
    if (isDemo || !session?.user || profile?.role !== 'online_student') return;
    if (validatingRef.current) return;
    validatingRef.current = true;
    try {
      const result = await validateDeviceSession();
      if (!result.valid) {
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
  }, [isDemo, session, profile, forceLocalLogout]);

  useEffect(() => {
    if (isDemo || !session?.user || profile?.role !== 'online_student') return;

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
  }, [isDemo, session, profile, checkActiveDeviceSession]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      setError(null);
      setSessionRevokedReason(null);
      if (isDemoAccountsAllowed()) {
        const demoKind = demoStudentKind(email, password);
        if (demoKind) {
          applyDemo(startDemoStudent(demoKind));
          return;
        }
        if (isDemoAffiliateLogin(email, password)) {
          applyDemoAffiliate(startDemoAffiliate());
          return;
        }
      }
      await signInOnline(email, password);
      // Atomically create server session & revoke any previous student device
      await registerDeviceSession();
      await refresh();
    },
    [applyDemo, applyDemoAffiliate, refresh]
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
      if (!result.needsEmailOtp) {
        await registerDeviceSession();
        await refresh();
      }
      return result;
    },
    [refresh]
  );

  const verifySignup = useCallback(
    async (email: string, code: string) => {
      setError(null);
      setSessionRevokedReason(null);
      await verifySignupOtp(email, code);
      await registerDeviceSession();
      await refresh();
    },
    [refresh]
  );

  const resendSignup = useCallback(async (email: string) => {
    await resendSignupOtp(email);
  }, []);

  const updateDemo = useCallback(
    (patch: {
      fullName?: string;
      phone?: string;
      gmail?: string;
      photoUrl?: string;
      progressItem?: { type: 'day' | 'lecture'; id: string };
      markPaid?: boolean;
      doubt?: {
        domain_name: string;
        topic: string;
        question: string;
        whatsapp_number: string;
      };
    }) => {
      if (!isDemoAccountsAllowed()) return;
      const current = loadDemoStudent();
      if (!current) return;
      const progress = patch.progressItem
        ? current.progress.some(
            (item) =>
              item.item_type === patch.progressItem?.type &&
              item.item_id === patch.progressItem?.id
          )
          ? current.progress
          : [
              ...current.progress,
              {
                id: crypto.randomUUID(),
                online_student_id: current.student.id,
                item_type: patch.progressItem.type,
                item_id: patch.progressItem.id,
                completed_at: new Date().toISOString(),
              },
            ]
        : current.progress;

      const doubts = patch.doubt
        ? [
            {
              id: crypto.randomUUID(),
              online_student_id: current.student.id,
              domain_name: patch.doubt.domain_name,
              topic: patch.doubt.topic,
              question: patch.doubt.question,
              whatsapp_number: patch.doubt.whatsapp_number,
              status: 'sent_to_whatsapp',
              created_at: new Date().toISOString(),
            },
            ...(current.doubts ?? []),
          ]
        : current.doubts ?? [];

      const next = saveDemoStudent({
        profile: {
          ...current.profile,
          full_name: patch.fullName ?? current.profile.full_name,
          phone: patch.phone ?? current.profile.phone,
          avatar_url: patch.photoUrl ?? current.profile.avatar_url,
        },
        student: {
          ...current.student,
          phone: patch.phone ?? current.student.phone,
          enrolled_gmail: patch.gmail ?? current.student.enrolled_gmail,
          photo_url: patch.photoUrl ?? current.student.photo_url,
          is_paid: patch.markPaid ? true : current.student.is_paid,
          batch_id: patch.markPaid
            ? current.student.batch_id ?? 'demo-batch'
            : current.student.batch_id,
        },
        progress,
        doubts,
      });
      applyDemo(next);
    },
    [applyDemo]
  );

  const signOut = useCallback(async () => {
    const wasDemo = isDemoAccountsAllowed() && Boolean(loadDemoStudent() || loadDemoAffiliate());
    clearDemoStudent();
    clearDemoAffiliate();
    setIsDemo(false);
    setSessionRevokedReason(null);
    if (!wasDemo) {
      await revokeCurrentSession();
      await signOutOnline().catch(() => undefined);
    }
    clearActiveSessionToken();
    setProfile(null);
    setOnlineStudent(null);
    setAffiliate(null);
    setSession(null);
  }, []);

  const logoutAllDevices = useCallback(async () => {
    clearDemoStudent();
    clearDemoAffiliate();
    setIsDemo(false);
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
      verifySignupOtp: verifySignup,
      resendSignupOtp: resendSignup,
      signOut,
      logoutAllDevices,
      refresh,
      isDemo,
      updateDemo,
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
      verifySignup,
      resendSignup,
      signOut,
      logoutAllDevices,
      refresh,
      isDemo,
      updateDemo,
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
