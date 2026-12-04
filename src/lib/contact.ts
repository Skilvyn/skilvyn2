// Public business contact details shown in every footer and used for support links.
// These are public on purpose (they appear on the website); never put secrets here.

export const CONTACT = {
  phoneDisplay: '+91 96229 27636',
  phoneTel: '+919622927636',
  whatsappDisplay: '+91 97983 12556',
  whatsappNumber: '919798312556',
  instagramUrl: 'https://www.instagram.com/skilvyn/',
  instagramHandle: '@skilvyn',
} as const;

export const WHATSAPP_URL = `https://wa.me/${CONTACT.whatsappNumber}`;
export const TEL_URL = `tel:${CONTACT.phoneTel}`;

export function whatsappLink(message?: string): string {
  return message
    ? `${WHATSAPP_URL}?text=${encodeURIComponent(message)}`
    : WHATSAPP_URL;
}
