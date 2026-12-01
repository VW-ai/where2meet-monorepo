import type { Metadata, Viewport } from 'next';
import './globals.css';
import { SessionProvider } from '@/features/auth/ui/session-provider';
import { StructuredData } from '@/components/seo/structured-data';
import { generateOrganizationSchema } from '@/lib/seo/structured-data';
import { GoogleAnalytics } from '@/components/analytics/google-analytics';
import { SessionReplayScope } from '@/components/analytics/session-replay-scope';
import { SITE_CONFIG } from '@/lib/seo/metadata';
import { CatPortal } from '@/features/portal/ui/cat-portal';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_CONFIG.url),
  // No `title.template` here on purpose: `createMetadata()` already appends
  // the "| Where2Meet" suffix. A template would apply it a second time.
  title: SITE_CONFIG.defaultTitle,
  description: SITE_CONFIG.description,
  authors: [{ name: SITE_CONFIG.author }],
  creator: SITE_CONFIG.author,
  openGraph: {
    type: 'website',
    locale: SITE_CONFIG.locale,
    url: '/',
    siteName: SITE_CONFIG.name,
    title: SITE_CONFIG.defaultTitle,
    description: SITE_CONFIG.description,
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_CONFIG.defaultTitle,
    description: SITE_CONFIG.description,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  // Add Google Search Console verification code when available
  // verification: {
  //   google: 'YOUR_VERIFICATION_CODE',
  // },
};

const IMPACT_SITE_VERIFICATION = '89a3f5ec-35c7-410c-b45d-385c56ffa7b7';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: SITE_CONFIG.themeColor,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

  return (
    // The home page's opening sets data-intro on <html> before React hydrates.
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Impact (Fever's affiliate network) checks this tag, in this exact form, to verify the site. */}
        <meta name="impact-site-verification" {...{ value: IMPACT_SITE_VERIFICATION }} />
      </head>
      <body>
        {gaId && <GoogleAnalytics gaId={gaId} />}
        <SessionReplayScope />
        <StructuredData data={generateOrganizationSchema()} />
        <SessionProvider>{children}</SessionProvider>
        <CatPortal />
      </body>
    </html>
  );
}
