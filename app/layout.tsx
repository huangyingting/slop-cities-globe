import type { Metadata, Viewport } from 'next';
import { display, text } from '@/lib/fonts';
import './globals.css';

export const metadata: Metadata = {
  title: 'Slop Cities',
  description: 'Spin the globe, pick a city and drive, walk or fly through it in 3D.',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#1b6fcf' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable}`}>
      <body>{children}</body>
    </html>
  );
}
