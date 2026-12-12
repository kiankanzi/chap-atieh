import type { Metadata } from "next";
import { AdminRequest } from "@/components/pages/admin-requests";

export const metadata: Metadata = { title: "درخواست" };
/* فقط قالب «_» ساخته می‌شود؛ شناسه واقعی را صفحه از نشانی می‌خواند (api/page.php هر شناسه را به این قالب می‌رساند) */
export const dynamicParams = false;
export function generateStaticParams() { return [{ id: "_" }]; }
export default function Page() { return <AdminRequest />; }
