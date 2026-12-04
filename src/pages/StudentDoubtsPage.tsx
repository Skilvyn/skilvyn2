import React, { useEffect, useState } from 'react';
import { ExternalLink, Paperclip } from 'lucide-react';
import { useOnlineAuth } from '../contexts/OnlineAuthContext';
import { StudentPortalShell } from '../components/StudentPortalShell';
import {
  createStudentDoubt,
  fetchBatch,
  fetchStudentDoubts,
} from '../services/courseService';
import type { Batch, StudentDoubt } from '../lib/course.types';
import { demoBatch, loadDemoStudent } from '../lib/demoStudent';
import { TECHSPHERE_MODULES } from '../data/techSphereCurriculum';

const SUPPORT_WHATSAPP =
  (import.meta.env.VITE_SUPPORT_WHATSAPP as string) || '';

function buildWhatsAppUrl(params: {
  studentName: string;
  batchLabel: string;
  domainName: string;
  topic: string;
  question: string;
  studentWhatsapp: string;
  attachmentName?: string;
}): string | null {
  const cleanSupport = SUPPORT_WHATSAPP.replace(/\D/g, '');
  if (!cleanSupport) return null;
  const lines = [
    '*Skilvyn TechSphere — Academic Doubt*',
    `Student: ${params.studentName}`,
    `Cohort: ${params.batchLabel}`,
    `Module: ${params.domainName}`,
    `Topic: ${params.topic}`,
    `Student WhatsApp: ${params.studentWhatsapp}`,
  ];
  if (params.attachmentName) {
    lines.push(`Reference file (will attach in chat): ${params.attachmentName}`);
  }
  lines.push('', `Question: ${params.question}`);
  return `https://wa.me/${cleanSupport}?text=${encodeURIComponent(lines.join('\n'))}`;
}

const StudentDoubtsPage: React.FC = () => {
  const { profile, onlineStudent, isDemo, updateDemo } = useOnlineAuth();
  const [batch, setBatch] = useState<Batch | null>(null);
  const [doubts, setDoubts] = useState<StudentDoubt[]>([]);
  const [domainName, setDomainName] = useState(TECHSPHERE_MODULES[0].title);
  const [topic, setTopic] = useState('');
  const [question, setQuestion] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState(onlineStudent?.phone || '');
  const [attachmentName, setAttachmentName] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{
    message: string;
    whatsappUrl: string | null;
  } | null>(null);

  useEffect(() => {
    if (!onlineStudent) return;
    setWhatsappNumber((prev) => prev || onlineStudent.phone || '');
    if (isDemo) {
      const saved = loadDemoStudent();
      const paid = saved?.student.is_paid !== false;
      setBatch(paid ? demoBatch : null);
      setDoubts(paid ? saved?.doubts ?? [] : []);
      setLoading(false);
      return;
    }

    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const list = await fetchStudentDoubts(onlineStudent.id);
        if (cancelled) return;
        setDoubts(list);
        if (onlineStudent.batch_id) {
          const b = await fetchBatch(onlineStudent.batch_id);
          if (!cancelled) setBatch(b);
        }
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'Unable to load submitted doubts.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [onlineStudent, isDemo]);

  const batchLabel = batch
    ? `Batch #${String(batch.batch_number ?? 1).padStart(2, '0')} (${batch.name})`
    : 'Skilvyn TechSphere';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onlineStudent) return;
    setBusy(true);
    setError(null);
    setConfirmation(null);

    try {
      const payload = {
        domain_name: domainName,
        topic: topic.trim(),
        question: attachmentName
          ? `${question.trim()}\n[Attachment to share on WhatsApp: ${attachmentName}]`
          : question.trim(),
        whatsapp_number: whatsappNumber.trim(),
      };

      if (isDemo) {
        updateDemo({ doubt: payload });
        const saved = loadDemoStudent();
        setDoubts(saved?.doubts ?? []);
      } else {
        const created = await createStudentDoubt({
          online_student_id: onlineStudent.id,
          ...payload,
        });
        setDoubts((prev) => [created, ...prev]);
      }

      const whatsappUrl = buildWhatsAppUrl({
        studentName: profile?.full_name || 'Student',
        batchLabel,
        domainName: payload.domain_name,
        topic: payload.topic,
        question: question.trim(),
        studentWhatsapp: payload.whatsapp_number,
        attachmentName: attachmentName || undefined,
      });

      setConfirmation({
        message: 'Your question has been logged to your academic record.',
        whatsappUrl,
      });
      setTopic('');
      setQuestion('');
      setAttachmentName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit your question.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <StudentPortalShell batch={batch}>
      {/* Header */}
      <header className="pb-8 border-b border-skilvyn-border">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-skilvyn-blue">
          Academic Support
        </p>
        <h1 className="mt-1.5 text-[28px] sm:text-[34px] font-bold tracking-[-0.025em] text-skilvyn-navy">
          Ask a Doubt
        </h1>
        <p className="mt-1.5 text-[14px] text-skilvyn-slate max-w-2xl">
          Submit a structured question tied to any TechSphere module. Questions are recorded here
          and routed directly to our mentor WhatsApp desk for 1-on-1 resolution.
        </p>
      </header>

      <div className="pt-8 grid lg:grid-cols-12 gap-8 items-start">
        {/* Left: Question Submission Form */}
        <section className="lg:col-span-6 rounded-lg border border-skilvyn-border bg-skilvyn-white p-6">
          <h2 className="text-[17px] font-semibold text-skilvyn-navy">Submit a Question</h2>
          <p className="mt-1 text-[13px] text-skilvyn-slate">
            Include the exact topic and where you got stuck so our faculty can reply clearly.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label className="block text-[13px] font-medium text-skilvyn-navy mb-1.5">
                Relevant Module
              </label>
              <select
                value={domainName}
                onChange={(e) => setDomainName(e.target.value)}
                className="w-full h-10 rounded-md border border-skilvyn-border bg-skilvyn-white px-3 text-[13px] text-skilvyn-navy outline-none focus:border-skilvyn-blue focus:ring-2 focus:ring-skilvyn-blue-tint"
              >
                {TECHSPHERE_MODULES.map((m) => (
                  <option key={m.id} value={m.title}>
                    Module 0{m.number} — {m.title}
                  </option>
                ))}
                <option value="Live Session / General Query">Live Session / General Query</option>
              </select>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[13px] font-medium text-skilvyn-navy mb-1.5">
                  Topic / Subject
                </label>
                <input
                  required
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g. DNS resolution steps"
                  className="w-full h-10 rounded-md border border-skilvyn-border bg-skilvyn-white px-3 text-[13px] text-skilvyn-navy placeholder-skilvyn-slate outline-none focus:border-skilvyn-blue focus:ring-2 focus:ring-skilvyn-blue-tint"
                />
              </div>

              <div>
                <label className="block text-[13px] font-medium text-skilvyn-navy mb-1.5">
                  Your WhatsApp Number
                </label>
                <input
                  required
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  placeholder="10-digit WhatsApp number"
                  className="w-full h-10 rounded-md border border-skilvyn-border bg-skilvyn-white px-3 text-[13px] text-skilvyn-navy placeholder-skilvyn-slate outline-none focus:border-skilvyn-blue focus:ring-2 focus:ring-skilvyn-blue-tint"
                />
              </div>
            </div>

            <div>
              <label className="block text-[13px] font-medium text-skilvyn-navy mb-1.5">
                Question Description
              </label>
              <textarea
                required
                rows={5}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Describe what you tried and what is unclear…"
                className="w-full rounded-md border border-skilvyn-border bg-skilvyn-white p-3 text-[13px] text-skilvyn-navy placeholder-skilvyn-slate outline-none focus:border-skilvyn-blue focus:ring-2 focus:ring-skilvyn-blue-tint resize-y"
              />
            </div>

            <div>
              <label className="block text-[13px] font-medium text-skilvyn-navy mb-1.5">
                Screenshot or Document (optional)
              </label>
              <label className="flex items-center justify-between gap-3 rounded-md border border-dashed border-skilvyn-border bg-skilvyn-ivory/60 hover:border-skilvyn-blue px-3.5 py-2.5 cursor-pointer transition-colors">
                <span className="inline-flex items-center gap-2 text-[13px] text-skilvyn-slate truncate">
                  <Paperclip className="w-4 h-4 shrink-0" />
                  {attachmentName || 'Select image or PDF to reference on WhatsApp'}
                </span>
                <span className="text-[12px] font-semibold text-skilvyn-blue shrink-0">
                  Choose file
                </span>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  className="hidden"
                  onChange={(e) => setAttachmentName(e.target.files?.[0]?.name || '')}
                />
              </label>
              <p className="mt-1 text-[11px] text-skilvyn-slate">
                Note: Attach the selected file directly in WhatsApp chat when sending for instant
                mentor review.
              </p>
            </div>

            {error && (
              <p className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center justify-center rounded-md bg-skilvyn-blue hover:bg-skilvyn-blue-hover disabled:opacity-60 px-5 py-2.5 text-[13px] font-semibold text-white transition-colors"
            >
              {busy ? 'Submitting…' : 'Submit Question'}
            </button>
          </form>

          {confirmation && (
            <div className="mt-6 rounded-md border border-[#C6EBD9] bg-[#ECFDF5] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-[13px] font-semibold text-skilvyn-navy">
                  {confirmation.message}
                </p>
                <p className="text-[12px] text-skilvyn-success mt-0.5">
                  {confirmation.whatsappUrl
                    ? 'Continue to WhatsApp to receive direct mentor assistance.'
                    : 'WhatsApp number is not yet configured in environment settings.'}
                </p>
              </div>
              {confirmation.whatsappUrl && (
                <a
                  href={confirmation.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 inline-flex items-center gap-1.5 rounded-md bg-skilvyn-success hover:bg-[#147453] px-4 py-2 text-[12px] font-semibold text-white"
                >
                  Open WhatsApp
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          )}
        </section>

        {/* Right: Submitted Questions History & Support Info */}
        <section className="lg:col-span-6 space-y-6">
          <div className="rounded-lg border border-skilvyn-border bg-skilvyn-white p-5">
            <h3 className="text-[14px] font-semibold text-skilvyn-navy">
              WhatsApp Doubt Support Guidelines
            </h3>
            <ul className="mt-2.5 space-y-1.5 text-[13px] text-skilvyn-slate">
              <li>• Availability: Monday to Saturday, 10:00 AM – 8:00 PM IST.</li>
              <li>• Expected response time: 2 to 6 hours during support hours.</li>
              <li>• Complex questions are also reviewed during weekly Live Doubt-Clearing Sessions.</li>
            </ul>
          </div>

          <div className="rounded-lg border border-skilvyn-border bg-skilvyn-white p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-[17px] font-semibold text-skilvyn-navy">Submitted Questions</h2>
              <span className="text-[12px] text-skilvyn-slate">{doubts.length} total</span>
            </div>

            {loading ? (
              <div className="space-y-3 animate-pulse">
                <div className="h-24 rounded-md bg-skilvyn-ivory" />
                <div className="h-24 rounded-md bg-skilvyn-ivory" />
              </div>
            ) : doubts.length === 0 ? (
              <div className="rounded-md border border-skilvyn-border bg-skilvyn-ivory/60 p-8 text-center">
                <p className="text-[14px] font-semibold text-skilvyn-navy">
                  No questions submitted yet
                </p>
                <p className="mt-1 text-[13px] text-skilvyn-slate">
                  Your submitted doubts and mentor responses will be tracked here.
                </p>
              </div>
            ) : (
              <div className="border-t border-skilvyn-border divide-y divide-skilvyn-border">
                {doubts.map((d) => {
                  const isAnswered = d.status === 'answered' || Boolean(d.instructor_reply);
                  const waUrl = buildWhatsAppUrl({
                    studentName: profile?.full_name || 'Student',
                    batchLabel,
                    domainName: d.domain_name,
                    topic: d.topic,
                    question: d.question,
                    studentWhatsapp: d.whatsapp_number,
                  });

                  return (
                    <article key={d.id} className="py-5 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[12px] font-semibold text-skilvyn-blue">
                          {d.domain_name}
                        </span>
                        <span
                          className={`text-[12px] font-semibold ${
                            isAnswered ? 'text-skilvyn-success' : 'text-skilvyn-warning'
                          }`}
                        >
                          {isAnswered ? 'Answered' : 'Awaiting WhatsApp Reply'}
                        </span>
                      </div>

                      <h3 className="text-[15px] font-semibold text-skilvyn-navy">{d.topic}</h3>
                      <p className="text-[13px] text-skilvyn-slate leading-relaxed whitespace-pre-line">
                        {d.question}
                      </p>

                      {d.instructor_reply && (
                        <div className="rounded-md border border-skilvyn-border bg-skilvyn-ivory/75 p-3.5 text-[13px]">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-skilvyn-success">
                            Instructor Reply
                          </p>
                          <p className="mt-1 text-skilvyn-navy leading-relaxed">
                            {d.instructor_reply}
                          </p>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[12px] text-skilvyn-slate">
                        <span>
                          WhatsApp: {d.whatsapp_number} ·{' '}
                          {new Date(d.created_at).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                        {waUrl && (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold text-skilvyn-success hover:underline"
                          >
                            Continue on WhatsApp →
                          </a>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </StudentPortalShell>
  );
};

export default StudentDoubtsPage;
