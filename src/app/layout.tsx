import type { Metadata } from 'next';
import { Noto_Naskh_Arabic, Noto_Sans } from 'next/font/google';
import type { ReactNode } from 'react';
import './globals.css';

// Next.js downloads these at build time and serves them itself, so they work without Google.
const sans = Noto_Sans({ subsets: ['latin'], weight: 'variable', variable: '--font-sans' });
const urdu = Noto_Naskh_Arabic({ subsets: ['arabic'], weight: 'variable', variable: '--font-urdu' });

export const metadata: Metadata = {
  // Shared links need the full address of their picture.
  metadataBase: new URL('https://tez-kitchen.vercel.app'),
  title: 'TezKitchen',
  description: 'Counter, kitchen and stock for fast food branches.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${urdu.variable}`}>
      <body>{children}</body>
    </html>
  );
}
