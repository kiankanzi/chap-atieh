import type { Metadata } from "next";
import { PanelAccount } from "@/components/pages/panel";

export const metadata: Metadata = { title: "حساب کاربری" };
export default function Page() { return <PanelAccount />; }
