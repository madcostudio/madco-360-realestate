import type { Metadata, Viewport } from 'next';
import { Anton, Geist, Newsreader } from 'next/font/google';
import './globals.css';

const anton = Anton({ weight: '400', subsets: ['latin'], variable: '--font-anton' });
const geist = Geist({ subsets: ['latin'], variable: '--font-geist' });
const serif = Newsreader({ subsets: ['latin'], weight: ['300', '400'], style: ['normal', 'italic'], variable: '--font-serif' });

const title = 'Walk through it before it is built | MAD.Co Estates';
const description = 'Send one floor plan. Your buyer walks through the home on their phone, long before the first brick. By MAD.Co Studio, Mangaluru.';

export const metadata: Metadata = {
  title,
  description,
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://estates.madco.in'),
  alternates: { canonical: '/' },
  openGraph: { title, description, siteName: 'MAD.Co Estates', locale: 'en_IN', type: 'website', images: ['/work/share.jpg'] },
  twitter: { card: 'summary_large_image', images: ['/work/share.jpg'] },
};
export const viewport: Viewport = { themeColor: '#170d09', viewportFit: 'cover' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${anton.variable} ${geist.variable} ${serif.variable}`}>
      <body>{children}</body>
    </html>
  );
}
