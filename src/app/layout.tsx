import type { Metadata } from "next";
import { Geist_Mono, Mozilla_Headline, Mozilla_Text } from "next/font/google";
import "./globals.css";
import { Provider } from "jotai";
import { ThemeProvider } from "next-themes";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { Toaster } from "@/components/ui/sonner";
import { TITLE_TEMPLATE } from "@/config/constants";
import { TRPCReactProvider } from "@/trpc/client";

const mozillaHeadline = Mozilla_Headline({
  subsets: ["latin"],
  weight: "variable",
  variable: "--font-mozilla-headline",
  display: "swap",
  adjustFontFallback: false,
  fallback: ["sans-serif"],
});

const mozillaText = Mozilla_Text({
  subsets: ["latin"],
  weight: "variable",
  variable: "--font-mozilla-text",
  display: "swap",
  adjustFontFallback: false,
  fallback: ["sans-serif"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const description =
  "Automate work with triggers, HTTP calls and AI models, and watch every step run live. A Lab project by Fabio Carucci.";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  ),
  title: { default: "Nodebase", template: TITLE_TEMPLATE },
  description,
  openGraph: {
    type: "website",
    siteName: "Nodebase",
    title: "Nodebase",
    description,
  },
  twitter: { card: "summary_large_image", title: "Nodebase", description },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${mozillaHeadline.variable} ${mozillaText.variable} ${geistMono.variable} antialiased`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <TRPCReactProvider>
            <NuqsAdapter>
              <Provider>
                {children}
                <Toaster richColors />
              </Provider>
            </NuqsAdapter>
          </TRPCReactProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
