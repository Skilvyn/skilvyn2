import React from 'react';
import { motion } from 'framer-motion';
import { BarChart2, TrendingUp, Users, Award, BookOpen, PieChart, Activity } from 'lucide-react';
import { useSchoolAsync } from '../hooks/useAsyncData';
import { fetchSchoolAnalytics } from '../services/schoolService';

const SchoolAnalyticsPage: React.FC = () => {
  const { data: analyticsData, loading, error } = useSchoolAsync(fetchSchoolAnalytics);

  if (loading || !analyticsData) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F7FB] text-sm text-[#64748B]">
        {error ?? 'Loading analytics...'}
      </div>
    );
  }

  const maxStudents = Math.max(...analyticsData.classDistribution.map(c => c.value), 1);
  const maxSubject = Math.max(...analyticsData.subjectPerformance.map(s => s.avg));

  return (
    <div className="min-h-screen bg-[#F5F7FB] p-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-2xl font-bold text-[#0F172A] mb-6">Analytics Dashboard</h1>

        {/* Top stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-sm p-4 text-center">
            <div className="text-2xl font-bold text-[#2563EB]">{analyticsData.overallProgress}%</div>
            <div className="text-xs text-[#64748B]">Overall Progress</div>
          </div>
          <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-sm p-4 text-center">
            <div className="text-2xl font-bold text-[#0F172A]">{analyticsData.totalStudents}</div>
            <div className="text-xs text-[#64748B]">Total Students</div>
          </div>
          <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-sm p-4 text-center">
            <div className="text-2xl font-bold text-green-600">{analyticsData.studentsOnTrack}</div>
            <div className="text-xs text-[#64748B]">On Track</div>
          </div>
          <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-sm p-4 text-center">
            <div className="text-2xl font-bold text-[#0F172A]">{analyticsData.projectsCompleted}</div>
            <div className="text-xs text-[#64748B]">Projects Completed</div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Class distribution */}
          <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-sm p-5">
            <h2 className="text-lg font-semibold text-[#0F172A] flex items-center gap-2 mb-4">
              <Users size={20} className="text-[#2563EB]" /> Class Distribution
            </h2>
            <div className="space-y-2">
              {analyticsData.classDistribution.map(cls => (
                <div key={cls.name}>
                  <div className="flex justify-between text-sm">
                    <span className="text-[#64748B]">{cls.name}</span>
                    <span className="font-medium text-[#0F172A]">{cls.value}</span>
                  </div>
                  <div className="w-full h-2 bg-[#E8EDF5] rounded-full overflow-hidden">
                    <div className="h-full bg-[#2563EB] rounded-full" style={{ width: `${(cls.value / maxStudents) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Subject performance */}
          <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-sm p-5">
            <h2 className="text-lg font-semibold text-[#0F172A] flex items-center gap-2 mb-4">
              <BarChart2 size={20} className="text-[#2563EB]" /> Subject Performance
            </h2>
            <div className="space-y-2">
              {analyticsData.subjectPerformance.map(sub => (
                <div key={sub.subject}>
                  <div className="flex justify-between text-sm">
                    <span className="text-[#64748B]">{sub.subject}</span>
                    <span className="font-medium text-[#0F172A]">{sub.avg}%</span>
                  </div>
                  <div className="w-full h-2 bg-[#E8EDF5] rounded-full overflow-hidden">
                    <div className="h-full bg-[#2563EB] rounded-full" style={{ width: `${(sub.avg / 100) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Status distribution */}
          <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-sm p-5 lg:col-span-2">
            <h2 className="text-lg font-semibold text-[#0F172A] flex items-center gap-2 mb-4">
              <PieChart size={20} className="text-[#2563EB]" /> Student Status Distribution
            </h2>
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{analyticsData.statusDistribution.excellent}</div>
                <div className="text-xs text-[#64748B]">Excellent</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{analyticsData.statusDistribution.onTrack}</div>
                <div className="text-xs text-[#64748B]">On Track</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-amber-600">{analyticsData.statusDistribution.needsAttention}</div>
                <div className="text-xs text-[#64748B]">Needs Attention</div>
              </div>
            </div>
            <div className="mt-4 w-full h-2 bg-[#E8EDF5] rounded-full overflow-hidden flex">
              <div className="h-full bg-green-500" style={{ width: `${(analyticsData.statusDistribution.excellent / analyticsData.totalStudents) * 100}%` }} />
              <div className="h-full bg-blue-500" style={{ width: `${(analyticsData.statusDistribution.onTrack / analyticsData.totalStudents) * 100}%` }} />
              <div className="h-full bg-amber-500" style={{ width: `${(analyticsData.statusDistribution.needsAttention / analyticsData.totalStudents) * 100}%` }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SchoolAnalyticsPage;