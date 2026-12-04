import React, { useState, useEffect } from 'react';
import { Search, BookOpen, ChevronRight, Clock, CheckCircle, Circle } from 'lucide-react';
import { useStudentAsync } from '../hooks/useAsyncData';
import { fetchStudentSubjects } from '../services/studentService';

const StudentSubjectsPage: React.FC = () => {
  const [search, setSearch] = useState('');
  const { data: subjectsData, loading, error } = useStudentAsync(fetchStudentSubjects);

  if (loading || !subjectsData) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F7FB] text-sm text-[#64748B]">
        {error ?? 'Loading subjects...'}
      </div>
    );
  }

  const filtered = subjectsData.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#F5F7FB] p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <h1 className="text-2xl font-bold text-[#0F172A]">My Subjects</h1>
          <div className="relative w-full sm:w-64">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B]" />
            <input
              type="text"
              placeholder="Search subjects..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-white border border-[#E2E8F0] rounded-lg text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map(subject => (
            <div
              key={subject.id}
              className="bg-white rounded-xl border border-[#E2E8F0] shadow-sm hover:shadow-md transition p-5"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold text-[#0F172A]">{subject.name}</h3>
                  <p className="text-xs text-[#64748B]">{subject.teacher}</p>
                </div>
                <span className="text-sm font-bold text-[#2563EB]">{subject.progress}%</span>
              </div>
              <div className="w-full h-1.5 bg-[#E8EDF5] rounded-full mt-2">
                <div className="h-full bg-[#2563EB] rounded-full" style={{ width: `${subject.progress}%` }} />
              </div>
              <div className="mt-3 flex items-center justify-between text-sm text-[#64748B]">
                <span className="flex items-center gap-1">
                  <BookOpen size={14} /> {subject.completed}/{subject.modules} modules
                </span>
                <span className="flex items-center gap-1">
                  <Clock size={14} /> {subject.lastActivity}
                </span>
              </div>
              <button className="mt-3 text-sm text-[#2563EB] hover:underline flex items-center gap-1">
                View details <ChevronRight size={14} />
              </button>
            </div>
          ))}
        </div>
        {filtered.length === 0 && (
          <div className="text-center py-12 text-[#64748B]">No subjects found.</div>
        )}
      </div>
    </div>
  );
};

export default StudentSubjectsPage;