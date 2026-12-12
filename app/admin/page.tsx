import type { Metadata } from "next";
import { AdminHome } from "@/components/pages/admin-requests";

export const metadata: Metadata = { title: "پنل مدیریت" };
export default function Page() { return <AdminHome />; }
