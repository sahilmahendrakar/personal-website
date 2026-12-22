import type { Metadata } from 'next';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import { Newsreader } from 'next/font/google';
import { Analytics } from '@vercel/analytics/next';
import './globals.css';

const newsreader = Newsreader({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  variable: '--font-newsreader',
});

export const metadata: Metadata = {
  title: {
    default: 'Sahil Mahendrakar',
    template: '%s | Sahil Mahendrakar',
  },
  description: 'Building in AI infra, post-training, and custom models.',
  icons: {
    icon: '/images/profile.png',
  },
  keywords: ['software engineer', 'AI', 'machine learning', 'React', 'TypeScript', 'Next.js'],
  authors: [{ name: 'Sahil Mahendrakar' }],
  creator: 'Sahil Mahendrakar',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://sahilmahendrakar.com',
    title: 'Sahil Mahendrakar',
    description: 'Building in AI infra, post-training, and custom models.',
    siteName: 'Sahil Mahendrakar',
    images: [
      {
        url: 'https://sahilmahendrakar.com/images/thumbnail.png',
        width: 1200,
        height: 630,
        alt: 'Sahil Mahendrakar',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Sahil Mahendrakar',
    description: 'Building in AI infra, post-training, and custom models.',
    images: ['https://sahilmahendrakar.com/images/thumbnail.png'],
  },
  robots: {
    index: true,
    follow: true,
  },
};

/* Follow the reader's system setting: set the `dark` class before first paint, and keep it in step if the setting changes. */
const themeScript = `(function(){var m=window.matchMedia('(prefers-color-scheme: dark)'),r=document.documentElement;function s(){r.classList.toggle('dark',m.matches)}s();m.addEventListener?m.addEventListener('change',s):m.addListener(s)})()`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable} ${newsreader.variable}`} suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="light dark" />
        <meta name="theme-color" media="(prefers-color-scheme: light)" content="#FFFFFF" />
        <meta name="theme-color" media="(prefers-color-scheme: dark)" content="#0A0A0A" />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="font-sans antialiased">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
