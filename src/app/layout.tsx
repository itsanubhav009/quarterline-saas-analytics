import type { Metadata, Viewport } from "next"
import { Inter, JetBrains_Mono } from "next/font/google"
import { TooltipProvider } from "@/components/ui/tooltip"
import { AppHeader } from "@/components/app-header"
import { product, siteUrl } from "@/lib/site"
import "./globals.css"

const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" })
const mono = JetBrains_Mono({ variable: "--font-mono", subsets: ["latin"], display: "swap", weight: ["400", "500"] })

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: `${product.name}: SaaS revenue analytics`, template: `%s · ${product.name}` },
  description: product.description,
  applicationName: product.name,
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: product.name, title: `${product.name}: SaaS revenue analytics`, description: product.description, images: [{ url: "/og.png", width: 1200, height: 630, alt: "Quarterline revenue dashboard" }] },
  icons: { icon: "/icon.svg" },
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafafa" },
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
  ],
}

const themeScript = `try{var t=localStorage.getItem("ql-theme");var d=t?t==="dark":matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d)}catch(e){}`

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${mono.variable} antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh bg-background text-[0.875rem] text-foreground">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[80] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground">Skip to content</a>
        <TooltipProvider>
          <AppHeader />
          <main id="main" className="mx-auto w-full max-w-[90rem] px-4 pb-16 pt-6 sm:px-6">{children}</main>
          <footer className="border-t border-border">
            <div className="mx-auto flex max-w-[90rem] flex-col gap-1 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:justify-between sm:px-6">
              <p>Quarterline is a Boolean Works product · <a href="https://booleanworks.com" className="underline underline-offset-4 hover:text-foreground">booleanworks.com</a></p>
              <p>Sample dataset: 24 months of a fictional B2B SaaS. Connect Stripe in Settings for real numbers.</p>
            </div>
          </footer>
        </TooltipProvider>
      </body>
    </html>
  )
}
