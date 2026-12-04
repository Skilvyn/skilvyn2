import React from 'react';
import { Link } from 'react-router-dom';
import { ContactLinks } from './ContactLinks';

const PortalFooter: React.FC = () => {
  return (
    <footer className="bg-white/90 backdrop-blur-sm border-t border-[#E2E8F0] py-4 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-sm">
          <div className="flex flex-col gap-0.5">
            <span className="font-semibold text-[#0F172A]">Skilvyn</span>
            <span className="text-xs text-[#64748B]">
              A product of Heliophania Anamorphe Private Limited
            </span>
            <span className="text-xs text-[#94A3B8] mt-1">
              © {new Date().getFullYear()} Heliophania Anamorphe Private Limited. All rights reserved.
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-[#64748B]">
            <Link to="/legal#privacy-policy" className="hover:text-[#0F172A] transition">Privacy</Link>
            <Link to="/legal#terms-of-use" className="hover:text-[#0F172A] transition">Terms</Link>
            <Link to="/legal#cookies" className="hover:text-[#0F172A] transition">Cookies</Link>
            <Link to="/legal#grievance" className="hover:text-[#0F172A] transition">Grievance</Link>
            <Link to="/legal#data-security" className="hover:text-[#0F172A] transition">Security</Link>
            <Link to="/legal#legal-notices" className="hover:text-[#0F172A] transition">Contact</Link>
          </div>
        </div>
        <ContactLinks className="mt-3" />
      </div>
    </footer>
  );
};

export default PortalFooter;