import type { Metadata } from "next";
import { AdminSamples } from "@/components/pages/admin-content";

export const metadata: Metadata = { title: "نمونه کارها" };
export default function Page() { return <AdminSamples />; }
