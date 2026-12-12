import type { Metadata } from "next";
import { AdminUsers } from "@/components/pages/admin-users";

export const metadata: Metadata = { title: "کاربران" };
export default function Page() { return <AdminUsers />; }
