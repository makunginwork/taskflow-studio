import type { Metadata, Viewport } from "next";
import { Anuphan, JetBrains_Mono } from "next/font/google";
import { BRAND } from "@/lib/brand";
import "./globals.css";

const anuphan = Anuphan({
  weight: ["400", "500", "600", "700"],
  subsets: ["thai", "latin"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  weight: ["400", "500", "600"],
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#FAFAF8",
  width: "device-width",
  initialScale: 1,
};

const PORTFOLIO_MODE = process.env.NEXT_PUBLIC_PORTFOLIO_MODE === "true";

const SITE_TITLE = PORTFOLIO_MODE
  ? "TaskFlow Studio — Order Tracking & Admin Panel (Next.js 16 · PostgreSQL · Prisma)"
  : `${BRAND.name} | ระบบจัดการงานเอกสารธุรกิจ โมเดล Excel การเงิน วิเคราะห์สถิติ SPSS และสไลด์นำเสนอ`;

const SITE_DESCRIPTION = PORTFOLIO_MODE
  ? "Portfolio demo: look up job status by order code (try TF-DEMO01). Admin CRUD protected by a jose JWT in an HttpOnly, SameSite=Strict cookie."
  : "บริการจัดทำเอกสารธุรกิจและจัดรูปเล่มมาตรฐาน โมเดล Excel ผูกสูตร งบการเงิน วิเคราะห์ข้อมูลสถิติ SPSS (.sav) และออกแบบสไลด์นำเสนอ ส่งตรงเวลา รักษาความลับข้อมูล 100%";

export const metadata: Metadata = {
  metadataBase: new URL(BRAND.siteUrl),
  title: {
    default: SITE_TITLE,
    template: `%s | ${BRAND.name}`,
  },
  description: SITE_DESCRIPTION,
  keywords: PORTFOLIO_MODE
    ? [
        "Next.js 16",
        "TypeScript",
        "Prisma",
        "PostgreSQL",
        "Order Tracking",
        "Admin CRUD",
        BRAND.name,
      ]
    : [
        "จัดทำเอกสารธุรกิจ",
        "โมเดล Excel ผูกสูตร",
        "วิเคราะห์สถิติ SPSS",
        "วิเคราะห์งบการเงิน",
        "แผนธุรกิจและการตลาด",
        "ออกแบบสไลด์ Canva",
        BRAND.name,
        BRAND.slug,
      ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "th_TH",
    url: BRAND.siteUrl,
    siteName: BRAND.name,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
  },
};

const jsonLd = PORTFOLIO_MODE
  ? {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: BRAND.name,
      url: BRAND.siteUrl,
      applicationCategory: "BusinessApplication",
      description: SITE_DESCRIPTION,
    }
  : {
      "@context": "https://schema.org",
      "@type": "ProfessionalService",
      name: BRAND.name,
      url: BRAND.siteUrl,
      description:
        "บริการจัดทำเอกสารธุรกิจและจัดรูปเล่มมาตรฐาน โมเดล Excel ผูกสูตร การบัญชีและการเงิน วิเคราะห์ข้อมูลสถิติ SPSS แผนธุรกิจ และออกแบบสไลด์นำเสนอ",
      areaServed: "TH",
      availableLanguage: ["Thai", "English"],
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "customer service",
        url: `${BRAND.siteUrl}/contact`,
        availableLanguage: ["Thai"],
      },
    };

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="th"
      className={`${anuphan.variable} ${jetbrainsMono.variable}`}
    >
      <body className="font-sans antialiased bg-[var(--paper)] text-[var(--ink)] min-h-screen flex flex-col selection:bg-[#18181B] selection:text-white">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        {children}
      </body>
    </html>
  );
}
