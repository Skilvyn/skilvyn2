import React, { useEffect, useMemo, useState } from 'react';
import { Check, ExternalLink, Play, Search } from 'lucide-react';
import { useOnlineAuth } from '../contexts/OnlineAuthContext';
import { StudentPortalShell } from '../components/StudentPortalShell';
import {
  fetchBatch,
  fetchProgressItems,
  fetchRecordedLectures,
  markProgress,
} from '../services/courseService';
import type { Batch, RecordedLecture, StudentProgressItem } from '../lib/course.types';
import { demoBatch, demoLectures, loadDemoStudent } from '../lib/demoStudent';
import { requestAuthorizedMediaUrl } from '../services/sessionService';
import { isSafeExternalUrl } from '../lib/security';

const StudentVideosPage: React.FC = () => {
  const { onlineStudent, refresh, isDemo, updateDemo } = useOnlineAuth();

  const [batch, setBatch] = useState<Batch | null>(null);
  const [lectures, setLectures] = useState<RecordedLecture[]>([]);
  const [progress, setProgress] = useState<StudentProgressItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | 'watched' | 'unwatched'>('all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!onlineStudent) return;
    if (isDemo) {
      const saved = loadDemoStudent();
      const paid = saved?.student.is_paid !== false;
      setBatch(paid ? demoBatch : null);
      setLectures(paid ? demoLectures : []);
      setProgress(paid ? saved?.progress ?? [] : []);
      setLoading(false);
      return;
    }

    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const [l, p] = await Promise.all([
          onlineStudent.is_paid ? fetchRecordedLectures(onlineStudent.batch_id) : Promise.resolve([]),
          fetchProgressItems(onlineStudent.id),
        ]);
        if (cancelled) return;
        setLectures(l);
        setProgress(p);
        if (onlineStudent.batch_id) {
          const b = await fetchBatch(onlineStudent.batch_id);
          if (!cancelled) setBatch(b);
        }
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'Unable to load recorded classes.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [onlineStudent, isDemo]);

  const watchedIds = useMemo(
    () => new Set(progress.filter((i) => i.item_type === 'lecture').map((i) => i.item_id)),
    [progress]
  );

  const filteredLectures = useMemo(() => {
    return lectures
      .filter((lec) => {
        const isWatched = watchedIds.has(lec.id);
        if (statusFilter === 'watched' && !isWatched) return false;
        if (statusFilter === 'unwatched' && isWatched) return false;
        if (query.trim()) {
          const q = query.trim().toLowerCase();
          const hit =
            lec.title.toLowerCase().includes(q) ||
            (lec.description || '').toLowerCase().includes(q);
          if (!hit) return false;
        }
        return true;
      })
      .sort((a, b) => a.sort_order - b.sort_order);
  }, [lectures, statusFilter, query, watchedIds]);

  const markWatched = async (lectureId: string) => {
    if (!onlineStudent || watchedIds.has(lectureId)) return;
    if (isDemo) {
      updateDemo({ progressItem: { type: 'lecture', id: lectureId } });
      const saved = loadDemoStudent();
      setProgress(saved?.progress ?? []);
      return;
    }
    await markProgress(onlineStudent.id, 'lecture', lectureId);
    setProgress((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        online_student_id: onlineStudent.id,
        item_type: 'lecture',
        item_id: lectureId,
        completed_at: new Date().toISOString(),
      },
    ]);
    await refresh();
  };

  const openAuthorizedLecture = async (lec: RecordedLecture) => {
    setError(null);
    if (isDemo) {
      if (isSafeExternalUrl(lec.video_url)) {
        window.open(lec.video_url, '_blank', 'noopener,noreferrer');
      }
      await markWatched(lec.id);
      return;
    }
    try {
      const authorized = await requestAuthorizedMediaUrl('lecture', lec.id);
      if (!isSafeExternalUrl(authorized.url)) {
        throw new Error('Blocked unsafe media URL.');
      }
      window.open(authorized.url, '_blank', 'noopener,noreferrer');
      await markWatched(lec.id);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'Your session is no longer active or you are not authorized to view this video.'
      );
    }
  };

  const watchedCount = lectures.filter((l) => watchedIds.has(l.id)).length;

  return (
    <StudentPortalShell batch={batch}>
      {/* Page Header */}
      <header className="pb-8 border-b border-skilvyn-border">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-skilvyn-blue">
              Video Archive
            </p>
            <h1 className="mt-1.5 text-[28px] sm:text-[34px] font-bold tracking-[-0.025em] text-skilvyn-navy">
              Recorded Classes
            </h1>
            <p className="mt-1.5 text-[14px] text-skilvyn-slate">
              Lectures published for your cohort, in the order they are added.
            </p>
          </div>
          <div className="rounded-md border border-skilvyn-border bg-skilvyn-white px-3.5 py-2 text-[13px] text-skilvyn-slate shrink-0">
            <strong className="font-semibold text-skilvyn-navy tabular-nums">{watchedCount}</strong>{' '}
            of{' '}
            <strong className="font-semibold text-skilvyn-navy tabular-nums">
              {lectures.length}
            </strong>{' '}
            lectures watched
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
            placeholder="Search lectures"
            className="w-full h-10 rounded-md border border-skilvyn-border bg-skilvyn-white pl-9 pr-3 text-[13px] text-skilvyn-navy placeholder-skilvyn-slate outline-none focus:border-skilvyn-blue focus:ring-2 focus:ring-skilvyn-blue-tint"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-md border border-skilvyn-border bg-skilvyn-white p-0.5 text-[12px]">
            {(['all', 'unwatched', 'watched'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1.5 rounded font-medium capitalize transition-colors ${
                  statusFilter === s
                    ? 'bg-skilvyn-navy text-white'
                    : 'text-skilvyn-slate hover:text-skilvyn-navy'
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          {(statusFilter !== 'all' || query) && (
            <button
              type="button"
              onClick={() => {
                setStatusFilter('all');
                setQuery('');
              }}
              className="h-10 px-2 text-[13px] font-semibold text-skilvyn-blue hover:underline"
            >
              Reset
            </button>
          )}
        </div>
      </section>

      {error && (
        <div className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">
          {error}
        </div>
      )}

      <section className="pt-8">
        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="space-y-3">
                <div className="aspect-video rounded-lg bg-skilvyn-white border border-skilvyn-border" />
                <div className="h-4 w-3/4 bg-skilvyn-border rounded" />
                <div className="h-3 w-1/2 bg-skilvyn-border/60 rounded" />
              </div>
            ))}
          </div>
        ) : !onlineStudent?.is_paid ? (
          <div className="rounded-lg border border-skilvyn-border bg-skilvyn-white p-10 text-center">
            <p className="text-[15px] font-semibold text-skilvyn-navy">
              Recorded lectures unlock after enrollment confirmation
            </p>
            <p className="mt-1 text-[13px] text-skilvyn-slate">
              Complete checkout to access all pre-recorded lessons and live session replays.
            </p>
          </div>
        ) : filteredLectures.length === 0 ? (
          <div className="rounded-lg border border-skilvyn-border bg-skilvyn-white p-10 text-center">
            <p className="text-[15px] font-semibold text-skilvyn-navy">No recorded classes found</p>
            <p className="mt-1 text-[13px] text-skilvyn-slate">
              {lectures.length === 0
                ? 'Recorded lectures will appear here once they are added in the database.'
                : 'Try a different search.'}
            </p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredLectures.map((lec) => {
              const watched = watchedIds.has(lec.id);
              return (
                <article key={lec.id} className="flex flex-col">
                  <button
                    type="button"
                    onClick={() => void openAuthorizedLecture(lec)}
                    className="group relative block w-full text-left aspect-video rounded-md overflow-hidden border border-skilvyn-border bg-skilvyn-navy"
                  >
                    {lec.thumbnail_url ? (
                      <img
                        src={lec.thumbnail_url}
                        alt={lec.title}
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full bg-skilvyn-navy" />
                    )}
                    <div className="absolute bottom-3 right-3 w-9 h-9 rounded-full bg-skilvyn-white text-skilvyn-navy flex items-center justify-center shadow-sm group-hover:bg-skilvyn-blue group-hover:text-white transition-colors">
                      <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                    </div>
                    {lec.duration_label && (
                      <span className="absolute bottom-3 left-3 rounded bg-black/75 px-2 py-0.5 text-[11px] font-medium text-white">
                        {lec.duration_label}
                      </span>
                    )}
                  </button>
                  <h2 className="mt-3 text-[16px] font-semibold text-skilvyn-navy leading-snug">
                    {lec.title}
                  </h2>
                  {lec.description && (
                    <p className="mt-1 text-[13px] text-skilvyn-slate leading-relaxed">{lec.description}</p>
                  )}
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => void openAuthorizedLecture(lec)}
                      className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-skilvyn-blue hover:underline"
                    >
                      {watched ? 'Rewatch' : 'Watch'}
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                    {watched ? (
                      <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-skilvyn-success">
                        <Check className="w-3.5 h-3.5" />
                        Watched
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => markWatched(lec.id)}
                        className="text-[12px] font-medium text-skilvyn-slate hover:text-skilvyn-navy"
                      >
                        Mark as watched
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </StudentPortalShell>
  );
};

export default StudentVideosPage;
