import type { Metadata } from "next";
import { ArticlesPage } from "@/components/pages/info";

export const metadata: Metadata = { title: "مقاله‌ها" };
export default function Page() { return <ArticlesPage />; }
