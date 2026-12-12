import type { Metadata } from "next";
import { AdminRequests } from "@/components/pages/admin-requests";

export const metadata: Metadata = { title: "درخواست‌ها" };
export default function Page() { return <AdminRequests />; }
