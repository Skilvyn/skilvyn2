// ============================================================
// FILE: src/components/PortalNavbar.tsx
// ============================================================
import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  Home, BarChart2, BookOpen, FolderOpen, Award, Users, School,
  PieChart, TrendingUp, Briefcase,
  Menu, X, ChevronDown, User, LogOut
} from 'lucide-react';

interface PortalNavbarProps {
  userType: 'student' | 'school';
  userName: string;
  userId: string;
  userAvatar?: string;
}

const PortalNavbar: React.FC<PortalNavbarProps> = ({
  userType,
  userName,
  userId,
  userAvatar,
}) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { signOut } = useAuth();

  // Close mobile menu on location change
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location]);

  // Prevent body scroll when mobile menu is open
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isMobileMenuOpen]);

  // Navigation items based on user type
  const studentNavItems = [
    { path: '/student', label: 'Dashboard', icon: <Home size={18} /> },
    { path: '/student-progress', label: 'My Progress', icon: <BarChart2 size={18} /> },
    { path: '/student/subjects', label: 'Subjects', icon: <BookOpen size={18} /> },
    { path: '/student/resources', label: 'Resources', icon: <FolderOpen size={18} /> },
    { path: '/student/projects', label: 'Projects', icon: <Briefcase size={18} /> },
    { path: '/student/achievements', label: 'Achievements', icon: <Award size={18} /> },
  ];

  const schoolNavItems = [
    { path: '/school', label: 'Dashboard', icon: <Home size={18} /> },
    { path: '/school/students', label: 'Students', icon: <Users size={18} /> },
    { path: '/school/classes', label: 'Classes', icon: <School size={18} /> },
    { path: '/school-progress', label: 'Progress', icon: <TrendingUp size={18} /> },
    { path: '/school/analytics', label: 'Analytics', icon: <PieChart size={18} /> },
  ];

  const navItems = userType === 'student' ? studentNavItems : schoolNavItems;

  // Determine if a link is active
  const isActive = (path: string) => {
    if (path === '/student' || path === '/school') {
      return location.pathname === path;
    }
    return location.pathname.startsWith(path);
  };

  // Logout handler – clears scroll lock and navigates to home
  const handleLogout = async () => {
    setIsMobileMenuOpen(false);
    setIsProfileOpen(false);
    document.body.style.overflow = '';
    await signOut();
    navigate('/login');
  };

  return (
    <>
      <nav className="bg-white/90 backdrop-blur-sm border-b border-[#E2E8F0] shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <div className="flex items-center">
              <Link to={userType === 'student' ? '/student' : '/school'} className="flex items-center gap-2">
                <span className="text-xl font-bold text-[#0F172A]">Skilvyn</span>
                <span className="text-xs text-[#64748B] font-medium hidden sm:inline">Portal</span>
              </Link>
            </div>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center space-x-1">
              {navItems.map((item) => {
                const active = isActive(item.path);
                return (
                  <Link
                    key={item.path + item.label}
                    to={item.path}
                    className={`flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg transition ${
                      active
                        ? 'bg-[#2563EB] text-white shadow-sm'
                        : 'text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
                    }`}
                  >
                    {item.icon}
                    {item.label}
                  </Link>
                );
              })}
            </div>

            {/* Profile */}
            <div className="flex items-center gap-4">
              <div className="relative">
                <button
                  onClick={() => setIsProfileOpen(!isProfileOpen)}
                  className="flex items-center gap-2 focus:outline-none"
                >
                  <div className="w-8 h-8 rounded-full bg-[#2563EB] text-white flex items-center justify-center text-sm font-semibold">
                    {userAvatar || userName.charAt(0).toUpperCase()}
                  </div>
                  <div className="hidden sm:block text-left">
                    <div className="text-sm font-medium text-[#0F172A]">{userName}</div>
                    <div className="text-xs text-[#64748B]">{userId}</div>
                  </div>
                  <ChevronDown size={16} className="text-[#64748B] hidden sm:block" />
                </button>

                {/* Profile Dropdown */}
                {isProfileOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border border-[#E2E8F0] overflow-hidden z-50">
                    <div className="px-4 py-3 border-b border-[#E2E8F0]">
                      <div className="font-medium text-[#0F172A]">{userName}</div>
                      <div className="text-xs text-[#64748B]">{userId}</div>
                    </div>
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-3 px-4 py-3 text-sm text-[#0F172A] hover:bg-[#F1F5F9] transition"
                    >
                      <LogOut size={16} />
                      Logout
                    </button>
                  </div>
                )}
              </div>

              {/* Mobile Menu Toggle */}
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="md:hidden p-2 rounded-lg text-[#64748B] hover:bg-[#F1F5F9] transition"
                aria-label="Toggle menu"
              >
                {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile Slide-out Menu */}
      <div
        className={`fixed inset-0 z-40 transition-transform duration-300 ease-in-out ${
          isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{ top: '64px', height: 'calc(100vh - 64px)' }}
      >
        <div className="bg-white w-72 h-full shadow-xl border-r border-[#E2E8F0] overflow-y-auto">
          <div className="flex flex-col p-4 space-y-2">
            {navItems.map((item) => {
              const active = isActive(item.path);
              return (
                <Link
                  key={item.path + item.label}
                  to={item.path}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-xl transition ${
                    active
                      ? 'bg-[#2563EB] text-white'
                      : 'text-[#0F172A] hover:bg-[#F1F5F9]'
                  }`}
                >
                  {item.icon}
                  {item.label}
                </Link>
              );
            })}
            <hr className="my-4 border-[#E2E8F0]" />
            <div className="px-4 py-2">
              <div className="text-xs text-[#64748B]">Logged in as</div>
              <div className="font-medium text-[#0F172A]">{userName}</div>
              <div className="text-xs text-[#64748B]">{userId}</div>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center gap-3 px-4 py-3 text-sm font-medium text-[#0F172A] hover:bg-[#F1F5F9] rounded-xl transition"
            >
              <LogOut size={18} />
              Logout
            </button>
          </div>
        </div>
        {/* Overlay to close when clicking outside */}
        <div
          className="fixed inset-0 bg-black/20 -z-10"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      </div>
    </>
  );
};

export default PortalNavbar;