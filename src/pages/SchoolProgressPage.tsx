import React, { useState, useEffect } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import {
  School, Users, BookOpen, Award, Target, BarChart2,
  TrendingUp, Briefcase, CheckCircle, Calendar, Clock,
  Activity, PieChart, UserCheck, UserX, Star, Crown, Sparkles,
  Filter, Search, ChevronDown, ChevronRight, Download, FileText,
  AlertCircle, User, Percent, Medal, Zap, Brain, Cpu, Wifi, Shield, Code,
  Layers, MessageSquare, Share2
} from 'lucide-react';
import { useSchoolAsync } from '../hooks/useAsyncData';
import { fetchSchoolProgressBundle } from '../services/schoolService';
import { useAuth } from '../contexts/AuthContext';

// ============================================================
// REUSABLE COMPONENTS
// ============================================================
// ============================================================
// REUSABLE COMPONENTS
// ============================================================

// 3D Tilt Card
const TiltCard: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => {
  const ref = React.useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    const width = rect.width;
    const height = rect.height;
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    const rotateY = ((mouseX / width) - 0.5) * 8;
    const rotateX = ((mouseY / height) - 0.5) * -8;
    x.set(rotateX);
    y.set(rotateY);
  };
  const handleMouseLeave = () => { x.set(0); y.set(0); };
  return (
    <motion.div
      ref={ref}
      style={{
        rotateX: useSpring(x, { stiffness: 300, damping: 20 }),
        rotateY: useSpring(y, { stiffness: 300, damping: 20 }),
        transformStyle: 'preserve-3d',
      }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`relative transition-shadow duration-300 ${className}`}
    >
      {children}
    </motion.div>
  );
};

// Animated Counter
const AnimatedCounter: React.FC<{ value: number; duration?: number; suffix?: string }> = ({ value, duration = 1.2, suffix = '' }) => {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let start = 0;
    const step = value / (duration * 60);
    const timer = setInterval(() => {
      start += step;
      if (start >= value) { setCount(value); clearInterval(timer); }
      else setCount(Math.floor(start));
    }, 16);
    return () => clearInterval(timer);
  }, [value, duration]);
  return <span>{count}{suffix}</span>;
};

// Progress Bar
const ProgressBar: React.FC<{ value: number; max?: number; className?: string; color?: string; height?: string }> = ({
  value,
  max = 100,
  className = '',
  color = 'bg-[#2563EB]',
  height = 'h-1.5',
}) => {
  const percent = Math.min((value / max) * 100, 100);
  return (
    <div className={`w-full ${height} bg-[#E8EDF5] rounded-full overflow-hidden ${className}`}>
      <div
        className={`h-full ${color} rounded-full transition-all duration-1000 ease-out`}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
};

// Status Badge
const StatusBadge: React.FC<{ status: 'on-track' | 'excellent' | 'needs-attention' }> = ({ status }) => {
  const config = {
    'on-track': { bg: 'bg-blue-50', text: 'text-blue-700', label: 'On Track' },
    'excellent': { bg: 'bg-green-50', text: 'text-green-700', label: 'Excellent' },
    'needs-attention': { bg: 'bg-amber-50', text: 'text-amber-700', label: 'Needs Attention' },
  };
  const { bg, text, label } = config[status];
  return <span className={`text-xs px-2 py-0.5 rounded-full ${bg} ${text} font-medium`}>{label}</span>;
};

// Activity Icon
const ActivityIcon: React.FC<{ type: string }> = ({ type }) => {
  const icons: Record<string, React.ReactNode> = {
    enrollment: <User size={14} className="text-blue-500" />,
    project: <Briefcase size={14} className="text-purple-500" />,
    assessment: <FileText size={14} className="text-green-500" />,
    feedback: <MessageSquare size={14} className="text-amber-500" />,
    achievement: <Award size={14} className="text-yellow-500" />,
  };
  return icons[type] ?? <Activity size={14} className="text-[#64748B]" />;
};

// ============================================================
// MAIN COMPONENT
// ============================================================

const SchoolProgressPage: React.FC = () => {
  const { schoolContext } = useAuth();
  const { data: bundle, loading, error } = useSchoolAsync(fetchSchoolProgressBundle);
  const [selectedClass, setSelectedClass] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedStudent, setExpandedStudent] = useState<string | null>(null);
  const [hoveredClass, setHoveredClass] = useState<string | null>(null);

  const mockStudents = bundle?.students ?? [];
  const mockClasses = bundle?.classes ?? [];
  const schoolStats = bundle?.stats ?? {
    totalStudents: 0,
    averageProgress: 0,
    projectsCompleted: 0,
    studentsOnTrack: 0,
    activeClasses: 0,
    subjectsOffered: 0,
    totalTeachers: 0,
    completionRate: 0,
  };
  const mockActivities = bundle?.activities ?? [];
  const mockAchievements = (bundle?.achievements ?? []).map((ach) => ({
    ...ach,
    icon: <Briefcase size={24} />,
  }));

  const mockSkillHeatmap = React.useMemo(() => {
    if (mockClasses.length === 0) return [];
    const subjectNames = mockClasses[0]?.subjects.map((s) => s.name) ?? [];
    return subjectNames.map((skill) => ({
      skill,
      classes: mockClasses.map((cls) => ({
        className: cls.name,
        value: cls.subjects.find((s) => s.name === skill)?.avgProgress ?? cls.avgProgress,
      })),
    }));
  }, [mockClasses]);

  const filteredStudents = React.useMemo(() => {
    let result = mockStudents;
    if (selectedClass !== 'all') {
      result = result.filter(s => s.class === selectedClass);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(s => s.name.toLowerCase().includes(q) || s.rollNo.includes(q));
    }
    return result;
  }, [mockStudents, selectedClass, searchQuery]);

  const classOptions = React.useMemo(() => {
    const classes = new Set(mockStudents.map(s => s.class));
    return ['all', ...Array.from(classes)];
  }, [mockStudents]);

  const needsAttention = mockStudents.filter(s => s.status === 'needs-attention');

  if (loading || !bundle) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F7FB] text-sm text-[#64748B]">
        {error ?? 'Loading school progress...'}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F7FB] py-6 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Subtle Background glow */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-20 right-20 w-72 h-72 bg-[#2563EB]/5 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-20 left-20 w-80 h-80 bg-[#2563EB]/5 rounded-full blur-3xl animate-pulse delay-700" />
      </div>

      <div className="max-w-7xl mx-auto relative z-10">
        {/* ========== HEADER ========== */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="bg-white rounded-2xl shadow-[0_4px_20px_rgba(0,0,0,0.04)] p-6 mb-6 border border-[#E2E8F0]"
        >
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#2563EB]/10 flex items-center justify-center text-[#2563EB]">
                <School size={28} />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-[#0F172A]">{schoolContext?.school.name ?? 'School'}</h1>
                <div className="text-sm text-[#64748B]">Academic Year {schoolContext?.school.academic_year ?? '—'} • Skilvyn Learning Overview</div>
              </div>
            </div>
            <div className="flex items-center gap-6">
              <div className="text-right">
                <div className="text-2xl font-bold text-[#2563EB]">{schoolStats.averageProgress}%</div>
                <div className="text-xs text-[#64748B]">School-wide Progress</div>
              </div>
              <div className="text-right border-l border-[#E2E8F0] pl-4">
                <div className="text-xl font-bold text-[#0F172A]">{schoolStats.totalStudents}</div>
                <div className="text-xs text-[#64748B]">Total Students</div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* ========== STATS GRID ========== */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
          {[
            { label: 'Students', value: schoolStats.totalStudents, icon: <Users size={18} /> },
            { label: 'Avg Progress', value: schoolStats.averageProgress, icon: <TrendingUp size={18} />, suffix: '%' },
            { label: 'Projects', value: schoolStats.projectsCompleted, icon: <Briefcase size={18} /> },
            { label: 'On Track', value: schoolStats.studentsOnTrack, icon: <UserCheck size={18} /> },
            { label: 'Classes', value: schoolStats.activeClasses, icon: <BookOpen size={18} /> },
            { label: 'Teachers', value: schoolStats.totalTeachers, icon: <Users size={18} /> },
          ].map((stat, idx) => (
            <TiltCard key={idx} className="bg-white rounded-xl p-4 text-center border border-[#E2E8F0] shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:shadow-[0_8px_30px_rgba(0,0,0,0.06)] transition-shadow">
              <div className="text-[#2563EB] mb-1">{stat.icon}</div>
              <div className="text-xl font-bold text-[#0F172A]">
                <AnimatedCounter value={stat.value} suffix={stat.suffix || ''} />
              </div>
              <div className="text-xs text-[#64748B]">{stat.label}</div>
            </TiltCard>
          ))}
        </div>

        {/* ========== FILTER BAR ========== */}
        <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-[0_2px_8px_rgba(0,0,0,0.04)] p-4 mb-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Filter size={18} className="text-[#64748B]" />
              <span className="text-sm text-[#64748B]">Class:</span>
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="bg-[#F1F5F9] border border-[#E2E8F0] rounded-lg px-3 py-1.5 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-transparent transition"
              >
                {classOptions.map(cls => (
                  <option key={cls} value={cls}>{cls === 'all' ? 'All Classes' : cls}</option>
                ))}
              </select>
            </div>
            <div className="relative flex-1 w-full sm:w-auto">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B]" />
              <input
                type="text"
                placeholder="Search students by name or roll number..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-[#F1F5F9] border border-[#E2E8F0] rounded-lg text-sm text-[#0F172A] placeholder-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-transparent transition"
              />
            </div>
            <div className="text-xs text-[#64748B] whitespace-nowrap">
              {filteredStudents.length} students found
            </div>
          </div>
        </div>

        {/* ========== CLASS PROGRESS ========== */}
        <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-[0_2px_8px_rgba(0,0,0,0.04)] p-6 mb-6">
          <h2 className="text-lg font-semibold text-[#0F172A] mb-4 flex items-center gap-2">
            <BarChart2 size={20} className="text-[#2563EB]" />
            Class Progress Overview
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {mockClasses.map((cls) => (
              <div
                key={cls.id}
                className="bg-[#F8FAFC] rounded-lg p-4 border border-[#E2E8F0] hover:border-[#2563EB]/30 transition-all cursor-pointer"
                onMouseEnter={() => setHoveredClass(cls.id)}
                onMouseLeave={() => setHoveredClass(null)}
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium text-[#0F172A]">{cls.name}</span>
                  <span className="text-sm font-bold text-[#2563EB]">{cls.avgProgress}%</span>
                </div>
                <ProgressBar value={cls.avgProgress} className="mt-1" />
                <div className="flex items-center justify-between mt-1 text-xs text-[#64748B]">
                  <span>{cls.studentCount} students</span>
                  <span>{cls.subjects.length} subjects</span>
                </div>
                {hoveredClass === cls.id && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mt-3 pt-2 border-t border-[#E2E8F0] space-y-0.5"
                  >
                    {cls.subjects.slice(0, 3).map((sub, idx) => (
                      <div key={idx} className="flex justify-between text-xs">
                        <span className="text-[#64748B]">{sub.name}</span>
                        <span className="text-[#2563EB] font-medium">{sub.avgProgress}%</span>
                      </div>
                    ))}
                    {cls.subjects.length > 3 && <span className="text-xs text-[#94A3B8]">+{cls.subjects.length - 3} more</span>}
                  </motion.div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* ========== STUDENT TABLE ========== */}
        <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-[0_2px_8px_rgba(0,0,0,0.04)] p-6 mb-6 overflow-x-auto">
          <h2 className="text-lg font-semibold text-[#0F172A] mb-4 flex items-center gap-2">
            <Users size={20} className="text-[#2563EB]" />
            Student Overview
          </h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-left text-[#64748B]">
                <th className="pb-2 font-medium">Roll No.</th>
                <th className="pb-2 font-medium">Student</th>
                <th className="pb-2 font-medium">Class</th>
                <th className="pb-2 font-medium">Progress</th>
                <th className="pb-2 font-medium">Projects</th>
                <th className="pb-2 font-medium">Status</th>
                <th className="pb-2 font-medium">Last Active</th>
                <th className="pb-2 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {filteredStudents.map((student) => (
                <React.Fragment key={student.id}>
                  <tr className="border-b border-[#E2E8F0] hover:bg-[#F8FAFC] transition">
                    <td className="py-3 text-[#0F172A] font-medium">{student.rollNo}</td>
                    <td className="py-3 font-medium text-[#0F172A]">{student.name}</td>
                    <td className="py-3 text-[#64748B]">{student.class}-{student.section}</td>
                    <td className="py-3">
                      <div className="flex items-center gap-2">
                        <ProgressBar value={student.progress} className="w-20" height="h-1" />
                        <span className="text-xs font-semibold text-[#2563EB]">{student.progress}%</span>
                      </div>
                    </td>
                    <td className="py-3 text-[#64748B]">{student.projects}</td>
                    <td className="py-3"><StatusBadge status={student.status} /></td>
                    <td className="py-3 text-[#64748B] text-xs">{student.lastActive}</td>
                    <td className="py-3">
                      <button
                        onClick={() => setExpandedStudent(expandedStudent === student.id ? null : student.id)}
                        className="text-[#64748B] hover:text-[#2563EB] transition"
                      >
                        <ChevronRight size={18} className={`transition-transform ${expandedStudent === student.id ? 'rotate-90' : ''}`} />
                      </button>
                    </td>
                  </tr>
                  {expandedStudent === student.id && (
                    <tr>
                      <td colSpan={8} className="py-3">
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.3 }}
                          className="bg-[#F8FAFC] rounded-lg p-4 overflow-hidden"
                        >
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                              <div className="text-xs text-[#64748B]">Subjects Progress</div>
                              <div className="mt-2 space-y-1">
                                {mockClasses.find(c => c.name === `${student.class}-${student.section}`)?.subjects.slice(0, 3).map((sub, idx) => (
                                  <div key={idx} className="flex items-center justify-between text-sm">
                                    <span className="text-[#0F172A]">{sub.name}</span>
                                    <span className="font-semibold text-[#2563EB]">{sub.avgProgress}%</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                            <div>
                              <div className="text-xs text-[#64748B]">Projects</div>
                              <div className="mt-2 text-sm text-[#0F172A]">Completed: {student.projects}</div>
                              <div className="text-xs text-[#64748B]">Status: <StatusBadge status={student.status} /></div>
                            </div>
                            <div>
                              <div className="text-xs text-[#64748B]">Recent Activity</div>
                              <div className="mt-2 text-sm text-[#64748B]">Last active: {student.lastActive}</div>
                            </div>
                          </div>
                        </motion.div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
          {filteredStudents.length === 0 && (
            <div className="text-center py-6 text-[#64748B]">No students match the current filters.</div>
          )}
        </div>

        {/* ========== SKILL HEATMAP ========== */}
        <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-[0_2px_8px_rgba(0,0,0,0.04)] p-6 mb-6 overflow-x-auto">
          <h2 className="text-lg font-semibold text-[#0F172A] mb-4 flex items-center gap-2">
            <PieChart size={20} className="text-[#2563EB]" />
            Skill Development Heatmap
          </h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0]">
                <th className="pb-2 text-left font-medium text-[#64748B]">Skill</th>
                {mockClasses.map(cls => (
                  <th key={cls.id} className="pb-2 text-center font-medium text-[#64748B]">{cls.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {mockSkillHeatmap.map((item) => (
                <tr key={item.skill} className="border-b border-[#E2E8F0] last:border-0 hover:bg-[#F8FAFC] transition">
                  <td className="py-2 font-medium text-[#0F172A]">{item.skill}</td>
                  {item.classes.map((cls) => (
                    <td key={cls.className} className="py-2 text-center">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${
                        cls.value >= 70 ? 'bg-green-100 text-green-700' :
                        cls.value >= 50 ? 'bg-yellow-100 text-yellow-700' :
                        'bg-red-100 text-red-700'
                      }`}>
                        {cls.value}%
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* ========== PROJECT ANALYTICS ========== */}
        <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-[0_2px_8px_rgba(0,0,0,0.04)] p-6 mb-6">
          <h2 className="text-lg font-semibold text-[#0F172A] mb-4 flex items-center gap-2">
            <Briefcase size={20} className="text-[#2563EB]" />
            Project Analytics
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
            <div className="bg-[#F8FAFC] rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-[#0F172A]">420</div>
              <div className="text-xs text-[#64748B]">Assigned</div>
            </div>
            <div className="bg-[#F8FAFC] rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-green-600">318</div>
              <div className="text-xs text-[#64748B]">Completed</div>
            </div>
            <div className="bg-[#F8FAFC] rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-[#2563EB]">76</div>
              <div className="text-xs text-[#64748B]">In Progress</div>
            </div>
          </div>
          <div className="bg-[#F8FAFC] rounded-lg p-4">
            <div className="flex items-center justify-between text-sm mb-1">
              <span className="text-[#64748B]">Completion Rate</span>
              <span className="text-[#0F172A] font-medium">{schoolStats.completionRate}%</span>
            </div>
            <ProgressBar value={schoolStats.completionRate} height="h-2" className="mb-1" />
            <div className="text-xs text-[#64748B]">Project completion trend: Upward</div>
          </div>
        </div>

        {/* ========== STUDENTS NEEDING ATTENTION ========== */}
        <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-[0_2px_8px_rgba(0,0,0,0.04)] p-6 mb-6">
          <h2 className="text-lg font-semibold text-[#0F172A] mb-4 flex items-center gap-2">
            <AlertCircle size={20} className="text-amber-500" />
            Students Requiring Attention
          </h2>
          {needsAttention.length === 0 ? (
            <div className="text-center py-6 text-[#64748B]">All students are on track! 🎉</div>
          ) : (
            <div className="space-y-3">
              {needsAttention.map((student) => (
                <div key={student.id} className="flex items-center justify-between border-b border-[#E2E8F0] last:border-0 pb-2 last:pb-0">
                  <div>
                    <div className="font-medium text-[#0F172A]">{student.name}</div>
                    <div className="text-xs text-[#64748B]">{student.class}-{student.section} • Roll No. {student.rollNo}</div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-sm text-[#64748B]">Progress: {student.progress}%</span>
                    <StatusBadge status={student.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ========== ACHIEVEMENTS ========== */}
        <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-[0_2px_8px_rgba(0,0,0,0.04)] p-6 mb-6">
          <h2 className="text-lg font-semibold text-[#0F172A] mb-4 flex items-center gap-2">
            <Crown size={20} className="text-yellow-500" />
            This Year at a Glance
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {mockAchievements.map((ach) => (
              <div key={ach.id} className="bg-[#F8FAFC] rounded-lg p-4 text-center">
                <div className="text-[#2563EB] flex justify-center mb-2">{ach.icon}</div>
                <div className="text-xl font-bold text-[#0F172A]">{ach.count}{ach.suffix || ''}</div>
                <div className="text-sm font-medium text-[#0F172A]">{ach.title}</div>
                <div className="text-xs text-[#64748B]">{ach.description}</div>
              </div>
            ))}
          </div>
        </div>

        {/* ========== RECENT ACTIVITY ========== */}
        <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-[0_2px_8px_rgba(0,0,0,0.04)] p-6 mb-6">
          <h2 className="text-lg font-semibold text-[#0F172A] mb-4 flex items-center gap-2">
            <Activity size={20} className="text-[#2563EB]" />
            Recent Activity
          </h2>
          <div className="space-y-3">
            {mockActivities.map((act) => (
              <div key={act.id} className="flex items-center gap-3 border-b border-[#E2E8F0] last:border-0 pb-2 last:pb-0">
                <div className="w-8 h-8 rounded-full bg-[#F8FAFC] flex items-center justify-center">
                  <ActivityIcon type={act.type} />
                </div>
                <div className="flex-1">
                  <div className="text-sm text-[#0F172A]">{act.title}</div>
                  <div className="text-xs text-[#64748B]">{act.date}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ========== ACTION BUTTONS ========== */}
        <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-[0_2px_8px_rgba(0,0,0,0.04)] p-6 text-center">
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              className="px-6 py-2.5 bg-[#2563EB] text-white rounded-lg font-medium hover:bg-[#1D4ED8] transition shadow-[0_4px_12px_rgba(37,99,235,0.25)] flex items-center gap-2"
            >
              <FileText size={18} />
              View School Progress Report
            </button>
            <button
              className="px-6 py-2.5 bg-[#F1F5F9] text-[#0F172A] rounded-lg font-medium hover:bg-[#E2E8F0] transition flex items-center gap-2 border border-[#E2E8F0]"
            >
              <Download size={18} />
              Download Report
            </button>
            <button
              className="px-6 py-2.5 bg-white text-[#0F172A] rounded-lg font-medium hover:bg-[#F8FAFC] transition flex items-center gap-2 border border-[#E2E8F0]"
            >
              <Share2 size={18} />
              Share Dashboard
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SchoolProgressPage;
