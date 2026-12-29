import { Big_Shoulders, Onest } from 'next/font/google';

// Downloaded when the site is built and served from it, so nothing is requested from Google at runtime
export const display = Big_Shoulders({ subsets: ['latin', 'latin-ext'], weight: ['700', '800', '900'], variable: '--font-display-face' });
export const text = Onest({ subsets: ['latin', 'latin-ext'], variable: '--font-text-face' });
