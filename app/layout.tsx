import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Lyra - Outreach Agent',
  description: 'AI-powered cold outreach platform for personalized prospect research and email generation',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  )
}
