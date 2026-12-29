import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Slop Cities Globe',
  description: 'Spin the globe, pick a slop city, and jump into its 3D simulation.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
