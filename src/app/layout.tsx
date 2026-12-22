import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import AppShell from '@/components/appShell'
import './globals.css'

export const metadata: Metadata = {
  title: 'Japan Cafe Map',
  description: 'Find work-friendly cafes in Japan.',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  )
}
