import type { Metadata } from "next";
import { PanelRequests } from "@/components/pages/panel";

export const metadata: Metadata = { title: "درخواست‌های من" };
export default function Page() { return <PanelRequests />; }
