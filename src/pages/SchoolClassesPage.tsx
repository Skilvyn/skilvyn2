import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, Users, TrendingUp, ChevronRight, BarChart2 } from 'lucide-react';
import { useSchoolAsync } from '../hooks/useAsyncData';
import { fetchSchoolClasses } from '../services/schoolService';

const SchoolClassesPage: React.FC = () => {
  const [expandedClass, setExpandedClass] = useState<string | null>(null);
  const { data: classData, loading, error } = useSchoolAsync(fetchSchoolClasses);

  if (loading || !classData) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F7FB] text-sm text-[#64748B]">
        {error ?? 'Loading classes...'}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F7FB] p-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-2xl font-bold text-[#0F172A] mb-6">Classes Overview</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {classData.map(cls => {
            const isExpanded = expandedClass === cls.id;
            return (
              <div
                key={cls.id}
                className="bg-white rounded-xl border border-[#E2E8F0] shadow-sm overflow-hidden hover:shadow-md transition"
              >
                <div className="p-5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-[#0F172A]">{cls.name}</h3>
                    <span className="text-sm font-bold text-[#2563EB]">{cls.avgProgress}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-[#E8EDF5] rounded-full mt-2">
                    <div className="h-full bg-[#2563EB] rounded-full" style={{ width: `${cls.avgProgress}%` }} />
                  </div>
                  <div className="flex items-center gap-4 mt-3 text-sm text-[#64748B]">
                    <span className="flex items-center gap-1"><Users size={14} /> {cls.studentCount} students</span>
                    <span className="flex items-center gap-1"><BookOpen size={14} /> {cls.subjects.length} subjects</span>
                  </div>
                  <button
                    onClick={() => setExpandedClass(isExpanded ? null : cls.id)}
                    className="mt-3 text-sm text-[#2563EB] hover:underline flex items-center gap-1"
                  >
                    {isExpanded ? 'Hide details' : 'View details'} <ChevronRight size={14} className={`transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
                  </button>
                </div>
                {isExpanded && (
                  <div className="border-t border-[#E2E8F0] p-5 bg-[#F8FAFC]">
                    <h4 className="text-sm font-medium text-[#0F172A] mb-2">Subject Progress</h4>
                    <div className="space-y-2">
                      {cls.subjects.map((sub, idx) => (
                        <div key={idx} className="flex items-center justify-between text-sm">
                          <span className="text-[#64748B]">{sub}</span>
                          <span className="text-[#2563EB] font-medium">{cls.avgProgress}%</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default SchoolClassesPage;