import React from 'react';
import { Award, Star, Trophy, Zap, Code, Brain, Shield, BookOpen, Target } from 'lucide-react';
import { useStudentAsync } from '../hooks/useAsyncData';
import { fetchStudentAchievements } from '../services/studentService';

const StudentAchievementsPage: React.FC = () => {
  const { data: achievementsData, loading, error } = useStudentAsync(fetchStudentAchievements);

  if (loading || !achievementsData) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F7FB] text-sm text-[#64748B]">
        {error ?? 'Loading achievements...'}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F7FB] p-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-2xl font-bold text-[#0F172A] mb-6">My Achievements</h1>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {achievementsData.map(ach => (
            <div
              key={ach.id}
              className="bg-white rounded-xl border border-[#E2E8F0] shadow-sm hover:shadow-md transition p-5 flex items-start gap-4"
            >
              <div className="w-12 h-12 rounded-full bg-[#2563EB]/10 flex items-center justify-center text-[#2563EB] flex-shrink-0">
                <Award size={24} />
              </div>
              <div>
                <h3 className="font-semibold text-[#0F172A]">{ach.title}</h3>
                <p className="text-sm text-[#64748B]">{ach.description}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                  <span className="px-2 py-0.5 bg-[#F1F5F9] rounded-full">{ach.category}</span>
                  <span>Earned: {ach.earnedAt}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 bg-white rounded-xl border border-[#E2E8F0] shadow-sm p-6 text-center">
          <div className="text-sm text-[#64748B]">You have earned {achievementsData.length} achievements so far. Keep learning!</div>
        </div>
      </div>
    </div>
  );
};

export default StudentAchievementsPage;