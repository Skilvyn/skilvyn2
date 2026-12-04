import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Search, Filter, ChevronDown, User, Users, BookOpen, Award, Briefcase, TrendingUp, ChevronRight } from 'lucide-react';
import { useSchoolAsync } from '../hooks/useAsyncData';
import { fetchSchoolStudentsList } from '../services/schoolService';

const SchoolStudentsPage: React.FC = () => {
  const [search, setSearch] = useState('');
  const [selectedClass, setSelectedClass] = useState('all');
  const [selectedSection, setSelectedSection] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [expandedStudent, setExpandedStudent] = useState<string | null>(null);
  const { data: allStudents, loading, error } = useSchoolAsync(fetchSchoolStudentsList);

  if (loading || !allStudents) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F7FB] text-sm text-[#64748B]">
        {error ?? 'Loading students...'}
      </div>
    );
  }

  const classOptions = ['all', ...new Set(allStudents.map((s) => s.class))];
  const sectionOptions = ['all', ...new Set(allStudents.map((s) => s.section))];
  const statusOptions = ['all', 'on-track', 'excellent', 'needs-attention'];

  const filtered = allStudents.filter(s => {
    const matchSearch = s.name.toLowerCase().includes(search.toLowerCase()) || s.rollNo.includes(search);
    const matchClass = selectedClass === 'all' || s.class === selectedClass;
    const matchSection = selectedSection === 'all' || s.section === selectedSection;
    const matchStatus = selectedStatus === 'all' || s.status === selectedStatus;
    return matchSearch && matchClass && matchSection && matchStatus;
  });

  return (
    <div className="min-h-screen bg-[#F5F7FB] p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <h1 className="text-2xl font-bold text-[#0F172A]">Students Directory</h1>
          <div className="text-sm text-[#64748B]">{filtered.length} students</div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-sm p-4 mb-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B]" />
              <input
                type="text"
                placeholder="Search by name or roll no"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-[#F1F5F9] border border-[#E2E8F0] rounded-lg text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
            <select
              value={selectedClass}
              onChange={e => setSelectedClass(e.target.value)}
              className="px-3 py-2 bg-[#F1F5F9] border border-[#E2E8F0] rounded-lg text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            >
              {classOptions.map(c => <option key={c} value={c}>{c === 'all' ? 'All Classes' : c}</option>)}
            </select>
            <select
              value={selectedSection}
              onChange={e => setSelectedSection(e.target.value)}
              className="px-3 py-2 bg-[#F1F5F9] border border-[#E2E8F0] rounded-lg text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            >
              {sectionOptions.map(s => <option key={s} value={s}>{s === 'all' ? 'All Sections' : s}</option>)}
            </select>
            <select
              value={selectedStatus}
              onChange={e => setSelectedStatus(e.target.value)}
              className="px-3 py-2 bg-[#F1F5F9] border border-[#E2E8F0] rounded-lg text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            >
              {statusOptions.map(s => <option key={s} value={s}>{s === 'all' ? 'All Statuses' : s.replace('-', ' ')}</option>)}
            </select>
          </div>
        </div>

        {/* Student Table */}
        <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0]">
                <tr className="text-left text-[#64748B]">
                  <th className="px-4 py-3 font-medium">Roll No.</th>
                  <th className="px-4 py-3 font-medium">Student</th>
                  <th className="px-4 py-3 font-medium">Class</th>
                  <th className="px-4 py-3 font-medium">Progress</th>
                  <th className="px-4 py-3 font-medium">Projects</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Last Active</th>
                  <th className="px-4 py-3 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(student => (
                  <React.Fragment key={student.id}>
                    <tr className="border-b border-[#E2E8F0] hover:bg-[#F8FAFC] transition">
                      <td className="px-4 py-3 text-[#0F172A] font-medium">{student.rollNo}</td>
                      <td className="px-4 py-3 font-medium text-[#0F172A]">{student.name}</td>
                      <td className="px-4 py-3 text-[#64748B]">{student.class}-{student.section}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-20 h-1.5 bg-[#E8EDF5] rounded-full overflow-hidden">
                            <div className="h-full bg-[#2563EB] rounded-full" style={{ width: `${student.progress}%` }} />
                          </div>
                          <span className="text-xs font-semibold text-[#2563EB]">{student.progress}%</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-[#64748B]">{student.projects}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                          student.status === 'on-track' ? 'bg-blue-50 text-blue-700' :
                          student.status === 'excellent' ? 'bg-green-50 text-green-700' :
                          'bg-amber-50 text-amber-700'
                        }`}>
                          {student.status.replace('-', ' ')}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[#64748B] text-xs">{student.lastActive}</td>
                      <td className="px-4 py-3">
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
                        <td colSpan={8} className="px-4 py-3 bg-[#F8FAFC]">
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                            <div>
                              <div className="text-xs text-[#64748B]">Subjects Progress</div>
                              <div className="mt-2 space-y-1">
                                <div className="flex justify-between"><span>Programming</span><span className="text-[#2563EB] font-medium">78%</span></div>
                                <div className="flex justify-between"><span>AI</span><span className="text-[#2563EB] font-medium">68%</span></div>
                                <div className="flex justify-between"><span>Robotics</span><span className="text-[#2563EB] font-medium">64%</span></div>
                              </div>
                            </div>
                            <div>
                              <div className="text-xs text-[#64748B]">Recent Projects</div>
                              <div className="mt-2 text-[#0F172A]">Smart Home (100%)</div>
                              <div className="text-xs text-[#64748B]">Autonomous Robot (72%)</div>
                            </div>
                            <div>
                              <div className="text-xs text-[#64748B]">Last Activity</div>
                              <div className="mt-2 text-[#0F172A]">{student.lastActive}</div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
          {filtered.length === 0 && (
            <div className="py-12 text-center text-[#64748B]">No students match your filters.</div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SchoolStudentsPage;