import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User, BookOpen, Award, Activity, Calendar, ChevronRight,
  CheckCircle, Circle, Clock, TrendingUp, BarChart2,
  Zap, Target, MessageSquare, FileText, Briefcase,
  Code, Cpu, Wifi, Shield, Radio, Brain, Users,
  MessageCircle, Presentation, Star, Gift, Rocket,
  Compass, Flag, Heart, Sparkles, Trophy, Medal, Crown
} from 'lucide-react';
import { useStudentAsync } from '../hooks/useAsyncData';
import { fetchStudentProgress } from '../services/studentService';

// ============================================================
// TYPES
// ============================================================

interface Subject {
  id: string;
  name: string;
  icon: React.ReactNode;
  progress: number;
  status: 'completed' | 'in-progress' | 'upcoming';
  modules: Module[];
  teacher?: string;
}

interface Module {
  id: string;
  name: string;
  status: 'completed' | 'in-progress' | 'upcoming';
  completedAt?: string;
  duration?: string;
}

interface Skill {
  id: string;
  name: string;
  category: 'technical' | 'core';
  progress: number;
  level?: 'beginner' | 'intermediate' | 'advanced';
}

interface Project {
  id: string;
  name: string;
  status: 'completed' | 'in-progress' | 'pending';
  progress: number;
  skills: string[];
  dueDate?: string;
  description?: string;
}

interface Assessment {
  id: string;
  name: string;
  score: number;
  date: string;
  subject?: string;
  feedback?: string;
}

interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  earnedAt: string;
}

interface Activity {
  id: string;
  date: string;
  description: string;
  type: 'assessment' | 'module' | 'project' | 'feedback' | 'goal' | 'achievement';
}

interface Feedback {
  id: string;
  text: string;
  focusAreas: string[];
  date?: string;
  from?: string;
}

interface StudentData {
  id: string;
  name: string;
  avatar?: string;
  rollNo: string;
  className: string;
  section: string;
  school: string;
  overallProgress: number;
  lastUpdated: string;
  stats: {
    subjects: number;
    modulesCompleted: number;
    projectsCompleted: number;
    skillsDeveloped: number;
    assessmentsTaken: number;
    averageScore: number;
  };
  subjects: Subject[];
  skills: Skill[];
  projects: Project[];
  assessments: Assessment[];
  achievements: Achievement[];
  activities: Activity[];
  feedback: Feedback;
  learningPath: { label: string; status: 'completed' | 'current' | 'upcoming' }[];
}

// ============================================================
// COMPONENTS
// ============================================================

// Clay surface wrapper
const ClaySurface: React.FC<{ children: React.ReactNode; className?: string; raised?: boolean }> = ({
  children,
  className = '',
  raised = true,
}) => {
  const base = 'bg-white/90 backdrop-blur-sm rounded-2xl transition-all duration-300';
  const shadow = raised
    ? 'shadow-[0_8px_30px_rgba(0,0,0,0.06)] shadow-[inset_0_2px_4px_rgba(255,255,255,0.8)]'
    : 'shadow-[inset_0_2px_8px_rgba(0,0,0,0.06)]';
  return (
    <div className={`${base} ${shadow} ${className}`}>
      {children}
    </div>
  );
};

// Progress Ring
const ProgressRing: React.FC<{ percentage: number; size?: number; strokeWidth?: number; color?: string }> = ({
  percentage,
  size = 120,
  strokeWidth = 8,
  color = '#2563EB',
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percentage / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="transform -rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#E8EDF5"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-1000 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center flex-col">
        <span className="text-3xl font-bold text-[#0A0F1A]">{percentage}%</span>
      </div>
    </div>
  );
};

// Progress Bar
const ProgressBar: React.FC<{ value: number; max?: number; className?: string; color?: string }> = ({
  value,
  max = 100,
  className = '',
  color = 'bg-[#2563EB]',
}) => {
  const percent = Math.min((value / max) * 100, 100);
  return (
    <div className={`w-full h-2 bg-[#E8EDF5] rounded-full overflow-hidden ${className}`}>
      <div
        className={`h-full ${color} rounded-full transition-all duration-1000 ease-out`}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
};

// Subject Modules
const SubjectModules: React.FC<{ modules: Module[] }> = ({ modules }) => {
  return (
    <ul className="space-y-2 mt-3">
      {modules.map((mod) => (
        <li key={mod.id} className="flex items-center gap-3 text-sm">
          <span className="w-4 flex-shrink-0">
            {mod.status === 'completed' && <CheckCircle size={16} className="text-green-500" />}
            {mod.status === 'in-progress' && <div className="w-4 h-4 rounded-full border-2 border-[#2563EB] flex items-center justify-center"><div className="w-2 h-2 rounded-full bg-[#2563EB]" /></div>}
            {mod.status === 'upcoming' && <Circle size={16} className="text-[#94A3B8]" />}
          </span>
          <span className={`flex-1 ${mod.status === 'completed' ? 'text-[#4A5A7A] line-through' : 'text-[#0A0F1A]'}`}>
            {mod.name}
          </span>
          {mod.duration && <span className="text-xs text-[#94A3B8]">{mod.duration}</span>}
          {mod.completedAt && <span className="text-xs text-[#94A3B8]">✓ {mod.completedAt}</span>}
        </li>
      ))}
    </ul>
  );
};

// Activity type icon
const ActivityIcon: React.FC<{ type: Activity['type'] }> = ({ type }) => {
  const icons = {
    assessment: <FileText size={16} className="text-[#2563EB]" />,
    module: <BookOpen size={16} className="text-[#4A5A7A]" />,
    project: <Briefcase size={16} className="text-[#4A5A7A]" />,
    feedback: <MessageSquare size={16} className="text-[#2563EB]" />,
    goal: <Target size={16} className="text-[#4A5A7A]" />,
    achievement: <Award size={16} className="text-yellow-500" />,
  };
  return icons[type] || null;
};

// ============================================================
// MAIN COMPONENT
// ============================================================

const StudentProgressPage: React.FC = () => {
  const { data, loading, error } = useStudentAsync(fetchStudentProgress);
  const [expandedSubject, setExpandedSubject] = useState<string | null>(null);
  const [animate, setAnimate] = useState(false);

  useEffect(() => {
    setAnimate(true);
  }, []);

  if (loading || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F8FC] text-sm text-[#64748B]">
        {error ?? 'Loading progress...'}
      </div>
    );
  }

  const toggleSubject = (id: string) => {
    setExpandedSubject(expandedSubject === id ? null : id);
  };

  return (
    <div className="min-h-screen bg-[#F5F8FC] py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <ClaySurface className="p-6 mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] flex items-center justify-center text-white text-2xl font-bold shadow-lg shadow-blue-500/20">
              {data.name.charAt(0)}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#0A0F1A]">{data.name}</h1>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[#4A5A7A]">
                <span>Roll No. {data.rollNo}</span>
                <span>•</span>
                <span>{data.className}-{data.section}</span>
                <span>•</span>
                <span>{data.school}</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <div className="text-right">
              <div className="text-3xl font-bold text-[#2563EB]">{data.overallProgress}%</div>
              <div className="text-xs text-[#4A5A7A]">Overall Progress</div>
            </div>
            <div className="text-xs text-[#4A5A7A] border-l border-[#E8EDF5] pl-4">
              Last updated<br />
              <span className="font-medium text-[#0A0F1A]">{data.lastUpdated}</span>
            </div>
          </div>
        </ClaySurface>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
          <ClaySurface className="p-4 text-center" raised>
            <div className="text-2xl font-bold text-[#0A0F1A]">{data.stats.subjects}</div>
            <div className="text-xs text-[#4A5A7A]">Subjects</div>
          </ClaySurface>
          <ClaySurface className="p-4 text-center" raised>
            <div className="text-2xl font-bold text-[#0A0F1A]">{data.stats.modulesCompleted}</div>
            <div className="text-xs text-[#4A5A7A]">Modules</div>
          </ClaySurface>
          <ClaySurface className="p-4 text-center" raised>
            <div className="text-2xl font-bold text-[#0A0F1A]">{data.stats.projectsCompleted}</div>
            <div className="text-xs text-[#4A5A7A]">Projects</div>
          </ClaySurface>
          <ClaySurface className="p-4 text-center" raised>
            <div className="text-2xl font-bold text-[#0A0F1A]">{data.stats.skillsDeveloped}</div>
            <div className="text-xs text-[#4A5A7A]">Skills</div>
          </ClaySurface>
          <ClaySurface className="p-4 text-center" raised>
            <div className="text-2xl font-bold text-[#0A0F1A]">{data.stats.assessmentsTaken}</div>
            <div className="text-xs text-[#4A5A7A]">Assessments</div>
          </ClaySurface>
          <ClaySurface className="p-4 text-center" raised>
            <div className="text-2xl font-bold text-[#0A0F1A]">{data.stats.averageScore}%</div>
            <div className="text-xs text-[#4A5A7A]">Avg Score</div>
          </ClaySurface>
        </div>

        {/* Subject Progress */}
        <ClaySurface className="p-6 mb-6">
          <h2 className="text-xl font-semibold text-[#0A0F1A] mb-4 flex items-center gap-2">
            <BookOpen size={22} className="text-[#2563EB]" />
            Subject Progress
          </h2>
          <div className="space-y-4">
            {data.subjects.map((subject) => (
              <div key={subject.id} className="border-b border-[#E8EDF5] last:border-0 pb-4 last:pb-0">
                <div
                  className="flex items-center gap-3 cursor-pointer group"
                  onClick={() => toggleSubject(subject.id)}
                >
                  <div className="p-2 rounded-lg bg-[#2563EB]/10 text-[#2563EB]">
                    <BookOpen size={20} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-[#0A0F1A]">{subject.name}</span>
                        <span className="text-xs text-[#4A5A7A]">({subject.teacher})</span>
                      </div>
                      <span className="text-sm font-semibold text-[#2563EB]">{subject.progress}%</span>
                    </div>
                    <ProgressBar value={subject.progress} className="mt-1" />
                    <div className="mt-1 text-xs text-[#4A5A7A]">
                      {subject.status === 'completed' && '✓ Completed'}
                      {subject.status === 'in-progress' && '● In Progress'}
                      {subject.status === 'upcoming' && '○ Upcoming'}
                    </div>
                  </div>
                  <ChevronRight
                    size={18}
                    className={`text-[#94A3B8] transition-transform duration-300 ${
                      expandedSubject === subject.id ? 'rotate-90' : ''
                    }`}
                  />
                </div>
                <AnimatePresence>
                  {expandedSubject === subject.id && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.3 }}
                      className="overflow-hidden"
                    >
                      <div className="mt-3 pl-12">
                        <SubjectModules modules={subject.modules} />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </div>
        </ClaySurface>

        {/* Learning Journey */}
        <ClaySurface className="p-6 mb-6">
          <h2 className="text-xl font-semibold text-[#0A0F1A] mb-4 flex items-center gap-2">
            <Compass size={22} className="text-[#2563EB]" />
            Learning Journey
          </h2>
          <div className="relative pl-6 border-l-2 border-[#2563EB] ml-4 space-y-6">
            {data.learningPath.map((item, idx) => (
              <div key={idx} className="relative flex items-start gap-4">
                <div className={`absolute -left-[1.35rem] w-4 h-4 rounded-full border-2 ${
                  item.status === 'completed' ? 'bg-green-500 border-green-500' :
                  item.status === 'current' ? 'bg-[#2563EB] border-[#2563EB] shadow-[0_0_0_4px_rgba(37,99,235,0.2)]' :
                  'bg-white border-[#94A3B8]'
                }`} />
                <div>
                  <div className={`text-sm font-medium ${
                    item.status === 'completed' ? 'text-[#0A0F1A]' :
                    item.status === 'current' ? 'text-[#2563EB]' :
                    'text-[#94A3B8]'
                  }`}>
                    {item.label}
                  </div>
                  <div className="text-xs text-[#4A5A7A] mt-0.5">
                    {item.status === 'completed' ? '✓ Completed' :
                     item.status === 'current' ? '● In Progress' :
                     '○ Upcoming'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </ClaySurface>

        {/* Skills */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <ClaySurface className="p-6">
            <h3 className="text-sm font-semibold text-[#0A0F1A] mb-3 flex items-center gap-2">
              <Code size={18} className="text-[#2563EB]" />
              Technical Skills
            </h3>
            <div className="space-y-3">
              {data.skills.filter(s => s.category === 'technical').map((skill) => (
                <div key={skill.id}>
                  <div className="flex justify-between text-sm">
                    <span className="text-[#0A0F1A]">{skill.name}</span>
                    <span className="text-[#4A5A7A]">{skill.progress}%</span>
                  </div>
                  <ProgressBar value={skill.progress} className="mt-1" />
                  <div className="text-xs text-[#4A5A7A] mt-0.5 capitalize">{skill.level}</div>
                </div>
              ))}
            </div>
          </ClaySurface>
          <ClaySurface className="p-6">
            <h3 className="text-sm font-semibold text-[#0A0F1A] mb-3 flex items-center gap-2">
              <Users size={18} className="text-[#2563EB]" />
              Core Skills
            </h3>
            <div className="space-y-3">
              {data.skills.filter(s => s.category === 'core').map((skill) => (
                <div key={skill.id}>
                  <div className="flex justify-between text-sm">
                    <span className="text-[#0A0F1A]">{skill.name}</span>
                    <span className="text-[#4A5A7A]">{skill.progress}%</span>
                  </div>
                  <ProgressBar value={skill.progress} className="mt-1" />
                  <div className="text-xs text-[#4A5A7A] mt-0.5 capitalize">{skill.level}</div>
                </div>
              ))}
            </div>
          </ClaySurface>
        </div>

        {/* Projects */}
        <ClaySurface className="p-6 mb-6">
          <h2 className="text-xl font-semibold text-[#0A0F1A] mb-4 flex items-center gap-2">
            <Briefcase size={22} className="text-[#2563EB]" />
            Projects
          </h2>
          <div className="space-y-4">
            {data.projects.map((project) => (
              <div key={project.id} className="border-b border-[#E8EDF5] last:border-0 pb-3 last:pb-0">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-medium text-[#0A0F1A]">{project.name}</div>
                    <div className="text-xs text-[#4A5A7A] flex flex-wrap gap-2 mt-0.5">
                      {project.skills.map((skill) => (
                        <span key={skill} className="px-2 py-0.5 bg-[#E8EDF5] rounded-full">{skill}</span>
                      ))}
                      {project.dueDate && <span className="text-[#94A3B8]">Due: {project.dueDate}</span>}
                    </div>
                    {project.description && <p className="text-sm text-[#4A5A7A] mt-1">{project.description}</p>}
                  </div>
                  <div className="text-right">
                    <div className={`text-sm font-semibold ${
                      project.status === 'completed' ? 'text-green-500' :
                      project.status === 'in-progress' ? 'text-[#2563EB]' :
                      'text-[#94A3B8]'
                    }`}>
                      {project.progress}%
                    </div>
                    <div className="text-xs text-[#4A5A7A] capitalize">{project.status.replace('-', ' ')}</div>
                  </div>
                </div>
                <ProgressBar value={project.progress} className="mt-2" />
              </div>
            ))}
          </div>
        </ClaySurface>

        {/* Assessments & Feedback */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <ClaySurface className="p-6">
            <h2 className="text-xl font-semibold text-[#0A0F1A] mb-4 flex items-center gap-2">
              <FileText size={22} className="text-[#2563EB]" />
              Assessments
            </h2>
            <div className="space-y-3">
              {data.assessments.map((assessment) => (
                <div key={assessment.id} className="border-b border-[#E8EDF5] last:border-0 pb-2 last:pb-0">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-sm font-medium text-[#0A0F1A]">{assessment.name}</div>
                      <div className="text-xs text-[#4A5A7A]">{assessment.date} • {assessment.subject}</div>
                    </div>
                    <div className="text-lg font-bold text-[#2563EB]">{assessment.score}%</div>
                  </div>
                  {assessment.feedback && <div className="text-xs text-[#4A5A7A] mt-1 italic">{assessment.feedback}</div>}
                </div>
              ))}
            </div>
          </ClaySurface>
          <ClaySurface className="p-6">
            <h2 className="text-xl font-semibold text-[#0A0F1A] mb-4 flex items-center gap-2">
              <MessageSquare size={22} className="text-[#2563EB]" />
              Skilvyn Feedback
            </h2>
            <div className="bg-[#F5F8FC] rounded-xl p-4 mb-4">
              <p className="text-sm text-[#0A0F1A] leading-relaxed">{data.feedback.text}</p>
              <div className="text-xs text-[#4A5A7A] mt-2">— {data.feedback.from}, {data.feedback.date}</div>
            </div>
            <div>
              <h4 className="text-sm font-medium text-[#0A0F1A] mb-2">Current Focus</h4>
              <ul className="space-y-1.5">
                {data.feedback.focusAreas.map((area, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-sm text-[#4A5A7A]">
                    <span className="text-[#2563EB] mt-0.5">•</span>
                    <span>{area}</span>
                  </li>
                ))}
              </ul>
            </div>
          </ClaySurface>
        </div>

        {/* Achievements */}
        <ClaySurface className="p-6 mb-6">
          <h2 className="text-xl font-semibold text-[#0A0F1A] mb-4 flex items-center gap-2">
            <Trophy size={22} className="text-yellow-500" />
            Achievements
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {data.achievements.map((ach) => (
              <div key={ach.id} className="bg-[#F5F8FC] rounded-xl p-4 flex items-start gap-3">
                <div className="p-2 rounded-full bg-yellow-100 text-yellow-600">
                  <Trophy size={18} />
                </div>
                <div>
                  <div className="font-medium text-[#0A0F1A] text-sm">{ach.title}</div>
                  <div className="text-xs text-[#4A5A7A] mt-0.5">{ach.description}</div>
                  <div className="text-xs text-[#94A3B8] mt-1">Earned: {ach.earnedAt}</div>
                </div>
              </div>
            ))}
          </div>
        </ClaySurface>

        {/* Recent Activity */}
        <ClaySurface className="p-6 mb-6">
          <h2 className="text-xl font-semibold text-[#0A0F1A] mb-4 flex items-center gap-2">
            <Activity size={22} className="text-[#2563EB]" />
            Recent Activity
          </h2>
          <div className="relative pl-4 border-l-2 border-[#E8EDF5] space-y-4">
            {data.activities.map((activity) => (
              <div key={activity.id} className="flex items-start gap-3">
                <div className="w-2 h-2 rounded-full bg-[#2563EB] mt-1.5" />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <ActivityIcon type={activity.type} />
                    <span className="text-sm text-[#0A0F1A]">{activity.description}</span>
                  </div>
                  <div className="text-xs text-[#4A5A7A]">{activity.date}</div>
                </div>
              </div>
            ))}
          </div>
        </ClaySurface>

        {/* Footer Action */}
        <ClaySurface className="p-6 text-center">
          <button className="px-6 py-3 bg-[#2563EB] text-white rounded-xl font-medium hover:bg-[#1D4ED8] transition shadow-[0_4px_14px_rgba(37,99,235,0.3)]">
            View Full Progress Report
          </button>
        </ClaySurface>
      </div>
    </div>
  );
};

export default StudentProgressPage;
