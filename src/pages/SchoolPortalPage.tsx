import React, { useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  School, Users, BookOpen, Award, Target, ArrowRight, BarChart2,
  TrendingUp, Briefcase, CheckCircle, Calendar, Clock, Activity,
  PieChart, UserCheck, UserX, Star, Crown, Sparkles
} from 'lucide-react';
import { useSchoolAsync } from '../hooks/useAsyncData';
import { fetchSchoolDashboard } from '../services/schoolService';

// 3D Tilt Card (same as before, reuse or define inside)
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
  const handleMouseLeave = () => { x.set(0); y.set(0); };
  return (
    <motion.div
      ref={ref}
      style={{ rotateX: useSpring(x, { stiffness: 300, damping: 20 }), rotateY: useSpring(y, { stiffness: 300, damping: 20 }), transformStyle: 'preserve-3d' }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`relative transition-shadow duration-300 ${className}`}
    >
      {children}
    </motion.div>
  );
};

const AnimatedCounter: React.FC<{ value: number; duration?: number }> = ({ value, duration = 1.5 }) => {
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
  return <span>{count}</span>;
};

const SchoolPortalPage: React.FC = () => {
  const { data: schoolData, loading, error } = useSchoolAsync(fetchSchoolDashboard);

  if (loading || !schoolData) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F8FC] text-sm text-[#64748B]">
        {error ?? 'Loading dashboard...'}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F8FC] py-8 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-20 right-20 w-72 h-72 bg-[#2563EB]/5 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-20 left-20 w-80 h-80 bg-[#2563EB]/5 rounded-full blur-3xl animate-pulse delay-700" />
      </div>

      <div className="max-w-7xl mx-auto relative z-10">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-[0_8px_40px_rgba(0,0,0,0.06)] p-6 mb-6 border border-white/50"
        >
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-5">
              <motion.div
                className="w-20 h-20 rounded-full bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] flex items-center justify-center text-white shadow-lg shadow-blue-500/30"
                whileHover={{ scale: 1.05, rotate: 2 }}
                whileTap={{ scale: 0.95 }}
              >
                <School size={40} />
              </motion.div>
              <div>
                <h1 className="text-2xl font-bold text-[#0A0F1A]">{schoolData.name}</h1>
                <div className="text-sm text-[#4A5A7A]">School Administrator • Academic Year {schoolData.academicYear}</div>
              </div>
            </div>
            <Link
              to="/school-progress"
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#2563EB] text-white rounded-xl font-medium hover:bg-[#1D4ED8] transition shadow-[0_4px_14px_rgba(37,99,235,0.3)]"
            >
              View School Progress <ArrowRight size={18} />
            </Link>
          </div>
        </motion.div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
          {[
            { label: 'Students', value: schoolData.stats.totalStudents, icon: <Users size={20} /> },
            { label: 'Avg Progress', value: schoolData.stats.averageProgress, icon: <TrendingUp size={20} />, suffix: '%' },
            { label: 'Projects', value: schoolData.stats.projectsCompleted, icon: <Briefcase size={20} /> },
            { label: 'On Track', value: schoolData.stats.studentsOnTrack, icon: <UserCheck size={20} /> },
            { label: 'Classes', value: schoolData.stats.activeClasses, icon: <BookOpen size={20} /> },
            { label: 'Subjects', value: schoolData.stats.subjectsOffered, icon: <PieChart size={20} /> },
          ].map((stat, idx) => (
            <TiltCard key={idx} className="bg-white/80 backdrop-blur-sm rounded-2xl p-4 text-center border border-white/50 shadow-[0_4px_20px_rgba(0,0,0,0.04)]">
              <div className="text-[#2563EB] mb-1">{stat.icon}</div>
              <div className="text-2xl font-bold text-[#0A0F1A]">
                <AnimatedCounter value={stat.value} />{stat.suffix || ''}
              </div>
              <div className="text-xs text-[#4A5A7A]">{stat.label}</div>
            </TiltCard>
          ))}
        </div>

        {/* Two columns: Top Students + Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Top Students */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-[0_8px_30px_rgba(0,0,0,0.06)] p-6 border border-white/50"
          >
            <h3 className="font-semibold text-[#0A0F1A] flex items-center gap-2 mb-4">
              <Star size={20} className="text-yellow-500" />
              Top Students
            </h3>
            <div className="space-y-3">
              {schoolData.topStudents.map((student, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: idx * 0.1 }}
                  className="flex items-center justify-between bg-[#F5F8FC] rounded-xl px-3 py-2"
                >
                  <div>
                    <span className="text-sm font-medium text-[#0A0F1A]">{student.name}</span>
                    <span className="text-xs text-[#4A5A7A] ml-2">{student.class}</span>
                  </div>
                  <span className="text-sm font-semibold text-[#2563EB]">{student.progress}%</span>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* Recent Activity */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-[0_8px_30px_rgba(0,0,0,0.06)] p-6 border border-white/50"
          >
            <h3 className="font-semibold text-[#0A0F1A] flex items-center gap-2 mb-4">
              <Activity size={20} className="text-[#2563EB]" />
              Recent Activity
            </h3>
            <div className="space-y-3">
              {schoolData.recentActivities.map((act, idx) => (
                <motion.div
                  key={act.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: idx * 0.1 }}
                  className="flex items-center justify-between border-b border-[#E8EDF5] last:border-0 pb-2 last:pb-0"
                >
                  <span className="text-sm text-[#0A0F1A]">{act.title}</span>
                  <span className="text-xs text-[#4A5A7A]">{act.date}</span>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default SchoolPortalPage;