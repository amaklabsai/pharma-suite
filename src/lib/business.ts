/**
 * Who sells this. Shown on the home page to anyone, so put nothing private here.
 * Anything left blank is left out of the page, and its buttons with it.
 */
export const BUSINESS = {
  name: 'DawaReady',
  url: 'https://dawaready.com',
  /** With the country code, for example +91 98765 43210. */
  whatsapp: '+91 70658 24436',
  phone: '+91 70658 24436',
  email: 'info@amaklabs.com',
  hours: '',
};

/** Where "ask us" buttons lead: WhatsApp first, then email, then a call. Null until there is a way to reach us. */
export function askHref(message: string): string | null {
  const { whatsapp, email, phone } = BUSINESS;
  if (whatsapp) return `https://wa.me/${whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;
  if (email) return `mailto:${email}?subject=${encodeURIComponent('A page for my pharmacy')}&body=${encodeURIComponent(message)}`;
  if (phone) return `tel:${phone.replace(/[^+\d]/g, '')}`;
  return null;
}
