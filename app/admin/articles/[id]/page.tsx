import type { Metadata } from "next";
import { AdminArticle } from "@/components/pages/admin-content";

export const metadata: Metadata = { title: "ویرایش مقاله" };
/* فقط قالب «_» ساخته می‌شود؛ شناسه واقعی را صفحه از نشانی می‌خواند (api/page.php هر شناسه را به این قالب می‌رساند) */
export const dynamicParams = false;
export function generateStaticParams() { return [{ id: "_" }]; }
export default function Page() { return <AdminArticle />; }
