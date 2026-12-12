import type { Metadata } from "next";
import { AdminUser } from "@/components/pages/admin-users";

export const metadata: Metadata = { title: "کاربر" };
/* فقط قالب «_» ساخته می‌شود؛ شناسه واقعی را صفحه از نشانی می‌خواند (api/page.php هر شناسه را به این قالب می‌رساند) */
export const dynamicParams = false;
export function generateStaticParams() { return [{ id: "_" }]; }
export default function Page() { return <AdminUser />; }
