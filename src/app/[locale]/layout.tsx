import type { Metadata } from "next";
import { I18nProvider } from "@/i18n";
import { Sidebar } from "@/components/Sidebar";
import GoogleProvider from "@/components/GoogleProvider";
import { SiteFooter } from "@/components/SiteFooter";
import "./../globals.css";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "WanderGo — Travel Super App",
    template: "%s | WanderGo",
  },
  description:
    "จองที่พัก รีสอร์ท กิจกรรม รถเช่า และเรียกรถได้ในแอปเดียว พร้อมคูปองส่วนลดและแผนเที่ยวอัจฉริยะ",
  applicationName: "WanderGo",
  keywords: [
    "WanderGo",
    "จองที่พัก",
    "โรงแรม",
    "รีสอร์ท",
    "กิจกรรม",
    "รถเช่า",
    "เรียกรถ",
    "คูปอง",
  ],
  openGraph: {
    type: "website",
    siteName: "WanderGo",
    title: "WanderGo — Travel Super App",
    description: "จองที่พักและกิจกรรม พร้อมคูปองส่วนลดและแผนเที่ยว ในแอปเดียว",
    url: SITE_URL,
    locale: "th_TH",
  },
  twitter: {
    card: "summary_large_image",
    title: "WanderGo — Travel Super App",
    description: "จองที่พักและกิจกรรม พร้อมคูปองส่วนลดและแผนเที่ยว ในแอปเดียว",
  },
  robots: { index: true, follow: true },
};

const jakarta = {
  variable: "--font-jakarta",
};

export default function LocaleLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <I18nProvider>
      <html lang="th">
        <head>
          <link rel="preconnect" href="https://fonts.googleapis.com" />
          <link
            rel="preconnect"
            href="https://fonts.gstatic.com"
            crossOrigin="anonymous"
          />
          <link
            href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap"
            rel="stylesheet"
          />
        </head>
        <body className="bg-surface font-body-md text-body-md text-on-surface antialiased">
          <GoogleProvider>
            <Sidebar />
            <main className="md:pt-16">{children}</main>
            <SiteFooter />
          </GoogleProvider>
        </body>
      </html>
    </I18nProvider>
  );
}