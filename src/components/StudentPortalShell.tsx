import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, Search, X } from 'lucide-react';
import { useOnlineAuth } from '../contexts/OnlineAuthContext';
import { SkilvynLogo } from './SkilvynLogo';
import type { Batch } from '../lib/course.types';
import { TECHSPHERE_30_DAYS, TECHSPHERE_MODULES } from '../data/techSphereCurriculum';

interface StudentPortalShellProps {
  children: React.ReactNode;
  batch?: Batch | null;
}

const SITE_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/online-learning', label: 'TechSphere' },
  { to: '/for-schools', label: 'For Schools' },
  { to: '/about', label: 'About' },
  { to: '/skilvyn-tools', label: 'Skilvyn Tools' },
  { to: '/contact', label: 'Contact' },
];

const STUDENT_TABS = [
  { to: '/student/dashboard', label: 'Course Overview' },
  { to: '/student/pdfs', label: 'Learning Materials' },
  { to: '/student/videos', label: 'Recorded Classes' },
  { to: '/student/doubts', label: 'Ask a Doubt' },
  { to: '/student/profile', label: 'My Profile' },
];

export const StudentPortalShell: React.FC<StudentPortalShellProps> = ({
  children,
  batch,
}) => {
  const { profile, onlineStudent, signOut, isDemo } = useOnlineAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    setMobileMenuOpen(false);
    setSearchOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    document.body.classList.add('portal-light');
    return () => {
      document.body.classList.remove('portal-light');
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return [
        { type: 'Workspace', title: 'Course Overview & Roadmap', meta: 'Dashboard', to: '/student/dashboard' },
        { type: 'Cohort', title: 'Official Cohort & Enrollment Pass', meta: 'Course Overview', to: '/student/dashboard#cohort' },
        { type: 'Library', title: 'Learning Materials & PDFs', meta: '30 Days', to: '/student/pdfs' },
        { type: 'Videos', title: 'Recorded Classes', meta: 'Video Archive', to: '/student/videos' },
        { type: 'Support', title: 'Ask a Doubt & WhatsApp Desk', meta: 'Academic Support', to: '/student/doubts' },
      ];
    }

    const items: Array<{ type: string; title: string; meta: string; to: string }> = [];

    TECHSPHERE_MODULES.forEach((m) => {
      if (
        m.title.toLowerCase().includes(q) ||
        m.objective.toLowerCase().includes(q) ||
        m.topics.some((t) => t.toLowerCase().includes(q))
      ) {
        items.push({
          type: `Module 0${m.number}`,
          title: m.title,
          meta: m.dayRange,
          to: `/student/dashboard#module-${m.number}`,
        });
      }
    });

    TECHSPHERE_30_DAYS.forEach((d) => {
      if (
        d.title.toLowerCase().includes(q) ||
        d.pdfName.toLowerCase().includes(q) ||
        `day ${d.day}`.includes(q)
      ) {
        items.push({
          type: `Day ${String(d.day).padStart(2, '0')}`,
          title: d.title,
          meta: d.pdfName,
          to: `/student/pdfs?q=${encodeURIComponent(d.title)}`,
        });
      }
    });

    return items.slice(0, 10);
  }, [searchQuery]);

  const fullName = profile?.full_name || 'Student';
  const avatar = onlineStudent?.photo_url || profile?.avatar_url;
  const initials = fullName
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleLogout = async () => {
    await signOut();
    navigate('/online-learning');
  };

  return (
    <div className="portal-theme min-h-screen flex flex-col bg-skilvyn-ivory text-skilvyn-navy antialiased">
      {/* ================= PRIMARY HEADER (MIDNIGHT NAVY — MATCHES HOMEPAGE) ================= */}
      <header className="sticky top-0 z-40">
        <div className="bg-skilvyn-navy text-white border-b border-white/10">
          <div className="max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
            {/* Left: Original Skilvyn Logo + Site Navigation */}
            <div className="flex items-center gap-7 min-w-0">
              <Link
                to="/"
                aria-label="Skilvyn Home"
                className="h-9 flex items-center shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-skilvyn-blue rounded"
              >
                <SkilvynLogo variant="dark" />
              </Link>

              <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-5">
                {SITE_LINKS.map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    className="whitespace-nowrap text-[13px] font-medium text-white/70 hover:text-white transition-colors"
                  >
                    {link.label}
                  </Link>
                ))}
              </nav>
            </div>

            {/* Right: Global Search + Account Controls */}
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="inline-flex items-center gap-2.5 h-9 px-3 rounded-md border border-white/15 bg-white/[0.06] hover:bg-white/[0.11] text-[13px] text-white/75 transition-colors"
                aria-label="Search course content"
              >
                <Search className="w-3.5 h-3.5 text-white/65" />
                <span className="hidden sm:inline">Search course…</span>
                <kbd className="hidden md:inline-block rounded border border-white/15 bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-white/75">
                  ⌘K
                </kbd>
              </button>

              {isDemo && (
                <span className="hidden sm:inline-block text-[11px] font-semibold text-skilvyn-gold bg-skilvyn-gold/15 border border-skilvyn-gold/30 px-2 py-0.5 rounded">
                  Demo
                </span>
              )}

              <Link
                to="/student/profile"
                className="hidden sm:inline-flex items-center gap-2.5 pl-1 pr-2 py-1 rounded-md hover:bg-white/10 transition-colors"
                title="My Profile"
              >
                {avatar ? (
                  <img
                    src={avatar}
                    alt={fullName}
                    className="w-7 h-7 rounded-full object-cover border border-white/25"
                  />
                ) : (
                  <span className="w-7 h-7 rounded-full bg-skilvyn-blue text-white text-[11px] font-semibold flex items-center justify-center">
                    {initials || 'ST'}
                  </span>
                )}
                <span className="hidden xl:inline text-[13px] font-medium text-white max-w-[120px] truncate">
                  {fullName.split(' ')[0]}
                </span>
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="hidden sm:inline-block whitespace-nowrap text-[13px] font-medium text-white/70 hover:text-white px-2 py-1.5 transition-colors"
              >
                Log out
              </button>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="lg:hidden p-2 rounded-md text-white/75 hover:text-white hover:bg-white/10"
                aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* ================= SECONDARY STUDENT WORKSPACE TABS (CRISP EDITORIAL RAIL) ================= */}
        <div className="bg-skilvyn-ivory/95 backdrop-blur-sm border-b border-skilvyn-border">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-6">
            <nav
              aria-label="Student workspace navigation"
              className="flex items-center gap-6 sm:gap-8 overflow-x-auto no-scrollbar"
            >
              {STUDENT_TABS.map((tab) => {
                const active = location.pathname === tab.to;
                return (
                  <Link
                    key={tab.to}
                    to={tab.to}
                    className={`shrink-0 py-3.5 text-[13px] tracking-[-0.005em] border-b-2 transition-colors ${
                      active
                        ? 'border-skilvyn-blue text-skilvyn-navy font-semibold'
                        : 'border-transparent text-skilvyn-slate font-medium hover:text-skilvyn-navy'
                    }`}
                  >
                    {tab.label}
                  </Link>
                );
              })}
            </nav>

            {batch && (
              <Link
                to="/student/dashboard#cohort"
                className="hidden xl:inline-flex items-center gap-2 shrink-0 text-[12px] font-semibold tracking-[0.02em] text-skilvyn-navy hover:text-skilvyn-blue transition-colors"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-skilvyn-gold" />
                Batch #{String(batch.batch_number ?? 1).padStart(2, '0')}
              </Link>
            )}
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-b border-skilvyn-border bg-skilvyn-white px-4 py-4 space-y-4 shadow-lg">
            <div className="grid grid-cols-2 gap-1.5">
              {SITE_LINKS.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className="px-3 py-2 rounded-md text-[13px] font-medium text-skilvyn-slate hover:bg-skilvyn-ivory hover:text-skilvyn-navy"
                >
                  {link.label}
                </Link>
              ))}
            </div>
            <div className="pt-3 border-t border-skilvyn-border flex items-center justify-between">
              <Link
                to="/student/profile"
                className="text-[13px] font-semibold text-skilvyn-navy"
              >
                {fullName}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="text-[13px] font-medium text-skilvyn-slate hover:text-skilvyn-navy"
              >
                Log out
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Unpaid Enrollment Banner */}
      {onlineStudent && !onlineStudent.is_paid && (
        <div className="bg-skilvyn-gold-tint border-b border-skilvyn-gold/40">
          <div className="max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[13px]">
            <p className="text-skilvyn-navy">
              Your enrollment payment is pending. Complete checkout to unlock full cohort access,
              learning materials, recorded classes, and batch allotment.
            </p>
            <Link
              to="/course/checkout"
              className="shrink-0 font-semibold text-skilvyn-blue hover:underline"
            >
              Complete enrollment →
            </Link>
          </div>
        </div>
      )}

      {/* ================= MAIN CONTENT (WARM IVORY CANVAS) ================= */}
      <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        {children}
      </main>

      {/* ================= MINIMAL ACADEMIC FOOTER ================= */}
      <footer className="border-t border-skilvyn-border bg-skilvyn-ivory mt-16">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[12px] text-skilvyn-slate">
          <p>
            © {new Date().getFullYear()} Heliophania Anamorphe Private Limited ·{' '}
            <span className="text-skilvyn-navy font-medium">SKILVYN</span>: Learn it. Use it. Live it.
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/student/dashboard#cohort" className="hover:text-skilvyn-navy transition-colors">
              Cohort & Enrollment Pass
            </Link>
            <Link to="/student/doubts" className="hover:text-skilvyn-navy transition-colors">
              Academic Support
            </Link>
            <Link to="/legal#privacy-policy" className="hover:text-skilvyn-navy transition-colors">
              Privacy
            </Link>
            <Link to="/legal#terms-of-use" className="hover:text-skilvyn-navy transition-colors">
              Terms
            </Link>
          </div>
        </div>
      </footer>

      {/* ================= GLOBAL COURSE SEARCH MODAL ================= */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 bg-skilvyn-navy/45 backdrop-blur-[2px] flex items-start justify-center pt-20 px-4"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-xl rounded-lg border border-skilvyn-border bg-skilvyn-white shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-skilvyn-border">
              <Search className="w-4 h-4 text-skilvyn-slate shrink-0" />
              <input
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search modules, days, PDFs, topics…"
                className="flex-1 text-[14px] text-skilvyn-navy placeholder-skilvyn-slate outline-none bg-transparent"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="text-[11px] font-medium text-skilvyn-slate border border-skilvyn-border rounded px-1.5 py-0.5 hover:text-skilvyn-navy"
              >
                ESC
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto divide-y divide-skilvyn-border">
              {searchResults.length === 0 ? (
                <p className="px-4 py-8 text-center text-[13px] text-skilvyn-slate">
                  No matching course content found for “{searchQuery}”.
                </p>
              ) : (
                searchResults.map((item, i) => (
                  <button
                    key={`${item.type}-${i}`}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      navigate(item.to);
                    }}
                    className="w-full px-4 py-3 text-left hover:bg-skilvyn-ivory flex items-center justify-between gap-4 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-skilvyn-navy truncate">
                        {item.title}
                      </p>
                      <p className="text-[12px] text-skilvyn-slate truncate">{item.meta}</p>
                    </div>
                    <span className="shrink-0 text-[11px] font-medium text-skilvyn-blue bg-skilvyn-blue-tint px-2 py-0.5 rounded">
                      {item.type}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
