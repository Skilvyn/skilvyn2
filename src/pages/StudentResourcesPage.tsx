import React, { useState } from 'react';
import { Search, FileText, Download, Calendar, Filter, BookOpen, Briefcase, FileCode } from 'lucide-react';
import { useStudentAsync } from '../hooks/useAsyncData';
import { fetchStudentResources } from '../services/studentService';

const resourceIcon = (type: string) => {
  const lower = type.toLowerCase();
  if (lower.includes('project')) return <Briefcase size={18} />;
  if (lower.includes('code') || lower.includes('dpp')) return <FileCode size={18} />;
  if (lower.includes('book') || lower.includes('study')) return <BookOpen size={18} />;
  return <FileText size={18} />;
};

const StudentResourcesPage: React.FC = () => {
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('all');
  const { data: resourcesData, loading, error } = useStudentAsync(fetchStudentResources);

  if (loading || !resourcesData) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F7FB] text-sm text-[#64748B]">
        {error ?? 'Loading resources...'}
      </div>
    );
  }

  const filtered = resourcesData.filter(r => {
    const matchSearch = r.title.toLowerCase().includes(search.toLowerCase()) || r.subject.toLowerCase().includes(search.toLowerCase());
    const matchType = filterType === 'all' || r.type === filterType;
    return matchSearch && matchType;
  });

  const types = ['all', ...new Set(resourcesData.map(r => r.type))];

  return (
    <div className="min-h-screen bg-[#F5F7FB] p-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-2xl font-bold text-[#0F172A] mb-6">Resources</h1>

        <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-6">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B]" />
            <input
              type="text"
              placeholder="Search resources..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-white border border-[#E2E8F0] rounded-lg text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter size={16} className="text-[#64748B]" />
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="px-3 py-2 bg-white border border-[#E2E8F0] rounded-lg text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            >
              {types.map(type => <option key={type} value={type}>{type === 'all' ? 'All Types' : type}</option>)}
            </select>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0]">
                <tr className="text-left text-[#64748B]">
                  <th className="px-4 py-3 font-medium">Title</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Subject</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(res => (
                  <tr key={res.id} className="border-b border-[#E2E8F0] hover:bg-[#F8FAFC] transition">
                    <td className="px-4 py-3 flex items-center gap-2 text-[#0F172A]">
                      {resourceIcon(res.type)}
                      <span className="font-medium">{res.title}</span>
                    </td>
                    <td className="px-4 py-3 text-[#64748B]"><span className="px-2 py-0.5 bg-[#F1F5F9] rounded-full text-xs">{res.type}</span></td>
                    <td className="px-4 py-3 text-[#64748B]">{res.subject}</td>
                    <td className="px-4 py-3 text-[#64748B] flex items-center gap-1"><Calendar size={14} /> {res.date}</td>
                    <td className="px-4 py-3">
                      <button className="text-[#2563EB] hover:underline text-sm flex items-center gap-1">
                        <Download size={14} /> Open
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filtered.length === 0 && (
            <div className="py-12 text-center text-[#64748B]">No resources match your filters.</div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentResourcesPage;