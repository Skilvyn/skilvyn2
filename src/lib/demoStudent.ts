import type {
  Batch,
  CourseDay,
  CourseDomain,
  OnlineStudent,
  RecordedLecture,
  StudentDoubt,
  StudentProgressItem,
} from './course.types';
import type { OnlineProfile } from '../services/onlineAuthService';
import { TECHSPHERE_30_DAYS, TECHSPHERE_MODULES } from '../data/techSphereCurriculum';

export const DEMO_STUDENT_EMAIL = 'demo.student@skilvyn.com';
export const DEMO_STUDENT_PASSWORD = 'Demo@12345';
export const DEMO_UNPAID_STUDENT_EMAIL = 'unpaid.student@skilvyn.com';
export const DEMO_UNPAID_STUDENT_PASSWORD = 'Unpaid@12345';
const STORAGE_KEY = 'tfe_demo_student_v3';
const UNPAID_STORAGE_KEY = 'tfe_demo_student_unpaid_v1';
const ACTIVE_DEMO_KEY = 'tfe_demo_active';

export const DEMO_STUDENT_ID = 'demo-student';
export const DEMO_UNPAID_STUDENT_ID = 'demo-student-unpaid';
export const DEMO_BATCH_ID = 'demo-batch';

/** Placeholder video target for demo mode only. Replace with real lecture assets in Supabase. */
const DEMO_VIDEO_URL = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
const DEMO_COHORT_START = '2026-12-01';

export type DemoStudentKind = 'paid' | 'unpaid';

export function demoStudentKind(email: string, password: string): DemoStudentKind | null {
  const normalized = email.trim().toLowerCase();
  if (normalized === DEMO_STUDENT_EMAIL && password === DEMO_STUDENT_PASSWORD) return 'paid';
  if (normalized === DEMO_UNPAID_STUDENT_EMAIL && password === DEMO_UNPAID_STUDENT_PASSWORD) {
    return 'unpaid';
  }
  return null;
}

export function isDemoStudentLogin(email: string, password: string): boolean {
  return demoStudentKind(email, password) !== null;
}

export interface DemoStudentState {
  profile: OnlineProfile;
  student: OnlineStudent;
  progress: StudentProgressItem[];
  doubts: StudentDoubt[];
}

export const COURSE_DOMAINS_CATALOG: Array<
  CourseDomain & { highlights: string[] }
> = TECHSPHERE_MODULES.map((m) => ({
  id: m.id,
  display_order: m.number,
  name: m.title,
  duration_days: m.durationDays,
  description: m.objective,
  is_published: true,
  highlights: m.topics.slice(0, 3),
}));

export const demoBatch: Batch = {
  id: DEMO_BATCH_ID,
  batch_number: 1,
  name: 'TechSphere Cohort — Batch #01',
  meet_link: 'https://meet.google.com/new',
  meet_event_id: null,
  schedule_text: 'Weekly Live Doubt-Clearing Sessions · Sundays, 7:00 PM IST',
  instructor_name: 'Skilvyn Academic Faculty',
  enrolled_count: 68,
  start_date: DEMO_COHORT_START,
  end_date: '2026-12-30',
  capacity: 100,
  is_active: true,
};

export const demoDays: CourseDay[] = TECHSPHERE_30_DAYS.map((d) => ({
  id: `day-${d.day}`,
  domain_id: d.moduleId,
  batch_id: DEMO_BATCH_ID,
  day_number: d.day,
  title: d.title,
  material_name: d.pdfName,
  material_url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
  is_published: true,
}));

function addDaysISO(base: string, days: number): string {
  const d = new Date(`${base}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * One recorded lecture per learning day, grouped under its module.
 * A module therefore holds several lectures (e.g. Module 01 = Days 1–3 = 3 lectures).
 * Titles and descriptions come from the official TechSphere curriculum; durations are
 * left empty because no real recording exists in demo mode.
 */
export const demoLectures: RecordedLecture[] = TECHSPHERE_30_DAYS.map((d) => ({
  id: `lec-day-${String(d.day).padStart(2, '0')}`,
  domain_id: d.moduleId,
  batch_id: DEMO_BATCH_ID,
  day_number: d.day,
  title: d.title,
  description: d.objective,
  duration_label: null,
  video_url: DEMO_VIDEO_URL,
  thumbnail_url: null,
  recorded_on: addDaysISO(DEMO_COHORT_START, d.day - 1),
  sort_order: d.day,
  is_published: true,
}));

function unpaidState(): DemoStudentState {
  const now = new Date().toISOString();
  return {
    profile: {
      id: DEMO_UNPAID_STUDENT_ID,
      role: 'online_student',
      full_name: 'Meera Iyer',
      email: DEMO_UNPAID_STUDENT_EMAIL,
      avatar_url: null,
      phone: '9123456780',
      is_active: true,
    },
    student: {
      id: DEMO_UNPAID_STUDENT_ID,
      profile_id: DEMO_UNPAID_STUDENT_ID,
      photo_url: null,
      phone: '9123456780',
      enrolled_gmail: 'meera.unpaid@gmail.com',
      private_token: 'tfe-unpaid-demo-access',
      batch_id: null,
      progress_pct: 0,
      is_paid: false,
      created_at: now,
      updated_at: now,
    },
    progress: [],
    doubts: [],
  };
}

function defaultState(): DemoStudentState {
  const now = new Date().toISOString();
  return {
    profile: {
      id: DEMO_STUDENT_ID,
      role: 'online_student',
      full_name: 'Aarav Sharma',
      email: DEMO_STUDENT_EMAIL,
      avatar_url: null,
      phone: '9876543210',
      is_active: true,
    },
    student: {
      id: DEMO_STUDENT_ID,
      profile_id: DEMO_STUDENT_ID,
      photo_url: null,
      phone: '9876543210',
      enrolled_gmail: 'aarav.demo@gmail.com',
      private_token: 'tfe-b01-demo-access',
      batch_id: DEMO_BATCH_ID,
      progress_pct: 23,
      is_paid: true,
      created_at: now,
      updated_at: now,
    },
    progress: [
      {
        id: 'prog-1',
        online_student_id: DEMO_STUDENT_ID,
        item_type: 'day',
        item_id: 'day-1',
        completed_at: now,
      },
      {
        id: 'prog-2',
        online_student_id: DEMO_STUDENT_ID,
        item_type: 'day',
        item_id: 'day-2',
        completed_at: now,
      },
      {
        id: 'prog-3',
        online_student_id: DEMO_STUDENT_ID,
        item_type: 'lecture',
        item_id: 'lec-day-01',
        completed_at: now,
      },
      {
        id: 'prog-4',
        online_student_id: DEMO_STUDENT_ID,
        item_type: 'lecture',
        item_id: 'lec-day-02',
        completed_at: now,
      },
    ],
    doubts: [
      {
        id: 'doubt-demo-1',
        online_student_id: DEMO_STUDENT_ID,
        domain_name: 'Cybersecurity & Ethical Hacking Fundamentals',
        topic: 'Two-Factor Authentication apps',
        question: 'Which authenticator app is safest for beginners — Google Authenticator or Authy?',
        whatsapp_number: '9876543210',
        status: 'answered',
        instructor_reply:
          'Google Authenticator (with cloud sync enabled) or Microsoft Authenticator are both reliable for beginners. Make sure you also save your backup recovery codes offline.',
        created_at: now,
      },
    ],
  };
}

function storageKeyFor(kind: DemoStudentKind): string {
  return kind === 'unpaid' ? UNPAID_STORAGE_KEY : STORAGE_KEY;
}

function activeDemoKind(): DemoStudentKind | null {
  const active = localStorage.getItem(ACTIVE_DEMO_KEY);
  if (active === 'paid' || active === 'unpaid') return active;
  // Another demo (e.g. the partner demo) is active: don't fall back to a stale student session.
  if (active) return null;
  return localStorage.getItem(STORAGE_KEY) ? 'paid' : null;
}

function readStored(kind: DemoStudentKind): DemoStudentState | null {
  try {
    const raw = localStorage.getItem(storageKeyFor(kind));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DemoStudentState;
    if (!Array.isArray(parsed.doubts)) parsed.doubts = [];
    if (!Array.isArray(parsed.progress)) parsed.progress = [];
    return parsed;
  } catch {
    return null;
  }
}

export function loadDemoStudent(): DemoStudentState | null {
  const kind = activeDemoKind();
  if (!kind) return null;
  return readStored(kind);
}

function kindForState(state: DemoStudentState): DemoStudentKind {
  return state.student.id === DEMO_UNPAID_STUDENT_ID ? 'unpaid' : 'paid';
}

export function saveDemoStudent(state: DemoStudentState) {
  const kind = kindForState(state);
  const total = demoDays.length + demoLectures.length;
  const pct =
    !state.student.is_paid || total === 0
      ? 0
      : Math.round((state.progress.length / total) * 100);
  const next: DemoStudentState = {
    ...state,
    student: {
      ...state.student,
      progress_pct: pct,
      updated_at: new Date().toISOString(),
    },
  };
  localStorage.setItem(ACTIVE_DEMO_KEY, kind);
  localStorage.setItem(storageKeyFor(kind), JSON.stringify(next));
  return next;
}

export function startDemoStudent(kind: DemoStudentKind = 'paid'): DemoStudentState {
  localStorage.setItem(ACTIVE_DEMO_KEY, kind);
  if (kind === 'unpaid') {
    const existing = readStored('unpaid');
    if (existing) return existing;
    return saveDemoStudent(unpaidState());
  }
  const existing = readStored('paid');
  if (existing) return saveDemoStudent({ ...existing, student: { ...existing.student, is_paid: true } });
  return saveDemoStudent(defaultState());
}

export function clearDemoStudent() {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(UNPAID_STORAGE_KEY);
  localStorage.removeItem(ACTIVE_DEMO_KEY);
}
