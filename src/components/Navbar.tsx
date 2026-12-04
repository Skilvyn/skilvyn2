import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { SkilvynLogo } from './SkilvynLogo';

export const Navbar: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();

  // Close mobile menu whenever route changes
  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  // Prevent background page from scrolling while mobile menu is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const navLinks = [
    { to: '/', label: 'Home' },
    { to: '/online-learning', label: 'TechSphere' },
    { to: '/for-schools', label: 'For Schools' },
    { to: '/about', label: 'About' },
    { to: '/skilvyn-tools', label: 'Skilvyn Tools' },
    { to: '/contact', label: 'Contact' },
  ];

  return (
    <>
      {/* ================= DESKTOP / MAIN NAVBAR ================= */}
      <nav className="fixed top-0 left-0 right-0 z-[1000] bg-[#050A14]/95 backdrop-blur-xl border-b border-[#1E2E56]/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 md:h-20">

            {/* LOGO */}
            <Link
              to="/"
              className="flex items-center shrink-0"
              aria-label="Skilvyn Home"
            >
              <div className="h-10 md:h-12 flex items-center justify-center opacity-90 hover:opacity-100 transition-opacity">
                <SkilvynLogo />
              </div>
            </Link>

            {/* DESKTOP LINKS */}
            <div className="hidden md:flex items-center space-x-1">

              {navLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`px-4 py-2 text-sm font-medium transition-all rounded-lg ${
                    location.pathname === link.to
                      ? 'text-white bg-[#1E2E56]/40'
                      : 'text-[#94A3B8] hover:text-white hover:bg-[#1E2E56]/20'
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </div>

            {/* MOBILE MENU BUTTON */}
            <button
              type="button"
              onClick={() => setIsOpen((prev) => !prev)}
              className="md:hidden relative z-[1100] p-2 rounded-lg text-[#94A3B8] hover:text-white hover:bg-[#1E2E56]/30 transition-all"
              aria-label={isOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={isOpen}
            >
              {isOpen ? (
                <X className="w-7 h-7" />
              ) : (
                <Menu className="w-7 h-7" />
              )}
            </button>
          </div>
        </div>
      </nav>

      {/* ================= MOBILE MENU ================= */}
      <div
        className={`
          md:hidden
          fixed
          left-0
          right-0
          top-16
          bottom-0
          z-[999]
          bg-[#050A14]
          border-t
          border-[#1E2E56]/40
          overflow-y-auto
          transition-all
          duration-300
          ease-out
          ${
            isOpen
              ? 'opacity-100 visible translate-y-0'
              : 'opacity-0 invisible -translate-y-2 pointer-events-none'
          }
        `}
      >

        {/* Mobile navigation content */}
        <div className="min-h-full w-full px-5 pt-8 pb-10">

          <div className="flex flex-col gap-3">

            {navLinks.map((link) => {
              const isActive = location.pathname === link.to;

              return (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={() => setIsOpen(false)}
                  className={`
                    w-full
                    flex
                    items-center
                    justify-center
                    min-h-[56px]
                    rounded-xl
                    text-lg
                    font-medium
                    transition-all
                    ${
                      isActive
                        ? 'text-white bg-[#1E2E56]/60 border border-[#2563EB]/30'
                        : 'text-[#94A3B8] bg-[#0A1222] border border-[#1E2E56]/30 hover:text-white hover:bg-[#111D35]'
                    }
                  `}
                >
                  {link.label}
                </Link>
              );
            })}

          </div>
        </div>
      </div>
    </>
  );
};