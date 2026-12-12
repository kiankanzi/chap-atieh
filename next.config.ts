import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

/* چاپ آتیه — صفحه‌ها با Next.js ساخته و به شکل فایل‌های ثابت (out/) روی هاست گذاشته می‌شوند؛
   سرور PHP پوشه api/ داده‌ها را می‌دهد و api/page.php هر نشانی را به صفحه درستش می‌رساند.
   در حالت توسعه (npm run dev) درخواست‌های /api و /uploads به سرور PHP محلی فرستاده می‌شوند:
   php -S localhost:8000 tools/dev-router.php (نشانی دیگر: متغیر ATIEH_PHP) */

/* صفحه‌هایی که شناسه در نشانی دارند؛ از هر کدام فقط قالب «_» ساخته می‌شود */
const DYNAMIC = ["product", "articles", "panel/requests", "admin/requests", "admin/products", "admin/users", "admin/articles"];

export default function config(phase: string): NextConfig {
  const base: NextConfig = { reactStrictMode: true, poweredByHeader: false, images: { unoptimized: true } };
  if (phase !== PHASE_DEVELOPMENT_SERVER) return { ...base, output: "export", trailingSlash: false };
  const php = (process.env.ATIEH_PHP || "http://localhost:8000").replace(/\/+$/, "");
  return {
    ...base,
    async rewrites() {
      return {
        beforeFiles: [
          { source: "/api/:path*", destination: `${php}/api/:path*` },
          { source: "/uploads/:path*", destination: `${php}/uploads/:path*` },
          ...DYNAMIC.map((p) => ({ source: `/${p}/:id((?!_$)[^/]+)`, destination: `/${p}/_` })),
        ],
        afterFiles: [],
        fallback: [],
      };
    },
  };
}
