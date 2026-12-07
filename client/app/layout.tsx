import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { AppProvider } from '@/lib/app-context'
import { Bricolage_Grotesque, Inter } from 'next/font/google'
import { Footer, Header } from '@/components/shell'
import { THEME_BOOT } from '@/components/nav-extras'
import './globals.css'

// Self hosted by Next at build time, so no request goes to Google from the visitor's browser.
const display = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-display-loaded', display: 'swap' })
const sans = Inter({ subsets: ['latin'], variable: '--font-sans-loaded', display: 'swap' })

export const metadata: Metadata = {
  metadataBase: new URL('https://dakika.codewitheugene.top'),
  title: { default: 'Dakika. Lessons that cannot go unpaid', template: '%s · Dakika' },
  description: 'Private tutors are paid minute by minute while they teach. A booking holds a deposit, no-shows are settled fairly, and nobody chases anyone for money.',
  openGraph: { siteName: 'Dakika', type: 'website' },
}
export const viewport: Viewport = {
  colorScheme: 'light dark', width: 'device-width', initialScale: 1,
  themeColor: [{ media: '(prefers-color-scheme: dark)', color: '#0B0912' }, { media: '(prefers-color-scheme: light)', color: '#FBF7F0' }],
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} /></head>
      <body className="flex flex-col">
        <AppProvider>
          <Header />
          {children}
          <Footer />
        </AppProvider>
      </body>
    </html>
  )
}
