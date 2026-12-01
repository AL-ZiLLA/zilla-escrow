import type { Metadata, Viewport } from 'next';
import { Anton, Geist } from 'next/font/google';
import { DemoProvider } from '@/lib/escrow/DemoProvider';
import { WalletProvider } from '@/lib/escrow/WalletProvider';
import { RegisterServiceWorker } from '@/components/pwa/RegisterServiceWorker';
import { siteDescription, siteTitle } from '@/lib/copy';
import { appleWebApp, pwaOther, themeColor } from '@/lib/pwa';
import '../globals.css';
import '../refinement.css';
import '@/components/escrow/design-core.css';

const display = Anton({ weight: '400', subsets: ['latin'], variable: '--font-anton' });
const sans = Geist({ subsets: ['latin'], variable: '--font-geist' });

export const metadata: Metadata = {
  title: siteTitle,
  description: siteDescription,
  robots: { index: false, follow: false },
  applicationName: 'Zilla Escrow',
  appleWebApp,
  other: pwaOther,
};
export const viewport: Viewport = { themeColor, width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning className={`${display.variable} ${sans.variable}`}>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{document.documentElement.dataset.theme=localStorage.getItem('zilla-escrow-theme')==='light'?'light':'dark'}catch(e){}",
          }}
        />
      </head>
      <body>
        <WalletProvider>
          <DemoProvider>{children}</DemoProvider>
        </WalletProvider>
        <RegisterServiceWorker />
      </body>
    </html>
  );
}