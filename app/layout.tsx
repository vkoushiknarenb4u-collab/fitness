import type { Metadata, Viewport } from 'next'
import { Barlow, Barlow_Condensed } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { AppProvider } from '@/components/app-store'
import { AppShell } from '@/components/app-shell'
import { ServiceWorker } from '@/components/service-worker'
import './globals.css'

const barlow = Barlow({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-barlow',
  display: 'swap',
})

const barlowCondensed = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-barlow-condensed',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'B1 Fitness — Workout Planner & Progress Tracker',
  description:
    'B1 Fitness helps you plan your weekly split, log every set with a built-in rest timer, track PRs, streaks, weekly and monthly progress and follow your body weight. Private, local-first and works offline.',
  applicationName: 'B1 Fitness',
  generator: 'v0.app',
  appleWebApp: { capable: true, title: 'B1 Fitness', statusBarStyle: 'black' },
  icons: {
    icon: [{ url: '/icon-64.png', type: 'image/png' }],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#09090b',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${barlow.variable} ${barlowCondensed.variable} dark bg-background`}>
      <body className="min-h-dvh bg-background font-sans text-foreground antialiased">
        <AppProvider>
          <AppShell>{children}</AppShell>
        </AppProvider>
        <ServiceWorker />
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
