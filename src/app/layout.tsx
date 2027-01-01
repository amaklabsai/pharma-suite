import type { Metadata, Viewport } from 'next';
import { Anek_Devanagari } from 'next/font/google';
import { MotionConfig } from '@/components/MotionConfig';
import { DevDataToggle } from '@/components/DevDataToggle';
import { NavProgress } from '@/components/NavProgress';
import { ToastProvider } from '@/components/ui';
import { BUSINESS } from '@/lib/business';
import './globals.css';

// One family for English and Hindi, so both scripts share the same weight and rhythm.
const anek = Anek_Devanagari({ subsets: ['latin', 'devanagari'], variable: '--font-anek', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(BUSINESS.url),
  applicationName: BUSINESS.name,
  authors: [{ name: BUSINESS.name, url: BUSINESS.url }],
  publisher: BUSINESS.name,
  title: { template: `%s | ${BUSINESS.name}`, default: `Free pharmacy website for Uttar Pradesh | ${BUSINESS.name}` },
  description: 'Put your medical store’s drug licence, registered pharmacist and weekly stock list online. For pharmacies in Uttar Pradesh. Free to start.',
  // Search engines list only the pages that say so themselves. Today that is the home page.
  robots: { index: false },
};

export const viewport: Viewport = { themeColor: '#ffffff', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={anek.variable}>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="btn btn-primary sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50"
        >
          Skip to content
        </a>
        <NavProgress />
        <MotionConfig>
          <ToastProvider>{children}</ToastProvider>
        </MotionConfig>
        {process.env.NODE_ENV !== 'production' && <DevDataToggle />}
      </body>
    </html>
  );
}
