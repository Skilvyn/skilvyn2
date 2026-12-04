import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Check, ExternalLink, Play } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useOnlineAuth } from '../contexts/OnlineAuthContext';
import { StudentPortalShell } from '../components/StudentPortalShell';
import { TechSphereArtwork } from '../components/TechSphereArtwork';
import { issueOrRegeneratePass } from '../services/sessionService';
import {
  fetchBatch,
  fetchCourseDays,
  fetchProgressItems,
  fetchRecordedLectures,
} from '../services/courseService';
import type {
  Batch,
  CourseDay,
  RecordedLecture,
  StudentProgressItem,
} from '../lib/course.types';
import {
  demoBatch,
  demoDays,
  demoLectures,
  loadDemoStudent,
} from '../lib/demoStudent';
import {
  LIVE_DOUBT_SESSIONS,
  TECHSPHERE_30_DAYS,
  TECHSPHERE_MODULES,
} from '../data/techSphereCurriculum';

const SUPPORT_WHATSAPP = (import.meta.env.VITE_SUPPORT_WHATSAPP as string) || '';

function formatCohortDate(dateStr?: string | null): string {
  if (!dateStr) return 'To be announced';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function addCohortDays(dateStr: string | null | undefined, days: number): string | null {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return null;
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

const DOMAIN_SHORT_NAMES: Record<number, string> = {
  1: 'Digital Foundations',
  2: 'Hardware & IoT',
  3: 'Digital Productivity',
  4: 'Artificial Intelligence',
  5: 'Cybersecurity',
  6: 'Networking',
  7: 'Programming & Web Development',
  8: 'Future Technology',
};


const dashboardMotionStyles = `
  .student-dashboard {
    --sd-blue: #315fd1;
    perspective: 1000px;
  }
  .student-dashboard .sd-hero {
    position: relative;
    isolation: isolate;
    overflow: hidden;
    border-radius: 1.35rem;
    box-shadow: 0 16px 38px rgba(24, 38, 70, .12);
    animation: sd-fade-up .55s ease both;
  }
  .student-dashboard .sd-hero::after {
    content: '';
    position: absolute;
    z-index: -1;
    width: 18rem;
    height: 18rem;
    right: -7rem;
    top: -9rem;
    border: 1px solid rgba(255,255,255,.12);
    border-radius: 50%;
    box-shadow: 0 0 0 24px rgba(255,255,255,.025), 0 0 0 48px rgba(255,255,255,.018);
    animation: sd-orbit 32s linear infinite;
  }
  .student-dashboard .sd-hero-content { position: relative; }
  .student-dashboard .sd-artwork { animation: sd-gentle-float 6s ease-in-out infinite; }
  .student-dashboard .sd-section { animation: sd-fade-up .5s ease both; }
  .student-dashboard .sd-panel,
  .student-dashboard .sd-soft-panel {
    border: 1px solid rgba(31,48,83,.08);
    border-radius: 1rem;
    background: rgba(255,255,255,.94);
    box-shadow: 0 5px 18px rgba(24,38,70,.04);
    transition: transform .22s ease, box-shadow .22s ease, border-color .22s ease;
  }
  .student-dashboard .sd-panel:hover,
  .student-dashboard .sd-soft-panel:hover {
    transform: translateY(-3px);
    border-color: rgba(49,95,209,.16);
    box-shadow: 0 12px 26px rgba(24,38,70,.075);
  }
  .student-dashboard .sd-action {
    transition: transform .2s ease, box-shadow .2s ease;
    box-shadow: 0 6px 15px rgba(49,95,209,.16);
  }
  .student-dashboard .sd-action:hover { transform: translateY(-2px); box-shadow: 0 10px 20px rgba(49,95,209,.2); }
  .student-dashboard .sd-domain-button,
  .student-dashboard .sd-topic,
  .student-dashboard .sd-lecture-row,
  .student-dashboard .sd-library-row,
  .student-dashboard .sd-activity-item {
    transition: background .18s ease, color .18s ease, transform .18s ease;
  }
  .student-dashboard .sd-domain-button:hover,
  .student-dashboard .sd-topic:hover,
  .student-dashboard .sd-library-row:hover,
  .student-dashboard .sd-activity-item:hover { transform: translateX(3px); }
  .student-dashboard .sd-domain-active { box-shadow: inset 3px 0 0 var(--sd-blue); }
  .student-dashboard .sd-progress-track { overflow: hidden; }
  .student-dashboard .sd-progress-fill { animation: sd-progress-in .9s ease both; }
  .student-dashboard .sd-video-card { transition: transform .25s ease; }
  .student-dashboard .sd-video-card:hover { transform: translateY(-4px); }
  .student-dashboard .sd-video-thumb { overflow: hidden; }
  .student-dashboard .sd-video-thumb img { transition: transform .4s ease; }
  .student-dashboard .sd-video-card:hover .sd-video-thumb img { transform: scale(1.035); }
  .student-dashboard .sd-play { transition: transform .2s ease; }
  .student-dashboard .sd-video-card:hover .sd-play { transform: scale(1.08); }
  .student-dashboard .sd-help-card {
    position: relative;
    overflow: hidden;
    box-shadow: 0 10px 26px rgba(24,38,70,.06);
    transition: transform .22s ease, box-shadow .22s ease;
  }
  .student-dashboard .sd-help-card:hover { transform: translateY(-3px); box-shadow: 0 15px 32px rgba(24,38,70,.09); }
  @keyframes sd-fade-up {
    from { opacity: 0; transform: translateY(12px); }
    to { opacity: 1; transform: translateY(0); }
  }
  @keyframes sd-orbit { to { transform: rotate(360deg); } }
  @keyframes sd-gentle-float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
  @keyframes sd-progress-in { from { transform: scaleX(.75); transform-origin: left; } to { transform: scaleX(1); transform-origin: left; } }
  @media (prefers-reduced-motion: reduce) {
    .student-dashboard *, .student-dashboard *::before, .student-dashboard *::after {
      animation: none !important;
      transition: none !important;
      scroll-behavior: auto !important;
    }
  }
  @media (max-width: 640px) {
    .student-dashboard .sd-panel:hover,
    .student-dashboard .sd-soft-panel:hover,
    .student-dashboard .sd-video-card:hover { transform: none; }
  }
`;


const StudentDashboardPage: React.FC = () => {
  const { profile, onlineStudent, isDemo } = useOnlineAuth();
  const location = useLocation();

  const [batch, setBatch] = useState<Batch | null>(null);
  const [days, setDays] = useState<CourseDay[]>([]);
  const [lectures, setLectures] = useState<RecordedLecture[]>([]);
  const [progress, setProgress] = useState<StudentProgressItem[]>([]);
  const [selectedModuleNumber, setSelectedModuleNumber] = useState<number>(1);
  const [loadingData, setLoadingData] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [passToken, setPassToken] = useState<string | null>(null);
  const [passCode, setPassCode] = useState<string | null>(null);
  const [passBusy, setPassBusy] = useState(false);

  // Load or issue a dedicated, revocable QR verification token (NEVER private_token)
  useEffect(() => {
    if (!onlineStudent || !onlineStudent.is_paid || isDemo) {
      setPassToken(null);
      setPassCode(null);
      return;
    }
    const cacheKey = `skilvyn_pass_tok_${onlineStudent.id}`;
    const codeKey = `skilvyn_pass_code_${onlineStudent.id}`;
    try {
      const cachedTok = sessionStorage.getItem(cacheKey);
      const cachedCode = sessionStorage.getItem(codeKey);
      if (cachedTok && cachedCode) {
        setPassToken(cachedTok);
        setPassCode(cachedCode);
        return;
      }
    } catch {
      // ignore storage errors
    }
    let cancelled = false;
    (async () => {
      try {
        setPassBusy(true);
        const issued = await issueOrRegeneratePass('issue');
        if (cancelled) return;
        setPassToken(issued.verification_token);
        setPassCode(issued.pass_code);
        try {
          sessionStorage.setItem(cacheKey, issued.verification_token);
          sessionStorage.setItem(codeKey, issued.pass_code);
        } catch {
          // ignore storage errors
        }
      } catch {
        // Leave null; student can retry with Regenerate Pass button
      } finally {
        if (!cancelled) setPassBusy(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [onlineStudent?.id, onlineStudent?.is_paid, isDemo]);

  const regeneratePassQr = async () => {
    if (!onlineStudent || !onlineStudent.is_paid || isDemo) return;
    setPassBusy(true);
    try {
      const issued = await issueOrRegeneratePass('regenerate');
      setPassToken(issued.verification_token);
      setPassCode(issued.pass_code);
      try {
        sessionStorage.setItem(`skilvyn_pass_tok_${onlineStudent.id}`, issued.verification_token);
        sessionStorage.setItem(`skilvyn_pass_code_${onlineStudent.id}`, issued.pass_code);
      } catch {
        // ignore storage errors
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to regenerate pass QR right now.');
    } finally {
      setPassBusy(false);
    }
  };

  useEffect(() => {
    if (!onlineStudent) return;
    if (isDemo) {
      const saved = loadDemoStudent();
      const paid = saved?.student.is_paid !== false;
      setBatch(paid ? demoBatch : null);
      setDays(paid ? demoDays : []);
      setLectures(paid ? demoLectures : []);
      setProgress(paid ? saved?.progress ?? [] : []);
      setLoadingData(false);
      return;
    }

    let cancelled = false;
    (async () => {
      setLoadingData(true);
      setError(null);
      try {
        const [d, l, p] = await Promise.all([
          onlineStudent.is_paid ? fetchCourseDays(onlineStudent.batch_id) : Promise.resolve([]),
          onlineStudent.is_paid
            ? fetchRecordedLectures(onlineStudent.batch_id)
            : Promise.resolve([]),
          fetchProgressItems(onlineStudent.id),
        ]);
        if (cancelled) return;
        setDays(d);
        setLectures(l);
        setProgress(p);
        if (onlineStudent.batch_id) {
          const b = await fetchBatch(onlineStudent.batch_id);
          if (!cancelled) setBatch(b);
        }
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'Unable to load workspace data.');
        }
      } finally {
        if (!cancelled) setLoadingData(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [onlineStudent, isDemo]);

  // Honor #module-N deep links (e.g. from ⌘K global search)
  useEffect(() => {
    const match = location.hash.match(/^#module-(\d+)$/);
    if (match) {
      const num = Number(match[1]);
      if (num >= 1 && num <= 8) {
        setSelectedModuleNumber(num);
        window.setTimeout(() => {
          document
            .getElementById('curriculum-journey')
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 60);
      }
    }
  }, [location.hash]);

  const completedDayIds = useMemo(
    () => new Set(progress.filter((p) => p.item_type === 'day').map((p) => p.item_id)),
    [progress]
  );

  const completedLectureIds = useMemo(
    () => new Set(progress.filter((p) => p.item_type === 'lecture').map((p) => p.item_id)),
    [progress]
  );

  const completedDayNumbers = useMemo(() => {
    const nums = new Set<number>();
    days.forEach((d) => {
      if (completedDayIds.has(d.id)) nums.add(d.day_number);
    });
    return nums;
  }, [days, completedDayIds]);

  const moduleMetrics = useMemo(() => {
    return TECHSPHERE_MODULES.map((mod) => {
      const modDays = days.filter((d) => d.domain_id === mod.id);
      const totalLessons = modDays.length > 0 ? modDays.length : mod.durationDays;
      const doneLessons = modDays.filter((d) => completedDayIds.has(d.id)).length;
      const pct = totalLessons > 0 ? Math.round((doneLessons / totalLessons) * 100) : 0;
      const status: 'Completed' | 'In Progress' | 'Not Started' =
        doneLessons > 0 && doneLessons >= totalLessons
          ? 'Completed'
          : doneLessons > 0
          ? 'In Progress'
          : 'Not Started';

      const moduleLectures = lectures
        .filter((l) => l.domain_id === mod.id)
        .sort((a, b) => (a.day_number ?? a.sort_order) - (b.day_number ?? b.sort_order));
      const watchedLectures = moduleLectures.filter((l) => completedLectureIds.has(l.id)).length;

      return {
        module: mod,
        shortLabel: DOMAIN_SHORT_NAMES[mod.number] ?? mod.title,
        totalLessons,
        doneLessons,
        pct,
        status,
        moduleLectures,
        watchedLectures,
      };
    });
  }, [days, completedDayIds, lectures, completedLectureIds]);

  const nextDayToStudy = useMemo(() => {
    const firstUnread = days.find((d) => !completedDayIds.has(d.id));
    if (firstUnread) {
      const mod = TECHSPHERE_MODULES.find((m) => m.id === firstUnread.domain_id);
      return {
        dayNumber: firstUnread.day_number,
        title: firstUnread.title,
        moduleId: mod?.id ?? 'domain-1',
        moduleTitle: mod?.title ?? 'Skilvyn TechSphere',
        moduleNumber: mod?.number ?? 1,
      };
    }
    const fallbackDay =
      TECHSPHERE_30_DAYS[Math.min(completedDayIds.size, TECHSPHERE_30_DAYS.length - 1)];
    const mod = TECHSPHERE_MODULES.find((m) => m.number === fallbackDay.moduleNumber);
    return {
      dayNumber: fallbackDay.day,
      title: fallbackDay.title,
      moduleId: mod?.id ?? 'domain-1',
      moduleTitle: mod?.title ?? 'Skilvyn TechSphere',
      moduleNumber: fallbackDay.moduleNumber,
    };
  }, [days, completedDayIds]);

  const lastWatchedLecture = useMemo(() => {
    const watched = lectures.filter((l) => completedLectureIds.has(l.id));
    return watched.length > 0 ? watched[watched.length - 1] : null;
  }, [lectures, completedLectureIds]);

  // Featured study materials: current/next unread days + latest read days (real data only)
  const featuredMaterials = useMemo(() => {
    if (days.length === 0) return [];
    const unread = days.filter((d) => !completedDayIds.has(d.id));
    const read = days.filter((d) => completedDayIds.has(d.id));
    return [...unread.slice(0, 4), ...read.slice(-2)].slice(0, 6);
  }, [days, completedDayIds]);

  // Recently watched + up-next media strip (real lectures only)
  const mediaStripLectures = useMemo(() => {
    if (lectures.length === 0) return [];
    const watched = lectures
      .filter((l) => completedLectureIds.has(l.id))
      .slice(-2)
      .reverse();
    const unwatched = lectures.filter((l) => !completedLectureIds.has(l.id));
    const combined = [...watched, ...unwatched];
    const seen = new Set<string>();
    return combined
      .filter((l) => {
        if (seen.has(l.id)) return false;
        seen.add(l.id);
        return true;
      })
      .slice(0, 3);
  }, [lectures, completedLectureIds]);

  // Real learning activity timeline derived exclusively from StudentProgressItem rows
  const recentActivity = useMemo(() => {
    if (progress.length === 0) return [];
    const dayById = new Map(days.map((d) => [d.id, d]));
    const lecById = new Map(lectures.map((l) => [l.id, l]));

    return [...progress]
      .sort(
        (a, b) =>
          new Date(b.completed_at).getTime() - new Date(a.completed_at).getTime()
      )
      .slice(0, 6)
      .map((item) => {
        const isLec = item.item_type === 'lecture';
        const lec = isLec ? lecById.get(item.item_id) : undefined;
        const day = !isLec ? dayById.get(item.item_id) : undefined;
        const title =
          lec?.title ||
          day?.title ||
          (isLec ? 'Recorded Lecture Completed' : 'Daily Study Material Completed');
        const tag = isLec
          ? lec?.day_number
            ? `Lecture · Day ${String(lec.day_number).padStart(2, '0')}`
            : 'Recorded Lecture'
          : day
          ? `Study Note · Day ${String(day.day_number).padStart(2, '0')}`
          : 'Study Material';
        const dateLabel = new Date(item.completed_at).toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
        });
        return {
          id: item.id,
          isLec,
          title,
          tag,
          dateLabel,
        };
      });
  }, [progress, days, lectures]);

  if (!onlineStudent) {
    return (
      <div className="min-h-screen bg-skilvyn-ivory flex items-center justify-center text-[14px] text-skilvyn-slate">
        Loading your academic workspace…
      </div>
    );
  }

  const fullName =
    (profile?.full_name || '').replace(/\s*\(demo\)\s*$/i, '').trim() || 'Student';

  const completedDaysCount = completedDayIds.size;
  const batchCode = batch
    ? `Batch #${String(batch.batch_number ?? 1).padStart(2, '0')}`
    : 'Batch Pending';

  const activeMetric =
    moduleMetrics.find((m) => m.module.number === selectedModuleNumber) ??
    moduleMetrics[0];

  const canJoinMeet = Boolean(batch?.meet_link && onlineStudent.is_paid);
  const studentIdCode = `SKV-${onlineStudent.id.replace(/-/g, '').slice(0, 8).toUpperCase()}`;
  const verificationCode = passCode || (isDemo ? 'DEMO-PASS' : 'UNISSUED');
  const computedEndDate = batch?.end_date || addCohortDays(batch?.start_date, 29);
  const cleanWhatsapp = SUPPORT_WHATSAPP.replace(/\D/g, '');
  const whatsappHref = cleanWhatsapp
    ? `https://wa.me/${cleanWhatsapp}?text=${encodeURIComponent(
        `Hello Skilvyn Support,\nStudent: ${fullName}\nID: ${studentIdCode}\nCohort: ${batchCode}\n\nI have a course doubt:`
      )}`
    : null;
  const cohortRows = [
    { label: 'Batch Number', value: batchCode },
    { label: 'Cohort Title', value: batch?.name || 'Awaiting batch allotment' },
    { label: 'Batch Capacity', value: `Maximum ${batch?.capacity ?? 100} students per cohort` },
    {
      label: 'Authorized Google Meet Gmail',
      value: onlineStudent.enrolled_gmail || 'Not configured — add your Gmail in My Profile',
    },
    { label: 'Assigned Instructor', value: batch?.instructor_name || 'Skilvyn Academic Faculty' },
    { label: 'Course Schedule', value: batch?.schedule_text || 'Not yet published in cohort record' },
    { label: 'Learning Mode', value: 'Pre-recorded lessons + WhatsApp student support' },
  ];

  return (
    <StudentPortalShell batch={batch}>
      <style>{dashboardMotionStyles}</style>
      <div className="student-dashboard">
      {/* ========================================================================
          1. STUDENT WELCOME
         ======================================================================== */}
      <section className="sd-section pt-2 pb-7 sm:pb-9">
        <div className="text-[11px] font-semibold tracking-[0.12em] text-skilvyn-slate">
          Skilvyn TechSphere
        </div>

        <h1 className="mt-2 text-[30px] sm:text-[38px] lg:text-[42px] font-semibold tracking-[-0.03em] text-skilvyn-navy leading-[1.08]">
          Welcome back,{' '}
          <span className="font-editorial italic font-normal text-skilvyn-blue">
            {fullName}.
          </span>
        </h1>
      </section>

      {error && (
        <div className="mb-10 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">
          {error}
        </div>
      )}

      <section id="cohort" className="sd-section pb-12 sm:pb-14 border-b border-skilvyn-border">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-skilvyn-slate">
              Your Cohort
            </p>
            <h2 className="mt-1.5 text-[26px] sm:text-[32px] font-bold tracking-[-0.025em] text-skilvyn-navy">
              {batchCode}{' '}
              <span className="font-editorial italic font-normal text-skilvyn-blue">
                — Tech for Everyone
              </span>
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-skilvyn-navy">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                batch?.is_active ? 'bg-skilvyn-success' : 'bg-skilvyn-slate'
              }`}
            />
            {batch ? (batch.is_active ? 'Active Cohort' : 'Archived Cohort') : 'Pending Allotment'}
          </span>
        </div>

        <dl className="mt-7 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-y-5 gap-x-6">
          {[
            { label: 'Enrollment Status', value: onlineStudent.is_paid ? 'Confirmed' : 'Payment Pending' },
            { label: 'Batch Capacity', value: `${batch?.capacity ?? 100} learners` },
            {
              label: 'Enrolled Students',
              value:
                typeof batch?.enrolled_count === 'number'
                  ? `${batch.enrolled_count} / ${batch.capacity ?? 100}`
                  : 'Capped at 100',
            },
            { label: 'Program Duration', value: '30 Days' },
            { label: 'Start Date', value: formatCohortDate(batch?.start_date) },
            { label: 'End Date', value: formatCohortDate(computedEndDate) },
          ].map((item) => (
            <div key={item.label}>
              <dt className="text-[12px] text-skilvyn-slate">{item.label}</dt>
              <dd className="mt-1 text-[14px] font-semibold text-skilvyn-navy">{item.value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-8 rounded-lg border border-skilvyn-border bg-skilvyn-white overflow-hidden">
          <div className="bg-skilvyn-navy text-white px-6 py-4 flex items-center justify-between gap-4 border-b-2 border-skilvyn-gold">
            <div>
              <p className="text-[11px] uppercase tracking-[0.14em] text-skilvyn-gold">
                Official Academic Enrollment Pass
              </p>
              <p className="text-[14px] font-semibold tracking-tight mt-0.5">
                Skilvyn TechSphere — Tech for Everyone
              </p>
            </div>
            <span className="text-[12px] font-semibold text-skilvyn-navy bg-skilvyn-gold px-2.5 py-1 rounded">
              {batchCode}
            </span>
          </div>
          <div className="p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="grid grid-cols-2 gap-x-8 gap-y-4 flex-1 text-[13px]">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-skilvyn-slate">Student Name</p>
                <p className="mt-0.5 font-semibold text-skilvyn-navy">{fullName}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-skilvyn-slate">Student ID</p>
                <p className="mt-0.5 font-mono font-semibold text-skilvyn-navy">{studentIdCode}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-skilvyn-slate">Enrollment Status</p>
                <p className={`mt-0.5 font-semibold ${onlineStudent.is_paid ? 'text-skilvyn-success' : 'text-skilvyn-warning'}`}>
                  {onlineStudent.is_paid ? 'Verified Active' : 'Pending Payment'}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-skilvyn-slate">Enrolled On</p>
                <p className="mt-0.5 font-medium text-skilvyn-navy">{formatCohortDate(onlineStudent.created_at)}</p>
              </div>
            </div>
            <div className="flex flex-col items-center gap-2 shrink-0 self-center">
              {onlineStudent.is_paid && passToken ? (
                <QRCodeSVG
                  value={`${window.location.origin}/student/pass/${passToken}`}
                  size={132}
                  level="H"
                  includeMargin
                  bgColor="#FFFFFF"
                  fgColor="#12151F"
                  title="Scan to verify Skilvyn enrollment pass"
                />
              ) : (
                <div className="w-[132px] h-[132px] rounded-md border border-skilvyn-border bg-skilvyn-ivory flex items-center justify-center text-center text-[11px] text-skilvyn-slate p-3">
                  {onlineStudent.is_paid
                    ? passBusy
                      ? 'Generating secure QR…'
                      : isDemo
                      ? 'QR verification is active on live enrolled accounts'
                      : 'Click below to issue pass QR'
                    : 'QR available after payment confirmation'}
                </div>
              )}
              <span className="font-mono text-[10px] tracking-wider text-skilvyn-slate">{verificationCode}</span>
              {onlineStudent.is_paid && !isDemo && (
                <button
                  type="button"
                  disabled={passBusy}
                  onClick={() => void regeneratePassQr()}
                  className="text-[11px] font-medium text-skilvyn-blue hover:underline disabled:opacity-50"
                >
                  {passBusy ? 'Rotating…' : passToken ? 'Regenerate QR' : 'Issue Pass QR'}
                </button>
              )}
            </div>
          </div>
        </div>

        <dl className="mt-8 divide-y divide-skilvyn-border text-[14px]">
          {cohortRows.map((row) => (
            <div key={row.label} className="py-3.5 grid sm:grid-cols-12 gap-1 sm:gap-6">
              <dt className="sm:col-span-4 text-[13px] text-skilvyn-slate">{row.label}</dt>
              <dd className="sm:col-span-8 text-skilvyn-navy">{row.value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link to="/student/videos" className="text-[13px] font-semibold text-skilvyn-blue hover:underline">
            View recorded lectures ({lectures.length}) →
          </Link>
          {whatsappHref ? (
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-skilvyn-navy hover:text-skilvyn-blue"
            >
              WhatsApp Support
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          ) : (
            <Link to="/student/doubts" className="text-[13px] font-semibold text-skilvyn-navy hover:text-skilvyn-blue">
              WhatsApp Support →
            </Link>
          )}
        </div>
      </section>

      {/* ========================================================================
          2. SECTION A — CONTINUE LEARNING: TECHSPHERE EDITORIAL CENTERPIECE
         ======================================================================== */}
      <section
        aria-label="Continue Learning"
        className="sd-hero rounded-[1.35rem] bg-skilvyn-navy text-white px-5 py-7 sm:px-8 sm:py-9 lg:px-10 lg:py-10 relative overflow-hidden"
      >
        <div className="sd-hero-content relative grid lg:grid-cols-12 gap-10 items-center">
          {/* Left 7 cols: Current learning focus & resume CTA */}
          <div className="lg:col-span-7">
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold tracking-[0.08em]">
              <span className="text-skilvyn-gold">Continue Learning</span>
              <span className="text-white/25">·</span>
              <span className="text-white/75">
                Module 0{nextDayToStudy.moduleNumber} — Day{' '}
                {String(nextDayToStudy.dayNumber).padStart(2, '0')} of 30
              </span>
            </div>

            <h2 className="mt-4 text-[26px] sm:text-[34px] font-bold tracking-[-0.025em] text-white leading-[1.14]">
              {nextDayToStudy.title}
            </h2>

            <p className="mt-3 text-[14.5px] text-white/70 leading-relaxed max-w-xl">
              Part of{' '}
              <span className="text-white font-medium">{nextDayToStudy.moduleTitle}</span>.
              {lastWatchedLecture ? (
                <>
                  {' '}
                  Last watched:{' '}
                  <span className="font-editorial italic text-[16px] text-skilvyn-gold">
                    {lastWatchedLecture.title}
                  </span>
                </>
              ) : (
                <> Start with today&apos;s guided notes and module lecture recordings.</>
              )}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <Link
                to="/student/pdfs"
                className="inline-flex items-center gap-2.5 rounded-lg bg-skilvyn-blue hover:bg-skilvyn-blue-hover px-5 py-3 text-[13.5px] font-semibold text-white transition-colors"
              >
                Resume Learning
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/student/videos"
                className="inline-flex items-center gap-2 rounded-lg border border-white/18 bg-white/[0.04] hover:bg-white/[0.1] px-4 py-3 text-[13.5px] font-medium text-white/90 transition-colors"
              >
                <Play className="w-3.5 h-3.5 fill-current text-skilvyn-gold" />
                Watch Module Lectures
              </Link>
            </div>

            {/* Subtle 30-day progress timeline strip */}
            <div className="mt-9 pt-6 border-t border-white/10">
              <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.14em] text-white/55 mb-3">
                <span>30-Day Learning Arc</span>
                <span className="tabular-nums text-white/80">
                  Day {String(nextDayToStudy.dayNumber).padStart(2, '0')} Active
                </span>
              </div>
              <div
                className="grid grid-cols-30 gap-1"
                style={{ gridTemplateColumns: 'repeat(30, minmax(0, 1fr))' }}
                aria-label={`${completedDaysCount} of 30 days completed`}
              >
                {Array.from({ length: 30 }, (_, i) => {
                  const dayNum = i + 1;
                  const done = completedDayNumbers.has(dayNum);
                  const isCurrent = dayNum === nextDayToStudy.dayNumber;
                  return (
                    <Link
                      key={dayNum}
                      to="/student/pdfs"
                      title={`Day ${String(dayNum).padStart(2, '0')}${
                        done ? ' (Completed)' : isCurrent ? ' (Current)' : ''
                      }`}
                      className={`h-2 rounded-full transition-opacity hover:opacity-100 ${
                        isCurrent
                          ? 'bg-skilvyn-gold'
                          : done
                          ? 'bg-skilvyn-blue'
                          : 'bg-white/15'
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right 5 cols: Custom Skilvyn TechSphere Geometric Visual */}
          <div className="sd-artwork lg:col-span-5 flex flex-col items-center scale-[0.92]">
            <TechSphereArtwork
              activeModuleNumber={nextDayToStudy.moduleNumber}
              domains={moduleMetrics.map((m) => ({
                number: m.module.number,
                shortLabel: m.shortLabel,
                status: m.status,
              }))}
              onSelectModule={(num) => {
                setSelectedModuleNumber(num);
                document
                  .getElementById('curriculum-journey')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
            />
            <p className="mt-2 text-[11px] tracking-[0.12em] uppercase text-white/45 text-center">
              Select any domain node to inspect syllabus
            </p>
          </div>
        </div>
      </section>

      {/* ========================================================================
          3. SECTION B — YOUR CURRICULUM (INTERACTIVE 8-DOMAIN EDITORIAL JOURNEY)
         ======================================================================== */}
      <section id="curriculum-journey" className="sd-section pt-12 sm:pt-16 pb-12 border-b border-skilvyn-border">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="mt-2 text-[28px] sm:text-[36px] font-bold tracking-[-0.025em] text-skilvyn-navy leading-tight">
              Eight Domains of{' '}
              <span className="font-editorial italic font-normal text-skilvyn-navy">
                TechSphere.
              </span>
            </h2>
          </div>
          <p className="text-[14px] text-skilvyn-slate max-w-md leading-relaxed">
            Progress sequentially from foundational computing and electronics through AI,
            cybersecurity, software engineering, and your final capstone.
          </p>
        </div>

        {/* Mobile horizontal domain selector */}
        <div className="lg:hidden flex items-center gap-2 overflow-x-auto no-scrollbar pb-4 mb-6 border-b border-skilvyn-border">
          {moduleMetrics.map(({ module, shortLabel, status }) => {
            const active = module.number === selectedModuleNumber;
            return (
              <button
                key={module.id}
                type="button"
                onClick={() => setSelectedModuleNumber(module.number)}
                className={`shrink-0 px-3.5 py-2 rounded-md text-left transition-colors ${
                  active
                    ? 'bg-skilvyn-navy text-white'
                    : 'bg-[#EFECE1]/70 text-skilvyn-navy hover:bg-[#EFECE1]'
                }`}
              >
                <span
                  className={`block text-[10px] font-semibold uppercase tracking-[0.12em] ${
                    active
                      ? 'text-skilvyn-gold'
                      : status === 'Completed'
                      ? 'text-skilvyn-gold-ink'
                      : 'text-skilvyn-slate'
                  }`}
                >
                  M0{module.number}
                </span>
                <span className="block text-[12.5px] font-medium whitespace-nowrap">
                  {shortLabel}
                </span>
              </button>
            );
          })}
        </div>

        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Desktop Left 5 cols: Vertical Curriculum Progression Spine */}
          <nav
            aria-label="TechSphere modules"
            className="hidden lg:block lg:col-span-5 relative pl-6"
          >
            {/* Continuous vertical timeline rail */}
            <div className="absolute left-[9px] top-3 bottom-3 w-px bg-skilvyn-border" />

            <ol className="space-y-1">
              {moduleMetrics.map(
                ({ module, shortLabel, doneLessons, totalLessons, status }) => {
                  const active = module.number === selectedModuleNumber;
                  const isCurrentCourseModule =
                    module.number === nextDayToStudy.moduleNumber;

                  return (
                    <li key={module.id} className="relative">
                      {/* Progression node */}
                      <span
                        className={`absolute -left-6 top-4 w-[19px] h-[19px] rounded-full flex items-center justify-center transition-colors ${
                          status === 'Completed'
                            ? 'bg-skilvyn-gold text-skilvyn-navy'
                            : active || isCurrentCourseModule
                            ? 'bg-skilvyn-blue ring-4 ring-skilvyn-blue-tint'
                            : 'bg-skilvyn-ivory border-2 border-skilvyn-border'
                        }`}
                      >
                        {status === 'Completed' ? (
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        ) : active || isCurrentCourseModule ? (
                          <span className="w-1.5 h-1.5 rounded-full bg-white" />
                        ) : null}
                      </span>

                      <button
                        type="button"
                        onClick={() => setSelectedModuleNumber(module.number)}
                        className={`sd-domain-button w-full text-left px-4 py-3 rounded-lg transition-colors flex items-baseline justify-between gap-4 ${
                          active
                            ? 'sd-domain-active bg-[#EFECE1]/90 text-skilvyn-navy'
                            : 'hover:bg-[#EFECE1]/45 text-skilvyn-navy'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-[11px] font-mono font-semibold ${
                                active ? 'text-skilvyn-blue' : 'text-skilvyn-slate'
                              }`}
                            >
                              M0{module.number}
                            </span>
                            {isCurrentCourseModule && (
                              <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-skilvyn-blue">
                                Current
                              </span>
                            )}
                          </div>
                          <p
                            className={`mt-0.5 text-[14.5px] truncate ${
                              active ? 'font-semibold text-skilvyn-navy' : 'font-medium'
                            }`}
                          >
                            {shortLabel}
                          </p>
                        </div>

                        <span className="text-[12px] text-skilvyn-slate tabular-nums shrink-0">
                          {doneLessons}/{totalLessons}
                        </span>
                      </button>
                    </li>
                  );
                }
              )}
            </ol>
          </nav>

          {/* Right 7 cols: Active Domain Editorial Dossier */}
          <div className="lg:col-span-7 lg:sticky lg:top-32">
            <div className="sd-panel bg-skilvyn-white rounded-2xl p-5 sm:p-7">
              <div className="flex items-start justify-between gap-6">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-skilvyn-blue">
                    Domain 0{activeMetric.module.number} · {activeMetric.module.dayRange}
                  </p>
                  <h3 className="mt-2 text-[22px] sm:text-[26px] font-bold tracking-[-0.02em] text-skilvyn-navy leading-snug">
                    {activeMetric.module.title}
                  </h3>
                </div>
                <span className="font-editorial italic text-[46px] sm:text-[54px] leading-none text-skilvyn-navy/10 select-none shrink-0">
                  0{activeMetric.module.number}
                </span>
              </div>

              <p className="mt-3 text-[14.5px] text-skilvyn-slate leading-relaxed">
                {activeMetric.module.objective}
              </p>

              {/* Progress hairline */}
              <div className="mt-6 pt-5 border-t border-skilvyn-border flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-5 text-[13px]">
                  <span className="text-skilvyn-navy font-semibold tabular-nums">
                    {activeMetric.doneLessons} / {activeMetric.totalLessons}{' '}
                    <span className="font-normal text-skilvyn-slate">lessons</span>
                  </span>
                  <span className="text-skilvyn-border">·</span>
                  <span className="text-skilvyn-navy font-semibold tabular-nums">
                    {activeMetric.watchedLectures} / {activeMetric.moduleLectures.length}{' '}
                    <span className="font-normal text-skilvyn-slate">lectures</span>
                  </span>
                </div>
                <span
                  className={`text-[12px] font-semibold ${
                    activeMetric.status === 'Completed'
                      ? 'text-skilvyn-gold-ink'
                      : activeMetric.status === 'In Progress'
                      ? 'text-skilvyn-blue'
                      : 'text-skilvyn-slate'
                  }`}
                >
                  {activeMetric.status}
                </span>
              </div>
              <div className="sd-progress-track mt-2.5 h-1.5 w-full rounded-full bg-skilvyn-ivory overflow-hidden">
                <div
                  className={`sd-progress-fill h-full transition-all duration-500 ${
                    activeMetric.status === 'Completed'
                      ? 'bg-skilvyn-gold'
                      : 'bg-skilvyn-blue'
                  }`}
                  style={{ width: `${activeMetric.pct}%` }}
                />
              </div>

              {/* Topics Covered */}
              <div className="mt-7">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-skilvyn-slate">
                  Topics Covered
                </p>
                <ul className="mt-3 grid sm:grid-cols-2 gap-x-6 gap-y-2 text-[13.5px] text-skilvyn-navy">
                  {activeMetric.module.topics.map((topic) => (
                    <li key={topic} className="sd-topic flex items-start gap-2.5">
                      <span className="text-skilvyn-blue mt-0.5">—</span>
                      <span>{topic}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Recorded Lectures in this Domain (multiple lectures per module) */}
              <div className="mt-7 pt-6 border-t border-skilvyn-border">
                <div className="flex items-baseline justify-between gap-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-skilvyn-slate">
                    Recorded Lectures in Domain 0{activeMetric.module.number}
                  </p>
                  <span className="text-[12px] text-skilvyn-slate tabular-nums">
                    {activeMetric.moduleLectures.length}{' '}
                    {activeMetric.moduleLectures.length === 1 ? 'lecture' : 'lectures'}
                  </span>
                </div>

                {activeMetric.moduleLectures.length === 0 ? (
                  <p className="mt-2.5 text-[13px] text-skilvyn-slate">
                    Recorded lectures for this domain will appear here once published for your
                    batch.
                  </p>
                ) : (
                  <ul className="mt-3 divide-y divide-skilvyn-border/70">
                    {activeMetric.moduleLectures.map((lec) => {
                      const watched = completedLectureIds.has(lec.id);
                      return (
                        <li
                          key={lec.id}
                          className="sd-lecture-row py-2.5 flex items-center justify-between gap-4"
                        >
                          <a
                            href={lec.video_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-w-0 text-[13.5px] text-skilvyn-navy hover:text-skilvyn-blue transition-colors truncate"
                          >
                            <span className="font-mono text-[11.5px] font-semibold text-skilvyn-blue mr-2.5">
                              {lec.day_number
                                ? `D${String(lec.day_number).padStart(2, '0')}`
                                : 'LEC'}
                            </span>
                            {lec.title}
                          </a>
                          <span
                            className={`shrink-0 text-[11.5px] font-semibold ${
                              watched ? 'text-skilvyn-success' : 'text-skilvyn-slate'
                            }`}
                          >
                            {watched ? 'Watched' : 'Watch →'}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {/* Mini Project Milestone — editorial left gold rule (no redundant box) */}
              <div className="mt-7 pl-4 border-l-2 border-skilvyn-gold">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-skilvyn-gold-ink">
                  Academic Milestone · Mini Project
                </p>
                <p className="mt-1 text-[14.5px] font-semibold text-skilvyn-navy">
                  {activeMetric.module.miniProject.title}
                </p>
                <p className="mt-0.5 text-[13px] text-skilvyn-slate leading-relaxed">
                  {activeMetric.module.miniProject.description}
                </p>
              </div>

              {/* Domain Actions */}
              <div className="mt-8 pt-5 border-t border-skilvyn-border flex flex-wrap items-center gap-6">
                <Link
                  to="/student/pdfs"
                  className="text-[13.5px] font-semibold text-skilvyn-blue hover:underline inline-flex items-center gap-1.5"
                >
                  Open Domain PDFs
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  to="/student/videos"
                  className="text-[13.5px] font-medium text-skilvyn-navy hover:text-skilvyn-blue transition-colors"
                >
                  View all {activeMetric.moduleLectures.length} lectures →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================
          4. SECTIONS C & D — UPCOMING LIVE CLASSES (AGENDA) + STUDY MATERIALS (LIBRARY)
         ======================================================================== */}
      <section className="sd-section py-12 sm:py-16 border-b border-skilvyn-border">
        <div className="grid lg:grid-cols-12 gap-12 lg:gap-14 items-start">
          {/* C. Upcoming Live Classes — Unboxed editorial event agenda */}
          <div className="lg:col-span-5">
            <h2 className="mt-2 text-[24px] sm:text-[28px] font-bold tracking-[-0.02em] text-skilvyn-navy leading-tight">
              {batch ? batch.name : 'Live Cohort Schedule'}
            </h2>
            <p className="mt-2 text-[13.5px] text-skilvyn-slate leading-relaxed">
              {batch?.schedule_text ||
                'Four scheduled live doubt-clearing sessions with Skilvyn faculty across the 30-day cohort.'}
            </p>

            {/* Real Meet joining status (no fake links) */}
            <div className="mt-5 pb-6 border-b border-skilvyn-border flex flex-wrap items-center justify-between gap-3">
              {canJoinMeet && batch?.meet_link ? (
                <a
                  href={batch.meet_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-md bg-skilvyn-navy hover:bg-skilvyn-blue px-4 py-2.5 text-[13px] font-semibold text-white transition-colors"
                >
                  Join Live Session
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              ) : (
                <p className="text-[12.5px] text-skilvyn-slate">
                  Google Meet joining link appears once your batch schedule is activated.
                </p>
              )}
              <a href="#cohort" className="text-[13px] font-semibold text-skilvyn-blue hover:underline">
                Cohort details
              </a>
            </div>

            {/* Event Ledger */}
            <ol className="divide-y divide-skilvyn-border">
              {LIVE_DOUBT_SESSIONS.map((session) => (
                <li key={session.sessionNumber} className="py-4 grid grid-cols-12 gap-3 items-baseline">
                  <div className="col-span-4">
                    <span className="font-mono text-[12px] font-semibold text-skilvyn-blue">
                      Session 0{session.sessionNumber}
                    </span>
                    <p className="text-[11.5px] text-skilvyn-slate mt-0.5">{session.timing}</p>
                  </div>
                  <div className="col-span-8">
                    <p className="text-[14px] font-semibold text-skilvyn-navy leading-snug">
                      {session.title}
                    </p>
                    <p className="mt-1 text-[12.5px] text-skilvyn-slate leading-relaxed">
                      {session.focus}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          {/* D. Latest Study Materials — Warm editorial document library index */}
          <div className="sd-soft-panel lg:col-span-7 p-5 sm:p-7">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-6 border-b border-skilvyn-border">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-skilvyn-slate">
                  Latest Study Materials · {batchCode}
                </p>
                <h2 className="mt-1.5 text-[24px] font-bold tracking-[-0.02em] text-skilvyn-navy">
                  Document Library
                </h2>
              </div>
              <Link
                to="/student/pdfs"
                className="text-[13px] font-semibold text-skilvyn-blue hover:underline shrink-0"
              >
                All {days.length || 30} materials →
              </Link>
            </div>

            {featuredMaterials.length === 0 ? (
              <p className="py-10 text-[14px] text-skilvyn-slate">
                {onlineStudent.is_paid
                  ? 'Study notes and worksheets for your batch will appear here as they are published.'
                  : 'Complete enrollment to unlock all day-wise study PDFs and practical worksheets.'}
              </p>
            ) : (
              <ul className="divide-y divide-skilvyn-border">
                {featuredMaterials.map((day) => {
                  const isRead = completedDayIds.has(day.id);
                  return (
                    <li
                      key={day.id}
                      className="sd-library-row py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0 flex items-baseline gap-4">
                        <span className="font-mono text-[12px] font-semibold text-skilvyn-blue shrink-0">
                          D{String(day.day_number).padStart(2, '0')}
                        </span>
                        <div className="min-w-0">
                          <p className="text-[14.5px] font-semibold text-skilvyn-navy truncate">
                            {day.title}
                          </p>
                          {day.material_name && (
                            <p className="text-[12px] text-skilvyn-slate truncate mt-0.5">
                              {day.material_name}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-4 pl-10 sm:pl-0 shrink-0">
                        <span
                          className={`text-[11.5px] font-semibold ${
                            isRead ? 'text-skilvyn-success' : 'text-skilvyn-slate'
                          }`}
                        >
                          {isRead ? 'Completed' : 'Unread'}
                        </span>
                        <Link
                          to="/student/pdfs"
                          className="text-[12.5px] font-semibold text-skilvyn-navy hover:text-skilvyn-blue transition-colors"
                        >
                          Open →
                        </Link>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* ========================================================================
          5. SECTION E — RECENTLY WATCHED & UP NEXT LESSONS (MEDIA LIBRARY STRIP)
         ======================================================================== */}
      <section className="sd-section py-12 sm:py-16 border-b border-skilvyn-border">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-9">
          <div>
            <h2 className="mt-1.5 text-[26px] sm:text-[32px] font-bold tracking-[-0.025em] text-skilvyn-navy">
              Recently Watched &amp;{' '}
              <span className="font-editorial italic font-normal">Up Next</span>
            </h2>
          </div>
          <Link
            to="/student/videos"
            className="text-[13px] font-semibold text-skilvyn-blue hover:underline shrink-0"
          >
            Browse all {lectures.length} recorded lectures →
          </Link>
        </div>

        {mediaStripLectures.length === 0 ? (
          <p className="text-[14px] text-skilvyn-slate">
            {onlineStudent.is_paid
              ? 'Recorded class lectures for your batch will appear here once uploaded.'
              : 'Recorded lectures unlock immediately upon enrollment confirmation.'}
          </p>
        ) : (
          <div className="grid md:grid-cols-3 gap-7">
            {mediaStripLectures.map((lec) => {
              const watched = completedLectureIds.has(lec.id);
              const mod = TECHSPHERE_MODULES.find((m) => m.id === lec.domain_id);
              return (
                <article key={lec.id} className="sd-video-card group flex flex-col">
                  <a
                    href={lec.video_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="sd-video-thumb relative block aspect-[16/10] rounded-xl overflow-hidden bg-skilvyn-navy"
                  >
                    {lec.thumbnail_url ? (
                      <img
                        src={lec.thumbnail_url}
                        alt={lec.title}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full p-5 flex flex-col justify-between bg-skilvyn-navy text-white relative">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold uppercase tracking-[0.14em] text-skilvyn-gold">
                            {mod ? `M0${mod.number}` : 'TechSphere'}
                          </span>
                          <span className="font-mono text-white/65">
                            {lec.day_number
                              ? `Day ${String(lec.day_number).padStart(2, '0')}`
                              : 'Lecture'}
                          </span>
                        </div>
                        <p className="font-editorial italic text-[20px] leading-snug text-white/95 line-clamp-2 pr-10">
                          {lec.title}
                        </p>
                      </div>
                    )}

                    <span className="sd-play absolute bottom-3.5 right-3.5 w-9 h-9 rounded-full bg-skilvyn-white text-skilvyn-navy flex items-center justify-center group-hover:bg-skilvyn-blue group-hover:text-white transition-colors">
                      <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                    </span>
                  </a>

                  <div className="mt-3.5 flex items-baseline justify-between gap-3">
                    <span className="text-[11.5px] font-medium text-skilvyn-slate">
                      {mod ? DOMAIN_SHORT_NAMES[mod.number] : 'Recorded Class'}
                    </span>
                    <span
                      className={`text-[11.5px] font-semibold ${
                        watched ? 'text-skilvyn-success' : 'text-skilvyn-blue'
                      }`}
                    >
                      {watched ? 'Watched' : 'Up Next'}
                    </span>
                  </div>

                  <h3 className="mt-1 text-[15.5px] font-semibold text-skilvyn-navy leading-snug group-hover:text-skilvyn-blue transition-colors">
                    <a href={lec.video_url} target="_blank" rel="noopener noreferrer">
                      {lec.title}
                    </a>
                  </h3>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* ========================================================================
          6. SECTIONS F & G — LEARNING ACTIVITY (REAL TIMELINE) + ASK YOUR INSTRUCTOR
         ======================================================================== */}
      <section className="sd-section pt-12 sm:pt-16">
        <div className="grid lg:grid-cols-12 gap-12 lg:gap-14 items-start">
          {/* F. Learning Activity — Compact real timeline */}
          <div className="lg:col-span-7">
            <h2 className="mt-1.5 text-[24px] font-bold tracking-[-0.02em] text-skilvyn-navy">
              Recent Milestones
            </h2>

            {recentActivity.length === 0 ? (
              <p className="mt-4 text-[14px] text-skilvyn-slate leading-relaxed max-w-lg">
                Your learning timeline will populate automatically as you complete daily study
                materials and watch recorded lectures.
              </p>
            ) : (
              <ol className="mt-6 relative pl-6 space-y-5">
                <div className="absolute left-[5px] top-2 bottom-2 w-px bg-skilvyn-border" />
                {recentActivity.map((item) => (
                  <li
                    key={item.id}
                    className="relative flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 sm:gap-4"
                  >
                    <span
                      className={`absolute -left-6 top-1.5 w-[11px] h-[11px] rounded-full ${
                        item.isLec ? 'bg-skilvyn-gold' : 'bg-skilvyn-blue'
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="text-[14px] font-medium text-skilvyn-navy truncate">
                        {item.title}
                      </p>
                      <p className="text-[12px] text-skilvyn-slate">{item.tag}</p>
                    </div>
                    <time className="text-[12px] font-mono text-skilvyn-slate shrink-0">
                      {item.dateLabel}
                    </time>
                  </li>
                ))}
              </ol>
            )}
          </div>

          {/* G. Ask Your Instructor — Warm editorial office-hours block */}
          <div className="sd-help-card lg:col-span-5 bg-[#EFECE1] border-l-2 border-skilvyn-navy p-6 sm:p-8 rounded-r-2xl">
            <h2 className="mt-2 text-[22px] font-bold tracking-[-0.02em] text-skilvyn-navy leading-snug">
              Stuck on a concept or practical exercise?
            </h2>
            <p className="mt-2.5 text-[14px] text-skilvyn-slate leading-relaxed">
              Submit a structured question linked to any TechSphere module. Skilvyn faculty respond
              directly through your doubt log and the official WhatsApp Doubt Desk.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <Link
                to="/student/doubts"
                className="inline-flex items-center gap-2 rounded-md bg-skilvyn-blue hover:bg-skilvyn-blue-hover px-4 py-2.5 text-[13px] font-semibold text-white transition-colors"
              >
                Ask a Doubt
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              {whatsappHref ? (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[13px] font-semibold text-skilvyn-navy hover:text-skilvyn-blue transition-colors"
                >
                  WhatsApp Desk →
                </a>
              ) : (
                <a href="#cohort" className="text-[13px] font-semibold text-skilvyn-navy hover:text-skilvyn-blue transition-colors">
                  Cohort details →
                </a>
              )}
            </div>
          </div>
        </div>
      </section>
      </div>
    </StudentPortalShell>
  );
};

export default StudentDashboardPage;