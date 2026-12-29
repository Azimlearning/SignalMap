import type { Metadata, Viewport } from "next"
import { Geist, Geist_Mono, Plus_Jakarta_Sans } from "next/font/google"
import Link from "next/link"
import { LogoMark, Wordmark } from "@/components/brand/Logo"
import { NavLinks } from "@/components/layout/NavLinks"
import { Onboarding } from "@/components/onboarding/Onboarding"
import "@/components/onboarding/ob-tour.css"
import { config } from "@/lib/config"
import { listSnapshotDates } from "@/lib/pipeline/history"
import { formatDate } from "@/lib/utils"
import "./globals.css"

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
})

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
})

const brandFont = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: "800",
})

const title = "SignalMap: Malaysia talent demand intelligence"
const description =
  "See what Malaysia is hiring for and where you fit. Skill demand, salaries and career paths from real Malaysian job postings."

export const metadata: Metadata = {
  metadataBase: new URL(config.appUrl),
  title: { default: title, template: "%s | SignalMap" },
  description,
  openGraph: { title, description, siteName: "SignalMap", type: "website", locale: "en_MY" },
  twitter: { card: "summary_large_image" },
}

export const viewport: Viewport = { themeColor: "#3730a3" }

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const latestSnapshot = listSnapshotDates().at(-1)

  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} ${brandFont.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-brand-bg">
        <a
          href="#main"
          className="sr-only z-50 rounded-md bg-white px-4 py-2 text-sm font-medium text-brand-primary focus:not-sr-only focus:absolute focus:left-4 focus:top-2"
        >
          Skip to content
        </a>
        <header className="bg-brand-primary text-white shadow-md">
          <nav
            aria-label="Main"
            className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8"
          >
            <Link
              href="/"
              className="flex h-11 items-center gap-2 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <LogoMark onIndigo className="h-7 w-auto" />
              <Wordmark className="text-xl max-[359px]:sr-only" />
              <span className="ml-1 hidden text-sm text-white/70 md:inline">
                Malaysia talent intelligence
              </span>
            </Link>
            <NavLinks />
          </nav>
        </header>

        <main id="main" className="flex-1">{children}</main>

        <footer className="border-t border-gray-200 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-4 text-center text-xs text-gray-500 sm:px-6 lg:px-8">
            SignalMap · Team Dang Wangi · Talentbank Tech Hackathon 2026
          </div>
        </footer>
        <Onboarding dataDate={latestSnapshot ? formatDate(latestSnapshot) : "the last update"} />
      </body>
    </html>
  )
}
