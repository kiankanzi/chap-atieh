import type { Metadata } from "next";
import { AdminProducts } from "@/components/pages/admin-content";

export const metadata: Metadata = { title: "محصولات" };
export default function Page() { return <AdminProducts />; }
