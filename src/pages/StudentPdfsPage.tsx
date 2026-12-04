import React, { useEffect, useMemo, useState } from 'react';
import { Check, Download, ExternalLink, Search } from 'lucide-react';
import { useOnlineAuth } from '../contexts/OnlineAuthContext';
import { StudentPortalShell } from '../components/StudentPortalShell';
import {
  fetchBatch,
  fetchCourseDays,
  fetchProgressItems,
  markProgress,
} from '../services/courseService';
import type { Batch, CourseDay, StudentProgressItem } from '../lib/course.types';
import { demoBatch, demoDays, loadDemoStudent } from '../lib/demoStudent';
import { requestAuthorizedMediaUrl } from '../services/sessionService';
import { isSafeExternalUrl } from '../lib/security';

const StudentPdfsPage: React.FC = () => {
  const { onlineStudent, refresh, isDemo, updateDemo } = useOnlineAuth();

  const [batch, setBatch] = useState<Batch | null>(null);
  const [days, setDays] = useState<CourseDay[]>([]);
  const [progress, setProgress] = useState<StudentProgressItem[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!onlineStudent) return;
    if (isDemo) {
      const saved = loadDemoStudent();
      const paid = saved?.student.is_paid !== false;
      setBatch(paid ? demoBatch : null);
      setDays(paid ? demoDays : []);
      setProgress(paid ? saved?.progress ?? [] : []);
      setLoading(false);
      return;
    }

    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const [d, p] = await Promise.all([
          onlineStudent.is_paid ? fetchCourseDays(onlineStudent.batch_id) : Promise.resolve([]),
          fetchProgressItems(onlineStudent.id),
        ]);
        if (cancelled) return;
        setDays(d);
        setProgress(p);
        if (onlineStudent.batch_id) {
          const b = await fetchBatch(onlineStudent.batch_id);
          if (!cancelled) setBatch(b);
        }
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'Unable to load learning materials.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [onlineStudent, isDemo]);

  const completedDayIds = useMemo(
    () => new Set(progress.filter((i) => i.item_type === 'day').map((i) => i.item_id)),
    [progress]
  );

  const filteredDays = useMemo(() => {
    const q = query.trim().toLowerCase();
    return days
      .filter((day) => {
        if (!q) return true;
        return (
          day.title.toLowerCase().includes(q) ||
          (day.material_name || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.day_number - b.day_number);
  }, [days, query]);

  const markRead = async (dayId: string) => {
    if (!onlineStudent || completedDayIds.has(dayId)) return;
    if (isDemo) {
      updateDemo({ progressItem: { type: 'day', id: dayId } });
      const saved = loadDemoStudent();
      setProgress(saved?.progress ?? []);
      return;
    }
    await markProgress(onlineStudent.id, 'day', dayId);
    setProgress((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        online_student_id: onlineStudent.id,
        item_type: 'day',
        item_id: dayId,
        completed_at: new Date().toISOString(),
      },
    ]);
    await refresh();
  };

  const openAuthorizedMaterial = async (day: CourseDay) => {
    setError(null);
    if (!day.material_url) return;
    if (isDemo) {
      if (isSafeExternalUrl(day.material_url)) {
        window.open(day.material_url, '_blank', 'noopener,noreferrer');
      }
      await markRead(day.id);
      return;
    }
    try {
      const authorized = await requestAuthorizedMediaUrl('material', day.id);
      if (!isSafeExternalUrl(authorized.url)) {
        throw new Error('Blocked unsafe material URL.');
      }
      window.open(authorized.url, '_blank', 'noopener,noreferrer');
      await markRead(day.id);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'Your session is no longer active or you are not authorized to view this document.'
      );
    }
  };

  const completedCount = days.filter((d) => completedDayIds.has(d.id)).length;

  return (
    <StudentPortalShell batch={batch}>
      {/* Page Header */}
      <header className="pb-8 border-b border-skilvyn-border">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-skilvyn-blue">
              Document Library
            </p>
            <h1 className="mt-1.5 text-[28px] sm:text-[34px] font-bold tracking-[-0.025em] text-skilvyn-navy">
              Learning Materials
            </h1>
            <p className="mt-1.5 text-[14px] text-skilvyn-slate">
              Notes and files published for your cohort.
            </p>
          </div>
          <div className="rounded-md border border-skilvyn-border bg-skilvyn-white px-3.5 py-2 text-[13px] text-skilvyn-slate shrink-0">
            <strong className="font-semibold text-skilvyn-navy tabular-nums">
              {completedCount}
            </strong>{' '}
            of{' '}
            <strong className="font-semibold text-skilvyn-navy tabular-nums">
              {days.length}
            </strong>{' '}
            completed
          </div>
        </div>
      </header>

      {/* Filter Bar */}
      <section className="py-6 border-b border-skilvyn-border flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-skilvyn-slate absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search materials"
            className="w-full h-10 rounded-md border border-skilvyn-border bg-skilvyn-white pl-9 pr-3 text-[13px] text-skilvyn-navy placeholder-skilvyn-slate outline-none focus:border-skilvyn-blue focus:ring-2 focus:ring-skilvyn-blue-tint"
          />
        </div>

        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            className="h-10 px-3 text-[13px] font-semibold text-skilvyn-blue hover:underline"
          >
            Reset
          </button>
        )}
      </section>

      {error && (
        <div className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">
          {error}
        </div>
      )}

      {/* Document Library Table */}
      <section className="pt-6">
        {loading ? (
          <div className="space-y-3 animate-pulse">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-14 rounded-lg bg-skilvyn-white border border-skilvyn-border"
              />
            ))}
          </div>
        ) : !onlineStudent?.is_paid ? (
          <div className="rounded-lg border border-skilvyn-border bg-skilvyn-white p-10 text-center">
            <p className="text-[15px] font-semibold text-skilvyn-navy">
              Materials unlock after enrollment confirmation
            </p>
            <p className="mt-1 text-[13px] text-skilvyn-slate">
              Complete checkout to open the files published for your cohort.
            </p>
          </div>
        ) : filteredDays.length === 0 ? (
          <div className="rounded-lg border border-skilvyn-border bg-skilvyn-white p-10 text-center">
            <p className="text-[15px] font-semibold text-skilvyn-navy">No study materials found</p>
            <p className="mt-1 text-[13px] text-skilvyn-slate">
              {days.length === 0
                ? 'Materials will appear here once they are added in the database.'
                : 'Try a different search.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto border border-skilvyn-border rounded-lg bg-skilvyn-white">
            <table className="w-full text-left border-collapse min-w-[740px]">
              <thead>
                <tr className="bg-skilvyn-ivory/75 border-b border-skilvyn-border text-[12px] font-semibold text-skilvyn-slate">
                  <th className="py-3 px-4">Material</th>
                  <th className="py-3 px-4">File</th>
                  <th className="py-3 px-4 w-32">Status</th>
                  <th className="py-3 px-4 text-right w-52">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-skilvyn-border text-[13px]">
                {filteredDays.map((day) => {
                  const done = completedDayIds.has(day.id);
                  return (
                    <tr key={day.id} className="hover:bg-skilvyn-ivory/45 transition-colors">
                      <td className="py-4 px-4 align-top">
                        <p className="font-semibold text-skilvyn-navy">{day.title}</p>
                      </td>

                      <td className="py-4 px-4 align-top max-w-[200px]">
                        <span
                          title={day.material_name || `Day-${day.day_number}-Notes.pdf`}
                          className="block font-mono text-[12px] text-skilvyn-slate truncate"
                        >
                          {day.material_name || `Day-${day.day_number}-Notes.pdf`}
                        </span>
                      </td>

                      <td className="py-4 px-4 align-top whitespace-nowrap">
                        {done ? (
                          <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-skilvyn-success">
                            <Check className="w-3.5 h-3.5" />
                            Completed
                          </span>
                        ) : (
                          <span className="text-[12px] text-skilvyn-slate">Unread</span>
                        )}
                      </td>

                      <td className="py-4 px-4 align-top text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          {day.material_url ? (
                            <button
                              type="button"
                              onClick={() => void openAuthorizedMaterial(day)}
                              className="inline-flex items-center gap-1.5 rounded-md bg-skilvyn-blue hover:bg-skilvyn-blue-hover px-3 py-1.5 text-[12px] font-semibold text-white transition-colors"
                            >
                              <Download className="w-3.5 h-3.5" />
                              PDF
                              <ExternalLink className="w-3 h-3 opacity-80" />
                            </button>
                          ) : (
                            <span className="text-[12px] text-skilvyn-slate">Pending upload</span>
                          )}

                          {!done && (
                            <button
                              type="button"
                              onClick={() => markRead(day.id)}
                              className="rounded-md border border-skilvyn-border bg-skilvyn-ivory/60 hover:bg-skilvyn-ivory px-2.5 py-1.5 text-[12px] font-medium text-skilvyn-navy"
                            >
                              Mark read
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </StudentPortalShell>
  );
};

export default StudentPdfsPage;
