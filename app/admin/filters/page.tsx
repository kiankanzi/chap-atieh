import type { Metadata } from "next";
import { AdminFilters } from "@/components/pages/admin-content";

export const metadata: Metadata = { title: "فیلترها" };
export default function Page() { return <AdminFilters />; }
