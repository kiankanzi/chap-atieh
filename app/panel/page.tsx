import type { Metadata } from "next";
import { PanelHome } from "@/components/pages/panel";

export const metadata: Metadata = { title: "پنل کاربری" };
export default function Page() { return <PanelHome />; }
