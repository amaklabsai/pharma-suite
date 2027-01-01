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
  /** Meta's dataset ID, a long number from Events Manager. Blank: no Pixel, no question about ads, and the privacy page leaves ads out. */
  metaPixel: process.env.NEXT_PUBLIC_META_PIXEL || '1220779680481651',
};

/** Where customers find a pharmacy. It is printed on counter signs, so it must keep working: the last part never changes, and neither may the rest. */
export const publicUrl = (slug: string) => `${BUSINESS.url}/site/${slug}`;

/** Where this app runs. Set NEXT_PUBLIC_TEST_URL only to try own addresses on your computer, for example to http://localhost:3108. */
export const APP_URL = process.env.NEXT_PUBLIC_TEST_URL || BUSINESS.url;

/** The short address an admin can switch on, such as https://sharma-medical.dawaready.com. next.config.ts says what opens there. */
export const ownUrl = (slug: string) => APP_URL.replace('://', `://${slug}.`);

/** Where "ask us" buttons lead: WhatsApp first, then email, then a call. Null until there is a way to reach us. */
export function askHref(message: string): string | null {
  const { whatsapp, email, phone } = BUSINESS;
  if (whatsapp) return `https://wa.me/${whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;
  if (email) return `mailto:${email}?subject=${encodeURIComponent('A page for my pharmacy')}&body=${encodeURIComponent(message)}`;
  if (phone) return `tel:${phone.replace(/[^+\d]/g, '')}`;
  return null;
}
