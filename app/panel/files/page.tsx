import type { Metadata } from "next";
import { PanelFiles } from "@/components/pages/panel";

export const metadata: Metadata = { title: "فایل‌های من" };
export default function Page() { return <PanelFiles />; }
