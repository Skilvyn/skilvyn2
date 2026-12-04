import React from 'react';
import { Link } from 'react-router-dom';
// import { motion } from 'motion/react';
import { Mail, Wrench, IndianRupee } from 'lucide-react';
import { SkilvynLogo } from './SkilvynLogo';
import { ContactLinks } from './ContactLinks';
import { motion, type Variants } from 'motion/react';

export const Footer: React.FC = () => {
  // Animation variants for claymorphism elements
  const fadeUp: Variants = {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } }
  };

  const linkHover: Variants = {
    rest: { scale: 1, rotateX: 0, rotateY: 0, y: 0, boxShadow: '0 2px 4px rgba(0,0,0,0.2)' },
    hover: { 
      scale: 1.03, 
      rotateX: 2, 
      rotateY: 4, 
      y: -2,
      boxShadow: '0 8px 20px rgba(0,0,0,0.4), 0 2px 6px rgba(212,175,55,0.15)',
      transition: { type: 'spring', stiffness: 300, damping: 20 }
    }
  };

  return (
    <footer className="bg-gradient-to-b from-[#0A1628] to-[#030712] border-t border-[#1E2E56]/30 text-[#94A3B8] pt-12 pb-8 relative overflow-hidden" id="institutional-footer">
      
      {/* Background claymorphism glow */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-[#D4AF37]/5 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-64 h-64 bg-[#3B82F6]/5 rounded-full blur-3xl" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        <motion.div 
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-50px' }}
          variants={fadeUp}
          className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-[#1E2E56]/30"
        >
          
          {/* Brand column with claymorphism card */}
          <motion.div 
            className="md:col-span-5 flex flex-col gap-4"
            whileHover={{ scale: 1.01 }}
            transition={{ type: 'spring', stiffness: 400, damping: 25 }}
          >
            <div className="relative p-4 rounded-2xl bg-[#0E1D3F]/40 backdrop-blur-sm border border-[#1E2E56]/20 shadow-[inset_0_2px_4px_rgba(255,255,255,0.05),0_8px_24px_rgba(0,0,0,0.4)]">
              {/* Logo with soft float animation */}
              <motion.div 
                className="w-auto h-10"
                animate={{ y: [0, -3, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
              >
                <SkilvynLogo/>
              </motion.div>
              <p className="text-sm text-[#94A3B8] leading-relaxed max-w-md mt-3">
                Empowering students with practical capability for the real world.
              </p>
              {/* Claymorphism inner highlight */}
              <div className="absolute inset-0 rounded-2xl pointer-events-none shadow-[inset_0_-2px_4px_rgba(0,0,0,0.6)]" />
            </div>
          </motion.div>

          {/* Navigation column */}
          <motion.div 
            className="md:col-span-3 flex flex-col gap-3 p-4 rounded-2xl bg-[#0E1D3F]/30 backdrop-blur-sm border border-[#1E2E56]/20 shadow-[inset_0_2px_4px_rgba(255,255,255,0.03),0_8px_24px_rgba(0,0,0,0.3)]"
            variants={fadeUp}
          >
            <h4 className="text-xs uppercase tracking-widest text-[#F1F5F9] font-bold font-sans-main">
              Navigation
            </h4>
            <ul className="flex flex-col gap-2 text-sm">
              {['Home', 'For Schools', 'About', 'Contact'].map((label, i) => {
                const to = label === 'Home' ? '/' : `/${label.toLowerCase().replace(' ', '-')}`;
                return (
                  <motion.li key={i} whileHover="hover" initial="rest" animate="rest" variants={linkHover} style={{ transformStyle: 'preserve-3d' }}>
                    <Link to={to} className="block px-3 py-2 rounded-xl bg-[#0A1628]/40 hover:bg-[#1E2E56]/40 transition-colors border border-transparent hover:border-[#D4AF37]/20 shadow-sm">
                      {label}
                    </Link>
                  </motion.li>
                );
              })}
            </ul>
          </motion.div>

          {/* Resources column */}
          <motion.div 
            className="md:col-span-4 flex flex-col gap-3 p-4 rounded-2xl bg-[#0E1D3F]/30 backdrop-blur-sm border border-[#1E2E56]/20 shadow-[inset_0_2px_4px_rgba(255,255,255,0.03),0_8px_24px_rgba(0,0,0,0.3)]"
            variants={fadeUp}
          >
            <h4 className="text-xs uppercase tracking-widest text-[#F1F5F9] font-bold font-sans-main">
              Resources
            </h4>
            <ul className="flex flex-col gap-2 text-sm">
              {[
                { label: 'Request Pilot', icon: Mail, iconColor: '#94A3B8', to: '/contact' },
                { label: 'Skilvyn Tools', icon: Wrench, iconColor: '#3B82F6', to: '/skilvyn-tools' },
                { label: 'Earn with us', icon: IndianRupee, iconColor: '#D4AF37', to: '/earn' },
              ].map((item, i) => (
                <motion.li key={i} whileHover="hover" initial="rest" animate="rest" variants={linkHover} style={{ transformStyle: 'preserve-3d' }}>
                  <Link to={item.to} className="flex items-center gap-3 px-3 py-2 rounded-xl bg-[#0A1628]/40 hover:bg-[#1E2E56]/40 transition-colors border border-transparent hover:border-[#D4AF37]/20 shadow-sm">
                    <item.icon className="w-4 h-4" style={{ color: item.iconColor }} />
                    <span>{item.label}</span>
                  </Link>
                </motion.li>
              ))}
            </ul>
          </motion.div>

        </motion.div>

        {/* Contact: phone, WhatsApp, Instagram */}
        <div className="py-5 flex flex-col sm:flex-row items-center justify-between gap-3 border-b border-[#1E2E56]/30">
          <span className="text-xs uppercase tracking-widest text-[#F1F5F9] font-bold font-sans-main">Get in touch</span>
          <ContactLinks variant="dark" className="justify-center sm:justify-end" />
        </div>

        {/* Bottom bar with claymorphism */}
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          viewport={{ once: true }}
          className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#64748B]"
        >
          <div className="flex flex-col items-center sm:items-start gap-1">
            <p className="px-4 py-2 rounded-xl bg-[#0A1628]/30 backdrop-blur-sm border border-[#1E2E56]/10 shadow-[inset_0_1px_2px_rgba(255,255,255,0.02)]">
              © {new Date().getFullYear()} Heliophania Anamorphe Private Limited. All rights reserved.
            </p>
            <p className="text-[#4A5A7A] text-[10px] px-4">
              Skilvyn is a product of Heliophania Anamorphe Private Limited.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
            <Link to="/legal#privacy-policy" className="hover:text-[#94A3B8] transition-colors px-2 py-1 rounded-lg hover:bg-[#1E2E56]/20">Privacy</Link>
            <Link to="/legal#terms-of-use" className="hover:text-[#94A3B8] transition-colors px-2 py-1 rounded-lg hover:bg-[#1E2E56]/20">Terms</Link>
            <Link to="/legal#cookies" className="hover:text-[#94A3B8] transition-colors px-2 py-1 rounded-lg hover:bg-[#1E2E56]/20">Cookies</Link>
            <Link to="/legal#grievance" className="hover:text-[#94A3B8] transition-colors px-2 py-1 rounded-lg hover:bg-[#1E2E56]/20">Grievance</Link>
            <Link to="/legal#data-security" className="hover:text-[#94A3B8] transition-colors px-2 py-1 rounded-lg hover:bg-[#1E2E56]/20">Security</Link>
            <Link to="/legal#legal-notices" className="hover:text-[#94A3B8] transition-colors px-2 py-1 rounded-lg hover:bg-[#1E2E56]/20">Contact</Link>
          </div>
        </motion.div>

      </div>
    </footer>
  );
};