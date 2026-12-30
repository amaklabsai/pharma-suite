import type { Metadata, Viewport } from 'next';
import { Anek_Devanagari } from 'next/font/google';
import { MotionConfig } from '@/components/MotionConfig';
import { AppProvider } from '@/components/AppProvider';
import { DevDataToggle } from '@/components/DevDataToggle';
import { PublicFooter } from '@/components/public/PublicFooter';
import { PublicHeader } from '@/components/public/PublicHeader';
import { ToastProvider } from '@/components/ui';
import './globals.css';

// One family for English and Hindi, so both scripts share the same weight and rhythm.
const anek = Anek_Devanagari({ subsets: ['latin', 'devanagari'], variable: '--font-anek', display: 'swap' });

export const metadata: Metadata = {
  title: 'Kashi Medicos, Chemists and Druggists in Varanasi',
  description:
    'Check whether a medicine is in stock at Kashi Medicos, Varanasi. See the drug licence, the registered pharmacist and the stock list, updated every week.',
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
        <MotionConfig>
          <AppProvider>
            <ToastProvider>
              <PublicHeader />
              <main id="main" className="w-full flex-1">
                {children}
              </main>
              <PublicFooter />
            </ToastProvider>
          </AppProvider>
        </MotionConfig>
        {process.env.NODE_ENV !== 'production' && <DevDataToggle />}
      </body>
    </html>
  );
}
