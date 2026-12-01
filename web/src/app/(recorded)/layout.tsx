import type { Metadata, Viewport } from 'next';
import { Anton, Geist, Geist_Mono } from 'next/font/google';
import { WalletProvider } from '@/lib/escrow/WalletProvider';
import { DemoProvider } from '@/lib/escrow/DemoProvider';
import { RegisterServiceWorker } from '@/components/pwa/RegisterServiceWorker';
import { siteDescription, siteTitle } from '@/lib/copy';
import { appleWebApp, pwaOther, themeColor } from '@/lib/pwa';
import '../globals.css';
import '../refinement.css';
import '@/components/escrow/design-core.css';
import './recorded.css';

const display = Anton({ weight: '400', subsets: ['latin'], variable: '--font-anton' });
const sans = Geist({ subsets: ['latin'], variable: '--font-geist' });
const mono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' });

export const metadata: Metadata = {
  title: siteTitle,
  description: siteDescription,
  robots: { index: false, follow: false },
  applicationName: 'Zilla Escrow',
  appleWebApp,
  other: pwaOther,
};

export const viewport: Viewport = { themeColor, width: 'device-width', initialScale: 1 };

export default function RecordedLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{document.documentElement.dataset.theme=localStorage.getItem('zilla-escrow-theme')==='light'?'light':'dark'}catch(e){}",
          }}
        />
      </head>
      <body className="esc-recorded-root">
        <WalletProvider>
          <DemoProvider>{children}</DemoProvider>
        </WalletProvider>
        <RegisterServiceWorker />
      </body>
    </html>
  );
}