import React from 'react';
import { Phone, Instagram } from 'lucide-react';
import { CONTACT, TEL_URL, WHATSAPP_URL } from '../lib/contact';

interface ContactLinksProps {
  /** "dark" for navy footers, "light" for white/ivory footers. */
  variant?: 'dark' | 'light';
  className?: string;
}

const WhatsAppIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.14-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35zM12.05 21.8h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.9-9.88 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.89 9.88zM20.52 3.45A11.8 11.8 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.69 1.45h.01c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.16-3.43-8.46z" />
  </svg>
);

export const ContactLinks: React.FC<ContactLinksProps> = ({ variant = 'light', className = '' }) => {
  const base =
    variant === 'dark'
      ? 'text-[#94A3B8] hover:text-[#D4AF37] border-[#1E2E56]/40 bg-[#0A1628]/40 hover:bg-[#1E2E56]/40'
      : 'text-skilvyn-slate hover:text-skilvyn-navy border-skilvyn-border bg-white hover:bg-skilvyn-ivory';
  const item = `inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors ${base}`;

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`} data-testid="footer-contact-links">
      <a href={TEL_URL} className={item} aria-label={`Call us on ${CONTACT.phoneDisplay}`}>
        <Phone className="w-3.5 h-3.5" />
        <span>{CONTACT.phoneDisplay}</span>
      </a>
      <a
        href={WHATSAPP_URL}
        target="_blank"
        rel="noopener noreferrer"
        className={item}
        aria-label={`WhatsApp us on ${CONTACT.whatsappDisplay}`}
      >
        <WhatsAppIcon className="w-3.5 h-3.5" />
        <span>WhatsApp {CONTACT.whatsappDisplay}</span>
      </a>
      <a
        href={CONTACT.instagramUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={item}
        aria-label="Skilvyn on Instagram"
      >
        <Instagram className="w-3.5 h-3.5" />
        <span>{CONTACT.instagramHandle}</span>
      </a>
    </div>
  );
};

export default ContactLinks;
