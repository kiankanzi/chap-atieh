import type { Metadata } from "next";
import { AdminArticles } from "@/components/pages/admin-content";

export const metadata: Metadata = { title: "مقاله‌ها" };
export default function Page() { return <AdminArticles />; }
