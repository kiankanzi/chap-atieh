/* چاپ آتیه — قالب همه صفحه‌ها */
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@/styles/site.css";
import "@/styles/home.css";
import "@/styles/app.css";
import { SiteProvider } from "@/lib/site";
import { Shell } from "@/components/Shell";
import { Live } from "@/components/Live";
import { Dialogs, Toasts } from "@/components/Overlays";
import { SITE_DESCRIPTION, SITE_TITLE } from "@/lib/static";

export const metadata: Metadata = {
  title: { default: SITE_TITLE, template: `%s | ${SITE_TITLE}` },
  description: SITE_DESCRIPTION,
  icons: {
    icon: [{ url: "/assets/icon-32.png", sizes: "32x32", type: "image/png" }, { url: "/assets/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: "/assets/apple-icon.png",
  },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <head>
        <link rel="preload" href="/assets/fonts/yekan-bakh/YekanBakh-Regular.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/assets/fonts/modam/ModamWeb-ExtraBold.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body>
        <SiteProvider>
          <Shell>{children}</Shell>
          <Live />
          <Toasts />
          <Dialogs />
        </SiteProvider>
      </body>
    </html>
  );
}
