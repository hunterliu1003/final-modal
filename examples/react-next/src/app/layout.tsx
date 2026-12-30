import type { Metadata, Viewport } from 'next'
import '@final-modal/react/style.css'
import '@fontsource-variable/newsreader/standard.css'
import '@/fonts.css'
import '@/theme.css'
import '@/icons.css'

export const metadata: Metadata = {
  /** Canonical links and Open Graph images have to be absolute. Put the address of your site here. */
  metadataBase: new URL(`https://atrium.example${process.env.BASE_PATH}`),
  title: { default: 'Atrium', template: '%s · Atrium' },
  twitter: { card: 'summary_large_image' },
}

export const viewport: Viewport = { viewportFit: 'cover' }

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
