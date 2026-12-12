import type { Metadata } from "next";
import { ArticlePage } from "@/components/pages/info";

export const metadata: Metadata = { title: "مقاله" };
/* فقط قالب «_» ساخته می‌شود؛ شناسه واقعی را صفحه از نشانی می‌خواند (api/page.php هر شناسه را به این قالب می‌رساند) */
export const dynamicParams = false;
export function generateStaticParams() { return [{ id: "_" }]; }
export default function Page() { return <ArticlePage />; }
