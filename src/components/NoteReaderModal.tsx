import React, { useState } from 'react';
import { motion } from 'motion/react';
import { X, BookOpen, Clock, Calendar, CheckCircle, ArrowRight, Share2, Sparkles, HelpCircle } from 'lucide-react';
import { StudentNote } from '../types';
import { COMPETENCIES } from '../data/mockData';

interface NoteReaderModalProps {
  note: StudentNote | null;
  onClose: () => void;
  onMarkComplete?: (noteId: string) => void;
}

export const NoteReaderModal: React.FC<NoteReaderModalProps> = ({
  note,
  onClose,
  onMarkComplete
}) => {
  const [reflectionAnswer, setReflectionAnswer] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  if (!note) return null;

  const comp = COMPETENCIES.find(c => c.id === note.competencyId);

  const handleSubmitReflection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reflectionAnswer.trim()) return;
    setIsSubmitted(true);
    if (onMarkComplete) {
      onMarkComplete(note.id);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto bg-black/80 backdrop-blur-sm" id="note-reader-overlay">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 16 }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
        className="relative w-full max-w-3xl bg-[#070D1D] border border-[#1E2E56] rounded-2xl shadow-2xl overflow-hidden my-8"
        id="note-reader-content"
      >
        {/* Top Header Bar */}
        <div className="sticky top-0 z-10 bg-[#070D1D]/95 backdrop-blur-md border-b border-[#1A284A] px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="px-2.5 py-1 rounded bg-[#111E44] border border-[#2563EB]/40 text-xs font-semibold text-[#93C5FD]">
              {comp?.shortName || 'Practical Note'}
            </span>
            <span className="text-xs text-[#94A3B8] flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              {note.readTime}
            </span>
            <span className="text-xs text-[#64748B] hidden sm:inline">•</span>
            <span className="text-xs text-[#64748B] hidden sm:inline">{note.gradeLevel}</span>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#94A3B8] hover:text-white hover:bg-[#111E44] transition-colors"
            aria-label="Close Note"
            id="close-note-reader-btn"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Note Body with Clean Editorial Typography */}
        <div className="p-6 sm:p-8 space-y-8 max-h-[75vh] overflow-y-auto">
          
          {/* Note Title */}
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white font-sans-main tracking-tight leading-snug">
              {note.title}
            </h2>
            <p className="text-sm text-[#94A3B8] mt-2 font-editorial italic text-base">
              {note.summary}
            </p>
          </div>

          {/* Section 1: Core Concept */}
          <div className="space-y-3">
            <h3 className="text-xs uppercase tracking-widest text-[#D4AF37] font-bold">
              1. The Core Concept
            </h3>
            <p className="text-sm sm:text-base text-[#CBD5E1] leading-relaxed">
              {note.content.coreConcept}
            </p>
          </div>

          {/* Section 2: Why Academics Alone Aren't Enough */}
          <div className="p-4 sm:p-5 rounded-xl bg-[#0A1226] border border-[#1B294B] space-y-2">
            <h3 className="text-xs uppercase tracking-widest text-[#60A5FA] font-bold">
              2. Why School Exams Don't Test This
            </h3>
            <p className="text-sm text-[#CBD5E1] leading-relaxed">
              {note.content.whyAcademicsArentEnough}
            </p>
          </div>

          {/* Section 3: Real-World Scenario */}
          <div className="space-y-3">
            <h3 className="text-xs uppercase tracking-widest text-[#94A3B8] font-bold">
              3. The Real-World Situation
            </h3>
            <div className="p-4 rounded-xl bg-[#060B18] border-l-4 border-l-[#2563EB] border-t border-r border-b border-[#142038]">
              <p className="text-sm text-[#E2E8F0] leading-relaxed italic">
                "{note.content.realWorldScenario}"
              </p>
            </div>
          </div>

          {/* Section 4: Practical Action Framework */}
          <div className="space-y-4">
            <h3 className="text-xs uppercase tracking-widest text-[#D4AF37] font-bold">
              4. Practical Method Framework
            </h3>
            <div className="space-y-2.5">
              {note.content.practicalFramework.map((step) => (
                <div
                  key={step.step}
                  className="p-3.5 rounded-lg bg-[#0A1226] border border-[#162443] flex items-start gap-3.5"
                >
                  <span className="w-6 h-6 rounded-full bg-[#1E3A8A] text-[#93C5FD] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {step.step}
                  </span>
                  <div>
                    <h4 className="text-sm font-semibold text-white">
                      {step.name}
                    </h4>
                    <p className="text-xs sm:text-sm text-[#94A3B8] mt-0.5 leading-relaxed">
                      {step.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 5: Exercise Prompt */}
          <div className="p-4 sm:p-5 rounded-xl bg-[#0B1530] border border-[#2563EB]/40 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#93C5FD]">
              <Sparkles className="w-4 h-4 text-[#D4AF37]" />
              Applied Exercise
            </div>
            <p className="text-sm text-[#E2E8F0] leading-relaxed">
              {note.content.exercisePrompt}
            </p>
          </div>

          {/* Section 6: Student Reflection Box */}
          <div className="pt-4 border-t border-[#1A284A] space-y-4">
            <div className="flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-[#D4AF37]" />
              <h3 className="text-sm font-semibold text-white">
                Personal Reflection
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-[#94A3B8]">
              {note.content.reflectionQuestion}
            </p>

            {isSubmitted ? (
              <div className="p-4 rounded-xl bg-[#062419] border border-[#10B981]/30 text-[#A7F3D0] flex items-center gap-3">
                <CheckCircle className="w-5 h-5 text-[#10B981] shrink-0" />
                <div className="text-xs sm:text-sm">
                  <span className="font-semibold block">Reflection Recorded in Your Student Portfolio</span>
                  Your reflection has been timestamped and credited toward your {comp?.shortName || 'practical'} competency growth.
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitReflection} className="space-y-3">
                <textarea
                  rows={3}
                  value={reflectionAnswer}
                  onChange={(e) => setReflectionAnswer(e.target.value)}
                  placeholder="Type your honest reflection here..."
                  className="w-full rounded-xl bg-[#060B18] border border-[#1A284A] focus:border-[#3B82F6] focus:outline-none p-3.5 text-sm text-[#E2E8F0] placeholder-[#64748B] resize-none"
                  id="student-reflection-input"
                />
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-[#64748B]">
                    Private to your student log & school coordinator
                  </span>
                  <button
                    type="submit"
                    disabled={!reflectionAnswer.trim()}
                    className="px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-semibold transition-colors flex items-center gap-1.5"
                    id="submit-reflection-btn"
                  >
                    Save Reflection
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>
            )}
          </div>

        </div>

        {/* Footer info bar */}
        <div className="bg-[#050A14] border-t border-[#1A284A] px-6 py-3 flex items-center justify-between text-xs text-[#64748B]">
          <span>Skilvyn Student Practical Learning Note • {note.id}</span>
          <button
            onClick={onClose}
            className="text-[#94A3B8] hover:text-white transition-colors"
          >
            Close
          </button>
        </div>
      </motion.div>
    </div>
  );
};
