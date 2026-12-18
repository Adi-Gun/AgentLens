import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, DM_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-sans',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  title: 'AgentLens — AEO, GEO & Agentic Browsing Intelligence',
  description:
    'Lacak kapan AI menyebut & mengutip brand-mu, uji apakah browser agent AI bisa memakai website-mu, dan analisa log crawler AI.',
  openGraph: {
    title: 'AgentLens — AEO, GEO & Agentic Browsing Intelligence',
    description:
      'Semrush untuk era agentic web: AI Answer Visibility, Agentic Browsing Audit, dan AI Crawler Log Analytics.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'AgentLens — AEO, GEO & Agentic Browsing Intelligence',
    description: 'Lacak jawaban. Uji agent. Perbaiki situs.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="id"
      className={`${plusJakarta.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="bg-slate-50 text-slate-900 font-sans antialiased selection:bg-blue-100 selection:text-blue-900"
      >
        {children}
      </body>
    </html>
  );
}
