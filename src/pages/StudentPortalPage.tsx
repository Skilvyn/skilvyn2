import React, { useState, useEffect } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  User, BookOpen, Award, Target, ArrowRight, Calendar, Clock,
  CheckCircle, TrendingUp, BarChart2, Zap, Sparkles, Star,
  Brain, Cpu, Wifi, Shield, Code, Briefcase, MessageSquare, Activity
} from 'lucide-react';
import { useStudentAsync } from '../hooks/useAsyncData';
import { fetchStudentDashboard } from '../services/studentService';
import { initials } from '../lib/formatters';

// 3D Tilt Card component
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
    const rotateY = ((mouseX / width) - 0.5) * 12;
    const rotateX = ((mouseY / height) - 0.5) * -12;
    x.set(rotateX);
    y.set(rotateY);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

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

// Animated counter
const AnimatedCounter: React.FC<{ value: number; duration?: number }> = ({ value, duration = 1.5 }) => {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let start = 0;
    const step = value / (duration * 60);
    const timer = setInterval(() => {
      start += step;
      if (start >= value) {
        setCount(value);
        clearInterval(timer);
      } else {
        setCount(Math.floor(start));
      }
    }, 16);
    return () => clearInterval(timer);
  }, [value, duration]);
  return <span>{count}</span>;
};

const StudentPortalPage: React.FC = () => {
  const [hovered, setHovered] = useState<string | null>(null);
  const { data: studentData, loading, error } = useStudentAsync(fetchStudentDashboard);

  if (loading || !studentData) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F8FC] text-sm text-[#64748B]">
        {error ?? 'Loading dashboard...'}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F8FC] py-8 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Subtle particle background */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-20 left-10 w-64 h-64 bg-[#2563EB]/5 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-[#2563EB]/5 rounded-full blur-3xl animate-pulse delay-1000" />
      </div>

      <div className="max-w-7xl mx-auto relative z-10">
        {/* Header with 3D avatar */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-[0_8px_40px_rgba(0,0,0,0.06)] shadow-[inset_0_2px_4px_rgba(255,255,255,0.8)] p-6 mb-6 border border-white/50"
        >
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-5">
              <motion.div
                className="relative w-20 h-20 rounded-full bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] flex items-center justify-center text-white text-3xl font-bold shadow-lg shadow-blue-500/30"
                whileHover={{ scale: 1.05, rotate: 2 }}
                whileTap={{ scale: 0.95 }}
              >
                {initials(studentData.name)}
                <div className="absolute -inset-0.5 rounded-full bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] opacity-20 blur-sm animate-pulse" />
              </motion.div>
              <div>
                <h1 className="text-2xl font-bold text-[#0A0F1A]">{studentData.name}</h1>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#4A5A7A]">
                  <span>Roll No. {studentData.rollNo}</span>
                  <span className="w-1 h-1 rounded-full bg-[#4A5A7A]" />
                  <span>{studentData.class}-{studentData.section}</span>
                  <span className="w-1 h-1 rounded-full bg-[#4A5A7A]" />
                  <span>{studentData.school}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-6">
              <div className="text-right">
                <div className="text-3xl font-bold text-[#2563EB]">{studentData.overallProgress}%</div>
                <div className="text-xs text-[#4A5A7A]">Overall Progress</div>
              </div>
              <Link
                to="/student-progress"   // ✅ corrected route
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#2563EB] text-white rounded-xl font-medium hover:bg-[#1D4ED8] transition shadow-[0_4px_14px_rgba(37,99,235,0.3)] hover:shadow-[0_6px_20px_rgba(37,99,235,0.4)] transform hover:-translate-y-0.5 active:translate-y-0"
              >
                View Full Progress <ArrowRight size={18} />
              </Link>
            </div>
          </div>
        </motion.div>

        {/* Stats Grid with 3D tilt */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
          {[
            { label: 'Subjects', value: studentData.stats.subjects, icon: <BookOpen size={20} /> },
            { label: 'Modules', value: studentData.stats.modulesCompleted, icon: <CheckCircle size={20} /> },
            { label: 'Projects', value: studentData.stats.projectsCompleted, icon: <Briefcase size={20} /> },
            { label: 'Skills', value: studentData.stats.skillsDeveloped, icon: <Target size={20} /> },
            { label: 'Assessments', value: studentData.stats.assessmentsTaken, icon: <BarChart2 size={20} /> },
            { label: 'Avg Score', value: studentData.stats.averageScore, icon: <TrendingUp size={20} />, suffix: '%' },
          ].map((stat, idx) => (
            <TiltCard key={idx} className="bg-white/80 backdrop-blur-sm rounded-2xl p-4 text-center border border-white/50 shadow-[0_4px_20px_rgba(0,0,0,0.04)] hover:shadow-[0_8px_30px_rgba(0,0,0,0.08)] transition-shadow">
              <div className="text-[#2563EB] mb-1">{stat.icon}</div>
              <div className="text-2xl font-bold text-[#0A0F1A]">
                <AnimatedCounter value={stat.value} />{stat.suffix || ''}
              </div>
              <div className="text-xs text-[#4A5A7A]">{stat.label}</div>
            </TiltCard>
          ))}
        </div>

        {/* Two column: Recent Activity + Upcoming */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Activity */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-[0_8px_30px_rgba(0,0,0,0.06)] p-6 border border-white/50"
          >
            <h3 className="font-semibold text-[#0A0F1A] flex items-center gap-2 mb-4">
              <Activity size={20} className="text-[#2563EB]" />
              Recent Activity
            </h3>
            <div className="space-y-4">
              {studentData.recentActivities.map((act, idx) => (
                <motion.div
                  key={act.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: idx * 0.1 }}
                  className="flex items-center justify-between border-b border-[#E8EDF5] last:border-0 pb-3 last:pb-0"
                >
                  <div>
                    <div className="text-sm text-[#0A0F1A]">{act.title}</div>
                    <div className="text-xs text-[#4A5A7A]">{act.date}</div>
                  </div>
                  {act.score && <span className="text-sm font-semibold text-[#2563EB]">{act.score}</span>}
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* Upcoming Tasks */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-[0_8px_30px_rgba(0,0,0,0.06)] p-6 border border-white/50"
          >
            <h3 className="font-semibold text-[#0A0F1A] flex items-center gap-2 mb-4">
              <Target size={20} className="text-[#2563EB]" />
              Upcoming Tasks
            </h3>
            <div className="space-y-3">
              {studentData.upcomingTasks.map((task, idx) => (
                <motion.div
                  key={task.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: idx * 0.1 }}
                  className="flex items-center justify-between bg-[#F5F8FC] rounded-xl px-3 py-2"
                >
                  <span className="text-sm text-[#0A0F1A]">{task.title}</span>
                  <span className="text-xs text-[#4A5A7A]">Due {task.due}</span>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default StudentPortalPage;