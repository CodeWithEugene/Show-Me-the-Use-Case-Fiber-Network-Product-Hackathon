import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { AppProvider } from '@/lib/app-context'
import { Header } from '@/components/shell'
import './globals.css'

export const metadata: Metadata = {
  title: { default: 'Dakika: pay your tutor by the minute', template: '%s · Dakika' },
  description: 'Live tutoring paid minute by minute. Stop any time and pay only for the minutes you used.',
  robots: { index: false },
}
export const viewport: Viewport = { colorScheme: 'light dark', width: 'device-width', initialScale: 1 }

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="flex flex-col">
        <AppProvider>
          <Header />
          {children}
        </AppProvider>
      </body>
    </html>
  )
}
