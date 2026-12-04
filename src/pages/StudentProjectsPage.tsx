import React, { useState } from 'react';
import { Search, Briefcase, Calendar, Users, CheckCircle, Circle, Clock } from 'lucide-react';
import { useStudentAsync } from '../hooks/useAsyncData';
import { fetchStudentProjects } from '../services/studentService';

const StudentProjectsPage: React.FC = () => {
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const { data: projectsData, loading, error } = useStudentAsync(fetchStudentProjects);

  if (loading || !projectsData) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F7FB] text-sm text-[#64748B]">
        {error ?? 'Loading projects...'}
      </div>
    );
  }

  const filtered = projectsData.filter(p => {
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase()) || p.subject.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === 'all' || p.status === filterStatus;
    return matchSearch && matchStatus;
  });

  const statuses = ['all', 'completed', 'in-progress', 'pending'];

  return (
    <div className="min-h-screen bg-[#F5F7FB] p-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-2xl font-bold text-[#0F172A] mb-6">My Projects</h1>

        <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-6">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B]" />
            <input
              type="text"
              placeholder="Search projects..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-white border border-[#E2E8F0] rounded-lg text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 bg-white border border-[#E2E8F0] rounded-lg text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          >
            {statuses.map(s => <option key={s} value={s}>{s === 'all' ? 'All Statuses' : s.replace('-', ' ')}</option>)}
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map(project => (
            <div key={project.id} className="bg-white rounded-xl border border-[#E2E8F0] shadow-sm hover:shadow-md transition p-5">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold text-[#0F172A]">{project.name}</h3>
                  <p className="text-xs text-[#64748B]">{project.subject}</p>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                  project.status === 'completed' ? 'bg-green-50 text-green-700' :
                  project.status === 'in-progress' ? 'bg-blue-50 text-blue-700' :
                  'bg-amber-50 text-amber-700'
                }`}>
                  {project.status.replace('-', ' ')}
                </span>
              </div>
              <div className="mt-3">
                <div className="flex justify-between text-sm">
                  <span className="text-[#64748B]">Progress</span>
                  <span className="font-medium text-[#0F172A]">{project.progress}%</span>
                </div>
                <div className="w-full h-1.5 bg-[#E8EDF5] rounded-full mt-1">
                  <div className={`h-full rounded-full ${project.progress === 100 ? 'bg-green-500' : 'bg-[#2563EB]'}`} style={{ width: `${project.progress}%` }} />
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-[#64748B]">
                <span className="flex items-center gap-1"><Calendar size={14} /> Due: {project.dueDate}</span>
                <span className="flex items-center gap-1"><Users size={14} /> {project.team}</span>
              </div>
              {project.description && <p className="mt-2 text-sm text-[#64748B]">{project.description}</p>}
              <button className="mt-3 text-sm text-[#2563EB] hover:underline">View Details</button>
            </div>
          ))}
        </div>
        {filtered.length === 0 && (
          <div className="text-center py-12 text-[#64748B]">No projects match your filters.</div>
        )}
      </div>
    </div>
  );
};

export default StudentProjectsPage;